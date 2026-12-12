import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const z = (ms) => new Promise(r=>setTimeout(r,ms));
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 768 });
const erros=[]; p.on('pageerror', e=>erros.push(e.message));
await p.goto('http://localhost:5180/', { waitUntil: 'networkidle2' }); await z(4000);
const roda = async (n) => { await p.mouse.move(400, 700); for (let i = 0; i < n; i++) { await p.mouse.wheel({ deltaY: 120 }); await z(80); } };
const bruto = () => p.evaluate(() => +(scrollY / (document.getElementById('abertura').offsetHeight - innerHeight) * 4.6).toFixed(2));
for (let k=0;k<16;k++){ const br=await bruto(); if (br>=2.15) break; await roda(4); await z(3500);} 
await z(5500);
for (let k=0;k<10;k++){ const br=await bruto(); if (br>2.56) break; await roda(2); await z(250);} 
console.log('tiro em', await bruto());
for (const [ms,n] of [[1800,'t1'],[500,'t2'],[600,'t3'],[2500,'t4']]) { await z(ms); await p.screenshot({ path: `../shots/${n}.png` }); }
console.log('erros', JSON.stringify(erros));
await b.close();
