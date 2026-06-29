# license-notice-doctor

[![CI](https://github.com/funnyhcat-dotcom/license-notice-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/funnyhcat-dotcom/license-notice-doctor/actions/workflows/ci.yml)
[![runtime](https://img.shields.io/badge/runtime-node%2018%2B-brightgreen)](https://nodejs.org/)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

`license-notice-doctor` is a zero-dependency CLI that audits open-source repos for basic licensing hygiene.

It checks for:

- `LICENSE` / `LICENSE.md` / `COPYING`
- common license text detection: MIT, Apache-2.0, BSD, GPL-3.0, MPL, ISC
- copyright year and holder
- `package.json` license field consistency
- README license mention and license badge hints
- Apache NOTICE hints in strict mode
- collaboration hygiene such as `SECURITY.md` and `CONTRIBUTING.md`

## Quick start

```bash
npx license-notice-doctor . --profile strict --fail-on-warning
```

Or from source:

```bash
npm install
npm run check
node bin/license-notice-doctor.js examples/good --profile strict
```

## CLI

```text
license-notice-doctor <repo-dir> [options]

Options:
  --profile <basic|strict>       Audit profile (default: basic)
  --format <text|json|markdown>  Output format (default: text)
  --fail-on-error                Exit non-zero when errors are found
  --fail-on-warning              Exit non-zero on warnings or errors
```

## Why people use it

A project can look polished and still have confusing license signals: a missing `LICENSE`, mismatched npm metadata, no README license mention, or forgotten NOTICE obligations. This tool catches those issues quickly before a repo looks unprofessional.

## Exit codes

- `0`: audit completed and passed selected failure mode
- `1`: audit completed but failed `--fail-on-error` or `--fail-on-warning`
- `2`: invalid CLI usage or unreadable path
