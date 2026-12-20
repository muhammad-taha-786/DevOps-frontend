// Zero-dependency build: copies src/ to dist/ and injects the backend API URL.
const fs = require('fs');
const path = require('path');

const apiUrl = process.env.VITE_API_URL || process.env.REACT_APP_API_URL || 'http://localhost:5000';
const src = path.join(__dirname, 'src');
const dist = path.join(__dirname, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

for (const file of fs.readdirSync(src)) {
  const content = fs.readFileSync(path.join(src, file), 'utf8').replace(/__API_URL__/g, apiUrl);
  fs.writeFileSync(path.join(dist, file), content);
}
console.log('Build done. API URL =', apiUrl);
