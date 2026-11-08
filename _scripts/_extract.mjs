import fs from 'node:fs';
const file = fs.readdirSync('.').find(f => f.endsWith('.html'));
const s = fs.readFileSync(file, 'utf8');
const start = s.indexOf('<script>', s.indexOf('data/枚举-效应.js')) + '<script>'.length;
const end = s.indexOf('</script>', start);
fs.writeFileSync('_scripts/_inline.js', s.slice(start, end), 'utf8');
console.log(start, end, end - start);
