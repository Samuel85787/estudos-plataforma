const fs = require('node:fs');
const path = require('node:path');
const source = path.join(__dirname, '..', 'node_modules', 'pdfjs-dist', 'build');
const target = path.join(__dirname, '..', 'public', 'vendor');
fs.mkdirSync(target, { recursive: true });
for (const file of ['pdf.mjs', 'pdf.worker.mjs']) {
  const from = path.join(source, file);
  if (!fs.existsSync(from)) throw new Error(`PDF.js file not found: ${from}`);
  fs.copyFileSync(from, path.join(target, file));
}
console.log('PDF.js browser assets copied to public/vendor.');