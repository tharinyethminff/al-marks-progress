const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const target = path.join(root, 'version.json');
const m = JSON.parse(fs.readFileSync(target, 'utf8'));
if (![121,122].includes(m.version)) throw Error('Expected V121 or V122 project');
const notes = 'Study Partner: separate dashboard, subject summaries, filtered paginated records and back navigation.';
const files = m.files.map(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return {...f, bytes:b.length, sha256:crypto.createHash('sha256').update(b).digest('hex')};
});
m.version=122; m.notes=notes; m.files=files;
m.releases=[...m.releases.filter(r=>r.version!==122),{version:122,notes}];
fs.writeFileSync(target, JSON.stringify(m,null,2)+'\n');
console.log('V122 manifest generated for '+files.length+' files.');
