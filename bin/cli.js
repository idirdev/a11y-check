#!/usr/bin/env node
'use strict';

/**
 * @fileoverview CLI for a11y-check - HTML accessibility checker.
 * @author idirdev
 */

const path = require('path');
const fs   = require('fs');
const { checkHtml, checkFile, checkDir, formatReport, summary } = require('../src/index.js');

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log('Usage: a11y-check <file|dir> [--severity error|warning|info] [--rules rule1,rule2] [--json] [--format table]');
  console.log('');
  console.log('Options:');
  console.log('  --severity <level>    Minimum severity to report (error, warning, info)');
  console.log('  --rules <list>        Comma-separated list of rule IDs to run');
  console.log('  --json                Output JSON');
  console.log('  --format table        Output format');
  console.log('  -h, --help            Show this help');
  process.exit(0);
}

const target = args[0];
let severity = null;
let rules    = null;
let json     = false;

for (let i = 1; i < args.length; i++) {
  if (args[i] === '--severity' && args[i + 1]) severity = args[++i];
  else if (args[i] === '--rules' && args[i + 1]) rules = args[++i].split(',');
  else if (args[i] === '--json') json = true;
}

const opts = { severity, rules };

let issues = [];
let stat;
try { stat = fs.statSync(target); } catch { console.error('Path not found: ' + target); process.exit(1); }

if (stat.isDirectory()) {
  const map = checkDir(target, opts);
  for (const [file, fileIssues] of Object.entries(map)) issues = issues.concat(fileIssues);
} else {
  issues = checkFile(target, opts);
}

if (json) {
  console.log(JSON.stringify({ issues, summary: summary(issues) }, null, 2));
} else {
  console.log(formatReport(issues, target));
}

if (summary(issues).errors > 0) process.exit(1);
