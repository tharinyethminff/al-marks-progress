const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const target = path.join(root, 'version.json');
const m = JSON.parse(fs.readFileSync(target, 'utf8'));
if (![113,114].includes(m.version)) throw Error('Expected V113 or V114 project');
const notes = 'Fix graph chronology for all paper types; retain numbered order for selected categories.';
const files = m.files.map(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return {...f, bytes:b.length, sha256:crypto.createHash('sha256').update(b).digest('hex')};
});
m.version=114; m.notes=notes; m.files=files;
m.releases=[...m.releases.filter(r=>r.version!==114),{version:114,notes}];
fs.writeFileSync(target, JSON.stringify(m,null,2)+'\n');
console.log('V114 manifest generated for '+files.length+' files.');
