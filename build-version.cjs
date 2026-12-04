const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const target = path.join(root, 'version.json');
const m = JSON.parse(fs.readFileSync(target, 'utf8'));
if (![114,115,116].includes(m.version)) throw Error('Expected V114–V116 project');
const notes = 'Student image viewer, scheduled answers and announcements; preserve V114 graph sorting.';
const files = m.files.map(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return {...f, bytes:b.length, sha256:crypto.createHash('sha256').update(b).digest('hex')};
});
m.version=116; m.notes=notes; m.files=files;
m.releases=[...m.releases.filter(r=>r.version!==116),{version:116,notes}];
fs.writeFileSync(target, JSON.stringify(m,null,2)+'\n');
console.log('V116 manifest generated for '+files.length+' files.');
