import { createRequire } from 'node:module'; import fs from 'node:fs'
const [pw,html,out,W,H,fov,pitch,seed,obj,dep]=process.argv.slice(2)
const { chromium } = createRequire(pw+'/package.json')('playwright')
const b=await chromium.launch({channel:'chromium',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}).catch(()=>chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist']}))
const p=await b.newPage();p.on('console',m=>console.log(m.text()));await p.goto('file://'+html)
console.log(await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)}))
const u=f=>f?'data:image/png;base64,'+fs.readFileSync(f,'base64'):null
const r=await p.evaluate(a=>run(...a),[+W,+H,+fov,+pitch,+seed,u(obj),u(dep)])
fs.writeFileSync(out,Buffer.from(r,'base64'));await b.close()
