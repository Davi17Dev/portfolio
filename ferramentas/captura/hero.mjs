import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const z = (ms) => new Promise(r=>setTimeout(r,ms));
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 768 });
const erros=[]; p.on('pageerror', e=>erros.push(e.message)); p.on('console', m=>{ if(m.type()==='error') erros.push(m.text()); });
await p.goto('http://localhost:5180/', { waitUntil: 'networkidle2' }); await z(5000);
const bruto = () => p.evaluate(() => +(scrollY / (document.getElementById('abertura').offsetHeight - innerHeight) * 4.6).toFixed(2));
await p.mouse.move(700, 30);
await p.screenshot({ path: '../shots/h0-topo.png' });
// arrasta o ícone do TypeScript
const ts = process.argv[2] ? JSON.parse(process.argv[2]) : null;
if (ts) { await p.mouse.move(ts[0], ts[1]); await z(400); await p.screenshot({ path: '../shots/h1-hover.png' }); await p.mouse.down(); for(let i=1;i<=10;i++){ await p.mouse.move(ts[0]+i*9, ts[1]+i*3); await z(30);} await p.mouse.up(); await p.mouse.move(700,30); await z(2500); await p.screenshot({ path: '../shots/h2-girado.png' }); console.log('scroll depois do arrasto', await p.evaluate(()=>scrollY)); }
const roda = async (n) => { await p.mouse.move(700, 400); for (let i = 0; i < n; i++) { await p.mouse.wheel({ deltaY: 100 }); await z(120); } };
await roda(2); await z(900); console.log('bruto a', await bruto()); await p.screenshot({ path: '../shots/h3-dissolve.png' });
for (let t=0;t<10;t++){ const br=await bruto(); if (br>=0.6) break; await roda(2); await z(700);} 
console.log('bruto b', await bruto()); await z(2200); await p.screenshot({ path: '../shots/h4-frase.png' });
await z(2500); console.log('bruto c', await bruto());
for (let t=0;t<10;t++){ const br=await bruto(); if (br>=1.15) break; await roda(2); await z(1500);} 
await z(3000); console.log('bruto d', await bruto()); await p.screenshot({ path: '../shots/h5-2d.png' });
// volta para cima
for (let i=0;i<30;i++){ await p.mouse.wheel({ deltaY: -150 }); await z(60);} await z(2500);
console.log('bruto e', await bruto()); await p.screenshot({ path: '../shots/h6-volta.png' });
console.log('erros', JSON.stringify(erros));
await b.close();
