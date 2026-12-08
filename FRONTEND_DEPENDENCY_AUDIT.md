# Frontend dependency security review

Reviewed: 2026-12-08
Base commit: `56664fc` (`main` when this branch was created)

## Baseline

The baseline lockfile reported 28 npm audit findings: 1 critical, 15 high, and 12 moderate. The critical finding was `cross-spawn` 7.0.6, pulled in transitively by development tooling. Other findings affected direct dependencies and their transitive dependency trees.

## Remediation

1. Ran `npm audit fix` without `--force`. This updated the compatible dependency tree within the existing semver ranges (48 packages changed) and removed the critical and npm-registry-resolvable findings. No major-version force upgrades were used.
2. Replaced the stale npm-registry `xlsx` 0.18.5 package with the official SheetJS Community Edition 0.20.3 tarball: `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`.

   The project uses SheetJS to parse uploaded Excel files and generate spreadsheets. The GitHub advisories identify the affected ranges as below 0.19.3 for prototype pollution and below 0.20.2 for ReDoS; they list no patched npm-registry release because the npm package is no longer maintained. SheetJS documents the CDN as the authoritative source and explicitly documents installing the 0.20.3 tarball with npm. The lockfile pins the exact URL and SHA-512 integrity value, so the installed artifact is verified during `npm ci`.

   This preserves the existing `xlsx` import name and spreadsheet APIs instead of introducing a broad library migration during a security patch.

## Verified dependency versions

| Package | Before | After |
| --- | ---: | ---: |
| `cross-spawn` | 7.0.6 | 7.1.2 |
| `axios` | 1.18.1 | 1.22.0 |
| `react-router-dom` | 7.18.1 | 7.18.7 |
| `vite` | 6.4.3 | 6.4.6 |
| `vitest` | 4.1.10 | 4.1.12 |
| `typescript-eslint` | 8.65.0 | 8.75.0 |
| `zod` | 4.3.6 | 4.6.7 |
| `xlsx` | 0.18.5 (npm registry) | 0.20.3 (official SheetJS CDN) |

## Validation

- `npm ci` - passed from the updated lockfile.
- `npm audit` - 0 vulnerabilities.
- `npm test` - 3 tests passed, including a SheetJS workbook read/write round-trip smoke test.
- `npm run build` - passed. Vite emitted existing chunk/dynamic-import warnings; no build errors.
- `npm run lint` - not clean on the current `main` baseline: both baseline and security branch report 962 errors and 29 warnings across the same 108 files. No application source files were changed in this security patch, and lint is not currently a CI step.

The CI workflow now runs the existing test script and fails the dependency audit on high or critical findings.

## References

- SheetJS Node.js installation guide: https://docs.sheetjs.com/docs/getting-started/installation/nodejs/
- GHSA-4r6h-8v6p-xvw6 (prototype pollution): https://github.com/advisories/GHSA-4r6h-8v6p-xvw6
- GHSA-5pgg-2g8v-p4x9 (ReDoS): https://github.com/advisories/GHSA-5pgg-2g8v-p4x9
