import fs from 'node:fs';
import path from 'node:path';

const exists = file => { try { return fs.existsSync(file); } catch { return false; } };
const read = file => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } };
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);

export function loadRepo(dir) {
  const root = path.resolve(dir || '.');
  const files = fs.existsSync(root) ? fs.readdirSync(root) : [];
  const find = names => names.find(name => files.includes(name));
  const licenseFile = find(['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING', 'COPYING.md']);
  const noticeFile = find(['NOTICE', 'NOTICE.md', 'NOTICE.txt']);
  const readmeFile = find(['README.md', 'readme.md', 'README']);
  const pkgFile = find(['package.json']);
  let pkg = null;
  if (pkgFile) {
    try { pkg = JSON.parse(read(path.join(root, pkgFile))); } catch (error) { pkg = { __parseError: error.message }; }
  }
  return { root, files, licenseFile, noticeFile, readmeFile, pkgFile, licenseText: licenseFile ? read(path.join(root, licenseFile)) : '', noticeText: noticeFile ? read(path.join(root, noticeFile)) : '', readmeText: readmeFile ? read(path.join(root, readmeFile)) : '', pkg };
}

function detectLicense(text) {
  const t = text.toLowerCase();
  if (/mit license/.test(t) && /permission is hereby granted/.test(t)) return 'MIT';
  if (/apache license/.test(t) && /version 2\.0/.test(t)) return 'Apache-2.0';
  if (/bsd 3-clause/.test(t) || /redistribution and use in source and binary forms/.test(t)) return 'BSD';
  if (/gnu general public license/.test(t) && /version 3/.test(t)) return 'GPL-3.0';
  if (/mozilla public license/.test(t)) return 'MPL';
  if (/isc license/.test(t) || /permission to use, copy, modify, and\/or distribute/.test(t)) return 'ISC';
  return text.trim() ? 'Unknown' : '';
}

function hasYear(text) { return /copyright\s*\(c\)?\s*\d{4}/i.test(text); }
function hasHolder(text) { return /copyright\s*\(c\)?\s*\d{4}\s+[^\n]+/i.test(text); }
function readmeMentionsLicense(text) {
  const t = String(text || '');
  if (/no license|without license|missing license/i.test(t)) return false;
  return /licensed under|license section|license\]\(|\bMIT\b|Apache-2\.0|GPL|BSD|ISC|MPL/i.test(t);
}
function hasLicenseBadge(text) { return /img\.shields\.io\/badge\/license|badge\.svg.*license|license-([A-Za-z0-9.%-]+)/i.test(text); }

export function auditLicenseNotice(input, options = {}) {
  const repo = typeof input === 'string' ? loadRepo(input) : input;
  const profile = options.profile || 'basic';
  const errors = [];
  const warnings = [];
  const notes = [];
  if (!repo || !repo.root) errors.push('Repository path could not be loaded.');

  if (!repo.licenseFile) errors.push('Missing LICENSE file.');
  const detected = detectLicense(repo.licenseText || '');
  if (repo.licenseFile && !detected) errors.push('LICENSE file is empty.');
  if (detected === 'Unknown') warnings.push('LICENSE text was not recognized as a common OSI license.');
  if (repo.licenseText && !hasYear(repo.licenseText)) warnings.push('LICENSE file appears to be missing a copyright year.');
  if (repo.licenseText && !hasHolder(repo.licenseText)) warnings.push('LICENSE file appears to be missing a copyright holder.');

  if (repo.pkgFile) {
    if (repo.pkg?.__parseError) errors.push(`package.json is invalid JSON: ${repo.pkg.__parseError}`);
    else if (isObj(repo.pkg)) {
      if (!repo.pkg.license) warnings.push('package.json is missing license field.');
      if (repo.pkg.license && detected && detected !== 'Unknown' && String(repo.pkg.license).toLowerCase() !== detected.toLowerCase()) warnings.push(`package.json license '${repo.pkg.license}' does not match detected LICENSE '${detected}'.`);
      if (repo.pkg.private === true && repo.pkg.license) notes.push('package.json is private but still declares a license; confirm intended distribution.');
      if (!repo.pkg.repository && profile === 'strict') warnings.push('Strict profile expects package.json repository metadata.');
      if (!repo.pkg.author && !repo.pkg.contributors && profile === 'strict') notes.push('Consider adding author/contributors metadata.');
    }
  } else if (profile === 'strict') notes.push('No package.json found; skipping npm metadata checks.');

  if (!repo.readmeFile) warnings.push('Missing README file with license information.');
  else {
    if (!readmeMentionsLicense(repo.readmeText)) warnings.push('README does not mention the project license.');
    if (profile === 'strict' && !hasLicenseBadge(repo.readmeText)) notes.push('Strict profile suggests adding a license badge to README.');
  }

  if (profile === 'strict') {
    if (!repo.noticeFile && /apache/i.test(detected)) warnings.push('Apache-style projects should include NOTICE when required by upstream notices.');
    if (repo.noticeFile && repo.noticeText.trim().length < 30) warnings.push('NOTICE file is present but very short.');
    if (!repo.files.includes('SECURITY.md')) notes.push('Consider adding SECURITY.md for responsible disclosure.');
    if (!repo.files.includes('CONTRIBUTING.md')) notes.push('Consider adding CONTRIBUTING.md for open-source collaboration.');
  }

  const riskyFiles = repo.files.filter(f => /license/i.test(f) && !['LICENSE','LICENSE.md','LICENSE.txt'].includes(f));
  if (riskyFiles.some(f => /old|backup|copy/i.test(f))) notes.push(`Extra license-like files found: ${riskyFiles.join(', ')}`);

  const score = Math.max(0, Math.min(100, 100 - errors.length * 18 - warnings.length * 6));
  const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';
  return { ok: errors.length === 0 && (!options.failOnWarning || warnings.length === 0), profile, grade, score, licenseFile: repo.licenseFile || null, noticeFile: repo.noticeFile || null, readmeFile: repo.readmeFile || null, packageFile: repo.pkgFile || null, detectedLicense: detected || null, errors, warnings, notes };
}

export function formatReport(r, format = 'text') {
  if (format === 'json') return JSON.stringify(r, null, 2);
  if (format === 'markdown') return [
    '# License Notice Doctor Report', '',
    `**Grade:** ${r.grade} (${r.score}/100)`,
    `**Detected license:** ${r.detectedLicense || 'None'}`,
    `**LICENSE:** ${r.licenseFile || 'missing'}`,
    `**NOTICE:** ${r.noticeFile || 'missing'}`, '',
    '## Errors', ...(r.errors.length ? r.errors : ['None']).map(x => `- ${x}`), '',
    '## Warnings', ...(r.warnings.length ? r.warnings : ['None']).map(x => `- ${x}`), '',
    '## Notes', ...(r.notes.length ? r.notes : ['None']).map(x => `- ${x}`)
  ].join('\n');
  return [
    `License Notice Doctor: ${r.errors.length ? 'needs work' : 'ok'}`,
    `Profile: ${r.profile}`,
    `Grade: ${r.grade}`,
    `Score: ${r.score}/100`,
    `Detected license: ${r.detectedLicense || 'None'}`,
    `LICENSE: ${r.licenseFile || 'missing'}`,
    `NOTICE: ${r.noticeFile || 'missing'}`,
    `Errors: ${r.errors.length}`,
    ...r.errors.map(x => `  ✖ ${x}`),
    `Warnings: ${r.warnings.length}`,
    ...r.warnings.map(x => `  ⚠ ${x}`),
    ...r.notes.map(x => `  ℹ ${x}`)
  ].join('\n');
}
