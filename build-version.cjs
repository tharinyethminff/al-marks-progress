const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const target = path.join(root, 'version.json');
const m = JSON.parse(fs.readFileSync(target, 'utf8'));
if (![124,125].includes(m.version)) throw Error('Expected V124 or V125 project');
const notes = 'Focus Space: Forest official website and platform-specific store/extension shortcuts; no account linking or sync.';
const files = m.files.map(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return {...f, bytes:b.length, sha256:crypto.createHash('sha256').update(b).digest('hex')};
});
m.version=125; m.notes=notes; m.files=files;
m.releases=[...m.releases.filter(r=>r.version!==125),{version:125,notes}];
fs.writeFileSync(target, JSON.stringify(m,null,2)+'\n');
console.log('V125 manifest generated for '+files.length+' files.');
