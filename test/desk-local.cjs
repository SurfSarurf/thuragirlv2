// Run with node test/desk-local.cjs alongside Lane 4's desk-local.sh.
const http = require('node:http');
const {readFileSync} = require('node:fs');
const read = file => readFileSync(__dirname+'/'+file);
const routes = new Map([
  ['/local.js', ['desk-local.js','text/javascript']],
  ['/queue.js', ['../src/desk/queue.js','text/javascript']],
  ['/queue.css', ['../src/desk/queue.css','text/css']],
  ['/aud-th.js', ['../src/aud-th.js','text/javascript']],
  ['/assets/favicon.svg', ['../assets/favicon.svg','image/svg+xml']],
]);
for (const font of ['bricolage','mitr-500-thai','anuphan']) {
  routes.set('/assets/fonts/'+font+'.woff2', ['../assets/fonts/'+font+'.woff2','font/woff2']);
}

// Use the actual auditor page up to the prototype's localStorage application.
// Keep the original shell, icons and styles intact. Never run the demo sign-in or seed data.
function page() {
  const original = read('../auditor/index.html').toString();
  const start = original.indexOf('<script>');
  if (start < 0 || !original.slice(0,start).includes('id="desk"')) throw Error('Check auditor template');
  return original.slice(0,start)
    .replace(/<link rel="(apple-touch-icon|manifest)"[^>]+>/g,'')
    .replace('</head>','<link rel="stylesheet" href="/queue.css"></head>') + read('desk-local.html');
}
http.createServer((req,res)=>{
  const file = routes.get(req.url);
  if ((!file && req.url !== '/') || req.headers.host !== '127.0.0.1:4173') return res.writeHead(404).end();
  res.writeHead(200, {'Content-Type':file ? file[1] : 'text/html; charset=utf-8','Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src http://127.0.0.1:4174; frame-ancestors 'none'; base-uri 'none'; img-src 'self' data:"});
  res.end(file ? read(file[0]) : page());
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173/'));
