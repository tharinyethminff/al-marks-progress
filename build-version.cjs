const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const target = path.join(root, 'version.json');
const m = JSON.parse(fs.readFileSync(target, 'utf8'));
if (![121,122,123].includes(m.version)) throw Error('Expected V121, V122 or V123 project');
const notes = 'Study Partner: clean academic PDF report with fresh authorized results; simplified partner page.';
const files = m.files.map(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return {...f, bytes:b.length, sha256:crypto.createHash('sha256').update(b).digest('hex')};
});
m.version=123; m.notes=notes; m.files=files;
m.releases=[...m.releases.filter(r=>r.version!==123),{version:123,notes}];
fs.writeFileSync(target, JSON.stringify(m,null,2)+'\n');
console.log('V123 manifest generated for '+files.length+' files.');
