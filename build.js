// node build.js → index.html (한 파일, 인터넷 없이 동작)
const fs = require('fs');
const p = f => require('path').join(__dirname, f);
const shell = fs.readFileSync(p('src/shell.html'), 'utf8');
const out = shell
  .replace('/*DATA*/', () => fs.readFileSync(p('src/data.js'), 'utf8'))
  .replace('/*APP*/', () => fs.readFileSync(p('src/app.js'), 'utf8'));
fs.writeFileSync(p('index.html'), out);
console.log('index.html', out.length, 'bytes');
