import { readFile, writeFile } from 'node:fs/promises';

const htmlPath = 'index.html';
const mainPath = 'js/main.js';
const source = (await readFile(htmlPath, 'utf8')).replaceAll('\r\n', '\n');
const marker = '<script>\n/* =========================================================\n   MYLLER — script';
const start = source.indexOf(marker);
if (start < 0) throw new Error('Main inline script marker was not found.');
const tagEnd = source.indexOf('>', start) + 1;
const end = source.indexOf('\n</script>', tagEnd);
if (end < 0) throw new Error('Main inline script closing tag was not found.');

const body = source.slice(tagEnd, end).replace(/^\n/, '');
const replacement = '<script src="js/main.js"></script>';
const nextHtml = source.slice(0, start) + replacement + source.slice(end + '\n</script>'.length);

await writeFile(mainPath, body + '\n', 'utf8');
await writeFile(htmlPath, nextHtml, 'utf8');
console.log(`Extracted ${body.split('\n').length} lines to ${mainPath}.`);
