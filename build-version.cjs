const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const target = path.join(root, 'version.json');
const m = JSON.parse(fs.readFileSync(target, 'utf8'));
if (![117,118,119,120].includes(m.version)) throw Error('Expected V117–V120 project');
const notes = 'Added a monitor icon before Best on desktop on the install screen.';
const files = m.files.map(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return {...f, bytes:b.length, sha256:crypto.createHash('sha256').update(b).digest('hex')};
});
m.version=120; m.notes=notes; m.files=files;
m.releases=[...m.releases.filter(r=>r.version!==120),{version:120,notes}];
fs.writeFileSync(target, JSON.stringify(m,null,2)+'\n');
console.log('V120 manifest generated for '+files.length+' files.');
