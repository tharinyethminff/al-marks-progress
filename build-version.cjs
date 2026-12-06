const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const target = path.join(root, 'version.json');
const m = JSON.parse(fs.readFileSync(target, 'utf8'));
if (![123,124].includes(m.version)) throw Error('Expected V123 or V124 project');
const notes = 'Study Partner: embedded vector font subsets, sharp inline vector preview, 800% zoom, automatic opening.';
const files = m.files.map(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return {...f, bytes:b.length, sha256:crypto.createHash('sha256').update(b).digest('hex')};
});
m.version=124; m.notes=notes; m.files=files;
m.releases=[...m.releases.filter(r=>r.version!==124),{version:124,notes}];
fs.writeFileSync(target, JSON.stringify(m,null,2)+'\n');
console.log('V124 manifest generated for '+files.length+' files.');
