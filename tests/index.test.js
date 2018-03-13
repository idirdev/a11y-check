'use strict';

/**
 * @fileoverview Tests for a11y-check package.
 * @author idirdev
 */

const test   = require('node:test');
const assert = require('node:assert/strict');
const { checkHtml, summary, RULES } = require('../src/index.js');

test('img-alt: detects missing alt attribute', () => {
  const html   = '<html lang="en"><body><img src="test.png"></body></html>';
  const issues = checkHtml(html, { rules: ['img-alt'] });
  assert.ok(issues.length >= 1);
  assert.equal(issues[0].rule, 'img-alt');
  assert.equal(issues[0].severity, 'error');
});

test('img-alt: no issue when alt is present', () => {
  const html   = '<html lang="en"><body><img src="test.png" alt="A test image"></body></html>';
  const issues = checkHtml(html, { rules: ['img-alt'] });
  assert.equal(issues.length, 0);
});

test('html-lang: detects missing lang attribute', () => {
  const html   = '<html><body></body></html>';
  const issues = checkHtml(html, { rules: ['html-lang'] });
  assert.equal(issues.length, 1);
  assert.equal(issues[0].rule, 'html-lang');
});

test('html-lang: no issue when lang is present', () => {
  const html   = '<html lang="en"><body></body></html>';
  const issues = checkHtml(html, { rules: ['html-lang'] });
  assert.equal(issues.length, 0);
});

test('form-label: detects input without label association', () => {
  const html   = '<html lang="en"><body><input type="text"></body></html>';
  const issues = checkHtml(html, { rules: ['form-label'] });
  assert.ok(issues.length >= 1);
  assert.equal(issues[0].rule, 'form-label');
});

test('form-label: no issue when input has id', () => {
  const html   = '<html lang="en"><body><label for="n">Name</label><input type="text" id="n"></body></html>';
  const issues = checkHtml(html, { rules: ['form-label'] });
  assert.equal(issues.length, 0);
});

test('heading-order: detects skipped heading levels', () => {
  const html   = '<html lang="en"><body><h1>Title</h1><h3>Skipped</h3></body></html>';
  const issues = checkHtml(html, { rules: ['heading-order'] });
  assert.ok(issues.length >= 1);
  assert.equal(issues[0].rule, 'heading-order');
});

test('link-text: detects empty link text', () => {
  const html   = '<html lang="en"><body><a href="/foo"></a></body></html>';
  const issues = checkHtml(html, { rules: ['link-text'] });
  assert.ok(issues.length >= 1);
  assert.equal(issues[0].rule, 'link-text');
});

test('link-text: detects "click here" text', () => {
  const html   = '<html lang="en"><body><a href="/foo">click here</a></body></html>';
  const issues = checkHtml(html, { rules: ['link-text'] });
  assert.ok(issues.length >= 1);
});

test('meta-viewport: detects user-scalable=no', () => {
  const html   = '<meta name="viewport" content="width=device-width, user-scalable=no">';
  const issues = checkHtml(html, { rules: ['meta-viewport'] });
  assert.equal(issues.length, 1);
  assert.equal(issues[0].rule, 'meta-viewport');
});

test('aria-roles: detects invalid ARIA role', () => {
  const html   = '<div role="fakerolename"></div>';
  const issues = checkHtml(html, { rules: ['aria-roles'] });
  assert.ok(issues.length >= 1);
  assert.equal(issues[0].rule, 'aria-roles');
});

test('aria-roles: no issue for valid role', () => {
  const html   = '<div role="button"></div>';
  const issues = checkHtml(html, { rules: ['aria-roles'] });
  assert.equal(issues.length, 0);
});

test('button-type: detects button without type', () => {
  const html   = '<button>Submit</button>';
  const issues = checkHtml(html, { rules: ['button-type'] });
  assert.ok(issues.length >= 1);
  assert.equal(issues[0].rule, 'button-type');
});

test('table-headers: detects table without th', () => {
  const html   = '<table><tr><td>Cell</td></tr></table>';
  const issues = checkHtml(html, { rules: ['table-headers'] });
  assert.ok(issues.length >= 1);
  assert.equal(issues[0].rule, 'table-headers');
});

test('severity filtering: only returns errors', () => {
  const html   = '<html><body><img src="x.png"><button>Go</button></body></html>';
  const issues = checkHtml(html, { severity: 'error' });
  for (const issue of issues) {
    assert.equal(issue.severity, 'error');
  }
});

test('summary: counts correctly', () => {
  const issues = [
    { severity: 'error' },
    { severity: 'error' },
    { severity: 'warning' },
  ];
  const s = summary(issues);
  assert.equal(s.total, 3);
  assert.equal(s.errors, 2);
  assert.equal(s.warnings, 1);
  assert.equal(s.infos, 0);
});
