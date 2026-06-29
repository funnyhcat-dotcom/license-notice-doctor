#!/usr/bin/env node
import { auditLicenseNotice, formatReport } from '../src/index.js';
const args = process.argv.slice(2);
function help(){console.log(`license-notice-doctor\n\nAudit open-source repos for LICENSE, NOTICE, package metadata, README license signals, and common licensing hygiene issues.\n\nUsage:\n  license-notice-doctor <repo-dir> [options]\n\nOptions:\n  --profile <basic|strict>       Audit profile (default: basic)\n  --format <text|json|markdown>  Output format (default: text)\n  --fail-on-error                Exit non-zero when errors are found\n  --fail-on-warning              Exit non-zero on warnings or errors\n  -h, --help                     Show help\n\nExample:\n  license-notice-doctor . --profile strict --fail-on-warning`) }
if(args.includes('-h')||args.includes('--help')||!args[0]){help();process.exit(0)}
let dir=args[0],profile='basic',format='text',failOnError=false,failOnWarning=false;
for(let i=1;i<args.length;i++){const a=args[i]; if(a==='--profile')profile=args[++i]||profile; else if(a==='--format')format=args[++i]||format; else if(a==='--fail-on-error')failOnError=true; else if(a==='--fail-on-warning'){failOnWarning=true;failOnError=true} else {console.error(`Unknown option: ${a}`);process.exit(2)}}
if(!['basic','strict'].includes(profile)){console.error(`Invalid profile: ${profile}`);process.exit(2)}
if(!['text','json','markdown'].includes(format)){console.error(`Invalid format: ${format}`);process.exit(2)}
try{const r=auditLicenseNotice(dir,{profile,failOnWarning}); console.log(formatReport(r,format)); if((failOnWarning&&(r.errors.length||r.warnings.length))||(failOnError&&r.errors.length))process.exit(1)}catch(e){console.error(`license-notice-doctor: ${e.message}`);process.exit(2)}
