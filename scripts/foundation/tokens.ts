import { readFile, writeFile } from 'node:fs/promises';
import { generateCss, assertCssCurrent } from '../../packages/design-tokens/scripts/generate.js';
const path = 'packages/design-tokens/src/web.css';
if (process.argv[2] === 'generate') await writeFile(path, generateCss());
else if (process.argv[2] === 'check') assertCssCurrent(await readFile(path, 'utf8'));
else throw Error('Expected generate or check');
console.log('PASS: token CSS ' + process.argv[2]);
