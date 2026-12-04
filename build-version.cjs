const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = __dirname;
const target = path.join(root, 'version.json');
const m = JSON.parse(fs.readFileSync(target, 'utf8'));
if (![112,113].includes(m.version)) throw Error('Expected V112 or V113 project');
const notes = 'Smart paper categories and reusable local PDF cache.';
const files = m.files.map(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return {...f, bytes:b.length, sha256:crypto.createHash('sha256').update(b).digest('hex')};
});
m.version=113; m.notes=notes; m.files=files;
m.releases=[...m.releases.filter(r=>r.version!==113),{version:113,notes}];
fs.writeFileSync(target, JSON.stringify(m,null,2)+'\n');
console.log('V113 manifest generated for '+files.length+' files.');
