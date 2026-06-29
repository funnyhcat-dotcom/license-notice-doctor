import test from 'node:test';
import assert from 'node:assert/strict';
import { auditLicenseNotice, formatReport } from '../src/index.js';

test('passes a complete strict MIT repo', () => {
  const report = auditLicenseNotice('examples/good', { profile: 'strict', failOnWarning: true });
  assert.equal(report.ok, true);
  assert.equal(report.detectedLicense, 'MIT');
});

test('fails missing LICENSE', () => {
  const report = auditLicenseNotice('examples/bad', { profile: 'strict' });
  assert.equal(report.ok, false);
  assert.match(report.errors.join('\n'), /Missing LICENSE/);
  assert.match(report.warnings.join('\n'), /README does not mention/);
});

test('detects package/license mismatch', () => {
  const report = auditLicenseNotice({ root: '/tmp/repo', files: ['LICENSE', 'package.json', 'README.md'], licenseFile: 'LICENSE', readmeFile: 'README.md', pkgFile: 'package.json', licenseText: 'MIT License\nCopyright (c) 2026 Somebody\nPermission is hereby granted', readmeText: 'MIT license', pkg: { license: 'Apache-2.0' } });
  assert.match(report.warnings.join('\n'), /does not match/);
});

test('formats reports', () => {
  const report = auditLicenseNotice('examples/good');
  assert.doesNotThrow(() => JSON.parse(formatReport(report, 'json')));
  assert.match(formatReport(report, 'markdown'), /License Notice Doctor Report/);
});
