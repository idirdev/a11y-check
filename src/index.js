'use strict';

/**
 * @fileoverview HTML accessibility checker with configurable rules.
 * @module a11y-check
 * @author idirdev
 */

const fs   = require('fs');
const path = require('path');

/**
 * @typedef {Object} A11yIssue
 * @property {string} rule     - Rule identifier.
 * @property {string} severity - 'error' | 'warning' | 'info'.
 * @property {string} message  - Human-readable description of the issue.
 * @property {number} line     - Approximate line number (1-based), or 0 if unknown.
 * @property {number} column   - Approximate column (1-based), or 0 if unknown.
 */

/**
 * Find the line and column of an index within a string.
 * @param {string} html  - Full HTML content.
 * @param {number} index - Character index.
 * @returns {{line:number, column:number}}
 */
function indexToLineCol(html, index) {
  const before = html.slice(0, index);
  const line   = (before.match(/\n/g) || []).length + 1;
  const lastNl = before.lastIndexOf('\n');
  const column = index - lastNl;
  return { line, column };
}

/**
 * Accessibility checking rules.
 * Each rule exposes a check function that returns issue objects.
 * @type {Array<{id:string, description:string, severity:string, check:function(string):Array<A11yIssue>}>}
 */
const RULES = [
  {
    id:          'img-alt',
    description: 'Images must have an alt attribute.',
    severity:    'error',
    check(html) {
      const issues = [];
      const re = /<img(?![^>]*\balt=)[^>]*>/gi;
      let m;
      while ((m = re.exec(html)) !== null) {
        const { line, column } = indexToLineCol(html, m.index);
        issues.push({ rule: 'img-alt', severity: 'error',
          message: 'Image is missing alt attribute.', line, column });
      }
      return issues;
    },
  },
  {
    id:          'html-lang',
    description: 'The <html> element should have a lang attribute.',
    severity:    'error',
    check(html) {
      if (/<html[^>]*>/i.test(html) && !/<html[^>]*\blang=/i.test(html)) {
        return [{ rule: 'html-lang', severity: 'error',
          message: '<html> element is missing lang attribute.', line: 1, column: 1 }];
      }
      return [];
    },
  },
  {
    id:          'form-label',
    description: 'Form inputs should have associated labels.',
    severity:    'error',
    check(html) {
      const issues = [];
      // Find inputs that are not type=hidden and do not have id or aria-label or aria-labelledby
      const re = /<input(?![^>]*type=["']?hidden["']?)[^>]*>/gi;
      let m;
      while ((m = re.exec(html)) !== null) {
        const tag = m[0];
        const hasId          = /\bid=["'][^"']+["']/i.test(tag);
        const hasAriaLabel   = /aria-label=/i.test(tag);
        const hasAriaLabelBy = /aria-labelledby=/i.test(tag);
        if (!hasId && !hasAriaLabel && !hasAriaLabelBy) {
          const { line, column } = indexToLineCol(html, m.index);
          issues.push({ rule: 'form-label', severity: 'error',
            message: 'Input element has no associated label (missing id, aria-label, or aria-labelledby).',
            line, column });
        }
      }
      return issues;
    },
  },
  {
    id:          'heading-order',
    description: 'Heading levels should not be skipped.',
    severity:    'warning',
    check(html) {
      const issues = [];
      const re = /<h([1-6])[^>]*>/gi;
      let m;
      const levels = [];
      const positions = [];
      while ((m = re.exec(html)) !== null) {
        levels.push(parseInt(m[1], 10));
        positions.push(m.index);
      }
      for (let i = 1; i < levels.length; i++) {
        if (levels[i] > levels[i - 1] + 1) {
          const { line, column } = indexToLineCol(html, positions[i]);
          issues.push({ rule: 'heading-order', severity: 'warning',
            message: `Heading level skipped: h${levels[i - 1]} followed by h${levels[i]}.`,
            line, column });
        }
      }
      return issues;
    },
  },
  {
    id:          'link-text',
    description: 'Links should have descriptive text.',
    severity:    'warning',
    check(html) {
      const issues = [];
      const re = /<a[^>]*>(.*?)<\/a>/gis;
      let m;
      while ((m = re.exec(html)) !== null) {
        const text = m[1].replace(/<[^>]+>/g, '').trim().toLowerCase();
        const { line, column } = indexToLineCol(html, m.index);
        if (text === '' || text === 'click here' || text === 'here' || text === 'read more') {
          issues.push({ rule: 'link-text', severity: 'warning',
            message: `Link has non-descriptive text: "${text || '(empty)'}".`, line, column });
        }
      }
      return issues;
    },
  },
  {
    id:          'meta-viewport',
    description: 'Viewport meta should not disable user scaling.',
    severity:    'error',
    check(html) {
      if (/user-scalable\s*=\s*no/i.test(html) || /maximum-scale\s*=\s*1[^0-9.]/i.test(html)) {
        return [{ rule: 'meta-viewport', severity: 'error',
          message: 'Viewport meta disables user scaling (user-scalable=no or maximum-scale=1).',
          line: 1, column: 1 }];
      }
      return [];
    },
  },
  {
    id:          'color-contrast-placeholder',
    description: 'Elements with inline color style should also specify background-color.',
    severity:    'warning',
    check(html) {
      const issues = [];
      const re = /style=["'][^"']*(?<![a-z-])color\s*:[^;}"']+(?!.*background)/gi;
      let m;
      while ((m = re.exec(html)) !== null) {
        const style = m[0];
        if (!/background/i.test(style)) {
          const { line, column } = indexToLineCol(html, m.index);
          issues.push({ rule: 'color-contrast-placeholder', severity: 'warning',
            message: 'Inline color style without background-color may cause contrast issues.',
            line, column });
        }
      }
      return issues;
    },
  },
  {
    id:          'aria-roles',
    description: 'ARIA role values should be valid.',
    severity:    'error',
    check(html) {
      const VALID_ROLES = new Set([
        'alert','alertdialog','application','article','banner','button','cell','checkbox',
        'columnheader','combobox','complementary','contentinfo','definition','dialog',
        'directory','document','feed','figure','form','grid','gridcell','group','heading',
        'img','link','list','listbox','listitem','log','main','marquee','math','menu',
        'menubar','menuitem','menuitemcheckbox','menuitemradio','navigation','none',
        'note','option','presentation','progressbar','radio','radiogroup','region',
        'row','rowgroup','rowheader','scrollbar','search','searchbox','separator',
        'slider','spinbutton','status','switch','tab','table','tablist','tabpanel',
        'term','textbox','timer','toolbar','tooltip','tree','treegrid','treeitem',
      ]);
      const issues = [];
      const re = /\brole=["']([^"']+)["']/gi;
      let m;
      while ((m = re.exec(html)) !== null) {
        const roles = m[1].split(/\s+/);
        for (const role of roles) {
          if (!VALID_ROLES.has(role.toLowerCase())) {
            const { line, column } = indexToLineCol(html, m.index);
            issues.push({ rule: 'aria-roles', severity: 'error',
              message: `Invalid ARIA role: "${role}".`, line, column });
          }
        }
      }
      return issues;
    },
  },
  {
    id:          'button-type',
    description: 'Buttons should have an explicit type attribute.',
    severity:    'warning',
    check(html) {
      const issues = [];
      const re = /<button(?![^>]*\btype=)[^>]*>/gi;
      let m;
      while ((m = re.exec(html)) !== null) {
        const { line, column } = indexToLineCol(html, m.index);
        issues.push({ rule: 'button-type', severity: 'warning',
          message: 'Button is missing explicit type attribute.', line, column });
      }
      return issues;
    },
  },
  {
    id:          'table-headers',
    description: 'Tables should have header cells.',
    severity:    'warning',
    check(html) {
      const issues = [];
      const re = /<table[^>]*>(.*?)<\/table>/gis;
      let m;
      while ((m = re.exec(html)) !== null) {
        if (!/<th[\s>]/i.test(m[1])) {
          const { line, column } = indexToLineCol(html, m.index);
          issues.push({ rule: 'table-headers', severity: 'warning',
            message: 'Table does not contain any <th> header cells.', line, column });
        }
      }
      return issues;
    },
  },
];

/**
 * Check an HTML string for accessibility issues.
 * @param {string} html - Raw HTML content to check.
 * @param {{severity?:string, rules?:string[]}} [opts={}] - Filtering options.
 * @returns {A11yIssue[]} Array of accessibility issues found.
 */
function checkHtml(html, opts = {}) {
  const { severity, rules: ruleFilter } = opts;
  let activeRules = RULES;

  if (ruleFilter && ruleFilter.length > 0) {
    activeRules = RULES.filter(r => ruleFilter.includes(r.id));
  }

  let issues = [];
  for (const rule of activeRules) {
    issues = issues.concat(rule.check(html));
  }

  if (severity) {
    const order = { error: 0, warning: 1, info: 2 };
    const threshold = order[severity] ?? 2;
    issues = issues.filter(i => (order[i.severity] ?? 2) <= threshold);
  }

  return issues;
}

/**
 * Check a file for accessibility issues.
 * @param {string} filePath - Path to an HTML file.
 * @param {Object} [opts={}] - Options passed to checkHtml.
 * @returns {A11yIssue[]}
 */
function checkFile(filePath, opts = {}) {
  const html = fs.readFileSync(path.resolve(filePath), 'utf8');
  return checkHtml(html, opts);
}

/**
 * Check all HTML files in a directory recursively.
 * @param {string} dir - Directory to scan.
 * @param {Object} [opts={}] - Options passed to checkHtml.
 * @returns {Object<string, A11yIssue[]>} Map of filePath → issues.
 */
function checkDir(dir, opts = {}) {
  const result = {};
  function walk(current) {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(current, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.isFile() && /\.html?$/i.test(e.name)) {
        result[full] = checkFile(full, opts);
      }
    }
  }
  walk(dir);
  return result;
}

/**
 * Compute summary counts for an array of issues.
 * @param {A11yIssue[]} issues
 * @returns {{total:number, errors:number, warnings:number, infos:number}}
 */
function summary(issues) {
  return {
    total:    issues.length,
    errors:   issues.filter(i => i.severity === 'error').length,
    warnings: issues.filter(i => i.severity === 'warning').length,
    infos:    issues.filter(i => i.severity === 'info').length,
  };
}

/**
 * Format issues into a human-readable report string.
 * @param {A11yIssue[]} issues
 * @param {string} [source=''] - Source file or URL label.
 * @returns {string}
 */
function formatReport(issues, source = '') {
  const lines = [];
  const label = source ? ` for ${source}` : '';
  lines.push(`Accessibility Report${label}`);
  lines.push('='.repeat(60));

  if (issues.length === 0) {
    lines.push('No accessibility issues found.');
  } else {
    for (const issue of issues) {
      const loc = issue.line ? ` (line ${issue.line}, col ${issue.column})` : '';
      lines.push(`[${issue.severity.toUpperCase()}] [${issue.rule}]${loc}`);
      lines.push(`  ${issue.message}`);
    }
  }

  const s = summary(issues);
  lines.push('');
  lines.push('Summary');
  lines.push('-'.repeat(40));
  lines.push(`Total: ${s.total} | Errors: ${s.errors} | Warnings: ${s.warnings} | Info: ${s.infos}`);

  return lines.join('\n');
}

module.exports = {
  RULES,
  checkHtml,
  checkFile,
  checkDir,
  formatReport,
  summary,
};
