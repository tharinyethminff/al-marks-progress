const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const target = path.join(root, 'version.json');
const m = JSON.parse(fs.readFileSync(target, 'utf8'));
if (![117,118,119,120,121].includes(m.version)) throw Error('Expected V117–V121 project');
const notes = 'iPhone/iPad: open the web app without installation; Safari Home Screen instructions, Apple touch icon and browser fallback.';
const files = m.files.map(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return {...f, bytes:b.length, sha256:crypto.createHash('sha256').update(b).digest('hex')};
});
m.version=121; m.notes=notes; m.files=files;
m.releases=[...m.releases.filter(r=>r.version!==121),{version:121,notes}];
fs.writeFileSync(target, JSON.stringify(m,null,2)+'\n');
console.log('V121 manifest generated for '+files.length+' files.');
