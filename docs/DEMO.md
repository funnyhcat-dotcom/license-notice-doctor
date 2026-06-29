# Demo

```bash
node bin/license-notice-doctor.js examples/good --profile strict
```

Expected result: grade A.

```bash
node bin/license-notice-doctor.js examples/bad --format markdown
```

Expected result: missing LICENSE and README license findings.
