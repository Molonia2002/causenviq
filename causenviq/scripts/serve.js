import http from 'node:http';
import fs from 'node:fs/promises';
const html=await fs.readFile(new URL('../Causenviq-Preview.html',import.meta.url));
http.createServer((req,res)=>{if(req.url==='/'||req.url==='/Causenviq-Preview.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);}else{res.writeHead(404);res.end('Not found');}}).listen(3000,'0.0.0.0',()=>console.log('Preview running on port 3000'));
