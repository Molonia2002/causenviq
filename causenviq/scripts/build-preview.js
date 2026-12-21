// Dependency-free standalone preview. Combine only our own module files.
import fs from 'node:fs/promises';
const read=p=>fs.readFile(new URL('../'+p,import.meta.url),'utf8');
const strip=s=>s.replace(/^import .*;\s*$/gm,'').replace(/^export\s+/gm,'');
const code=['const __CAUSENVIQ_PREVIEW__ = true;',...await Promise.all(['src/core.js','ui/scenarios.js','ui/preview-bridge.js','ui/main.js'].map(async p=>strip(await read(p))))].join('\n');
const css=await read('ui/style.css'),html=await read('ui/index.html');
await fs.writeFile(new URL('../Causenviq-Preview.html',import.meta.url),html.replace('<link rel="stylesheet" href="./style.css">','<style>'+css+'</style>').replace('<script type="module" src="./main.js"></script>','<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>'));
console.log('Standalone Causenviq-Preview.html rebuilt.');
