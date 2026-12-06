const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const target = path.join(root, 'version.json');
const m = JSON.parse(fs.readFileSync(target, 'utf8'));
if (![116,117].includes(m.version)) throw Error('Expected V116–V117 project');
const notes = 'Server-time release guards, nested popup navigation and image answer uploads.';
const files = m.files.map(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return {...f, bytes:b.length, sha256:crypto.createHash('sha256').update(b).digest('hex')};
});
m.version=117; m.notes=notes; m.files=files;
m.releases=[...m.releases.filter(r=>r.version!==117),{version:117,notes}];
fs.writeFileSync(target, JSON.stringify(m,null,2)+'\n');
console.log('V117 manifest generated for '+files.length+' files.');
