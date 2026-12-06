const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const target = path.join(root, 'version.json');
const m = JSON.parse(fs.readFileSync(target, 'utf8'));
if (![125,126].includes(m.version)) throw Error('Expected V125 or V126 project');
const notes = 'Compact Focus shortcut; desktop same-window navigation and copy link fallback; official mobile store links.';
const files = m.files.map(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return {...f, bytes:b.length, sha256:crypto.createHash('sha256').update(b).digest('hex')};
});
m.version=126; m.notes=notes; m.files=files;
m.releases=[...m.releases.filter(r=>r.version!==126),{version:126,notes}];
fs.writeFileSync(target, JSON.stringify(m,null,2)+'\n');
console.log('V126 manifest generated for '+files.length+' files.');
