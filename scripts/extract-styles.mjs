import { readFile, writeFile } from 'node:fs/promises';

const htmlPath = 'index.html';
const cssPath = 'css/main.css';
const source = (await readFile(htmlPath, 'utf8')).replaceAll('\r\n', '\n');
const start = source.indexOf('<style>');
const end = source.indexOf('</style>', start);
if (start < 0 || end < 0) throw new Error('Inline stylesheet was not found.');

const css = source.slice(start + '<style>'.length, end).replace(/^\n/, '');
const replacement = '<link rel="stylesheet" href="css/main.css">';
const nextHtml = source.slice(0, start) + replacement + source.slice(end + '</style>'.length);

await writeFile(cssPath, css + '\n', 'utf8');
await writeFile(htmlPath, nextHtml, 'utf8');
console.log(`Extracted ${css.split('\n').length} lines to ${cssPath}.`);
