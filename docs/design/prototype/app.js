const svg=(d)=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`
const I={
 home:'<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 pause:'<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
 restart:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
 bulb:'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
 play:'<path d="M7 4.500v15l12-7.500z"/>',
 cN:'<path d="m5.500 15 6.500-6 6.500 6"/>',cS:'<path d="m5.500 9 6.500 6 6.500-6"/>',cW:'<path d="m15 5.500-6 6.500 6 6.500"/>',cE:'<path d="m9 5.500 6 6.500-6 6.500"/>',
 x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
 check:'<path d="M20 6 9 17l-5-5"/>',
 flame:'<path d="M12 3q1 4 4 6.500t3 5.500a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.500-3-1.500-5q0-2 2.500-4"/>',
 film:'<path d="M20.200 6 3 11l-.9-2.400c-.3-1.100.3-2.200 1.300-2.500l13.500-4c1.100-.3 2.200.3 2.500 1.300Z"/><path d="m6.200 5.300 3.100 3.900"/><path d="m12.400 3.400 3.100 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
 swap:'<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
  lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
 bag:'<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
 tune:'<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
 sound:'<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
 music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
 hand:'<path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15V4a2 2 0 1 1 4 0v5.5a2 2 0 0 1 3.600-.9 2 2 0 0 1 3.400 1.400z"/><path d="M11 9.500V11M14.500 9.500V11M18 10v1"/>',
 N:'<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',S:'<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
 W:'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',E:'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
}
const mark={A:'<circle cx="12" cy="12" r="9"/>',B:'<path d="M10.300 4.500a2 2 0 0 1 3.400 0l7.600 12.600a2 2 0 0 1-1.700 3H4.400a2 2 0 0 1-1.700-3z"/>',C:'<path d="M10.600 2.600a2 2 0 0 1 2.800 0l8 8a2 2 0 0 1 0 2.800l-8 8a2 2 0 0 1-2.800 0l-8-8a2 2 0 0 1 0-2.800z"/>'}
const star=(on)=>`<svg class="st${on?'':' off'}" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linejoin="round" d="M11.525 2.295a.53.53 0 0 1 .95 0l2.310 4.679a2.123 2.123 0 0 0 1.595 1.160l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.140a.53.53 0 0 1-.771.560l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.010a.53.53 0 0 1-.770-.560l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.160 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.160z"/></svg>`
const coin='<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="url(#gold)"/><circle cx="12" cy="12" r="10.400" fill="none" stroke="var(--coin-edge)" stroke-opacity=".55" stroke-width="1.200"/><circle cx="12" cy="12" r="6.600" fill="#ffffff2e" stroke="var(--coin-edge)" stroke-opacity=".7" stroke-width="1.300"/><path d="M4.500 9.500A8 8 0 0 1 10 4.300" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round" stroke-opacity=".9"/></svg>'
const params=new URLSearchParams(location.search),mode=params.get('state')||'home'
let id=+params.get('level')||32,level
const open_=(n)=>{id=n;const{min,...l}=campaign[n-1];level={...l,three:min,two:min+2}}
open_(id)
const turn={N:'W',W:'N',E:'S',S:'E'},opposite={N:'S',S:'N',E:'W',W:'E'}
const step={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]}
const sideName={N:'nahoře',S:'dole',W:'vlevo',E:'vpravo'},dockName={A:'Dok s kruhem',B:'Dok s trojúhelníkem',C:'Dok s kosočtvercem'}
const RIM=.72,OUT=.1,calm=()=>store.calm
const game=document.getElementById('game'),PIECES=['A','B','C','X']
let portrait,board,state,history,moves,s,busy=false,nodes

// A portrait screen shows the board mirrored along its diagonal.
function parse(){
 let grid=level.grid.map(r=>[...r]),docks=level.docks
 if(portrait){grid=grid[0].map((_,c)=>grid.map(r=>r[c]));docks=docks.map(d=>turn[d[0]]+d.slice(1))}
 const h=grid.length,w=grid[0].length,b={w,h,walls:new Set,magnets:[]},st={flip:0,A:-1,B:-1,C:-1}
 grid.flat().forEach((ch,i)=>{if(PIECES.includes(ch))st[ch]=i;if(ch==='#')b.walls.add(i);if(ch==='G')b.gate=i;if(ch==='+')b.sw=i})
 docks.forEach((d,n)=>{const side=d[0],index=d[1]-1,v=side==='N'||side==='S',lane=[]
  for(let k=0;k<(v?h:w);k++){const t=side==='N'||side==='W'?k:(v?h:w)-1-k;lane.push(v?t*w+index:index*w+t)}
  b.magnets.push({id:level.docks[n],side,index,lane,parcel:'ABC'.includes(d[2])?d[2]:undefined,toggle:d[2]==='T'?1<<b.magnets.filter(m=>m.toggle).length:0})})
 return[b,st]
}
const at=(st,c)=>PIECES.find(k=>st[k]===c)
const open=(st)=>board.gate!==undefined&&at(st,board.sw)!==undefined
// One pull is a whole ride: everything in the lane slides until something stops it.
function pull(st,m){
 const next={...st},shut=board.gate!==undefined&&!open(st)?board.gate:-9,push=(st.flip&m.toggle)>0
 const lane=push?[...m.lane].reverse():m.lane;let moved=false,free=0
 lane.forEach((c,o)=>{
  if(board.walls.has(c)||c===shut){free=o+1;return}
  const p=at(st,c);if(!p)return
  if(free===0&&!push&&m.parcel===p){next[p]=-1;moved=true;return}
  if(free!==o){next[p]=lane[free];moved=true}
  free++})
 if(!moved)return st
 next.flip^=m.toggle
 return next
}
const kinds=()=>['A','B','C'].filter(k=>level.grid.join('').includes(k))
const won=(st)=>['A','B','C'].every(k=>st[k]===-1)
const key=(st)=>[...PIECES.map(k=>st[k]),st.flip].join()
function solve(st){
 const seen=new Set([key(st)]);let q=[[st,null]]
 while(q.length){const n=[];for(const[x,first]of q)for(const m of board.magnets){const y=pull(x,m);if(y===x)continue;const f=first||m;if(won(y))return f;const k=key(y);if(!seen.has(k)){seen.add(k);n.push([y,f])}}q=n}
}
const el=(cls,html='',tag='div')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e}
// Nine slices of one baked 3 x 3 board; the drafts have a whole slab for two sizes and CSS cells.
const slab=(w,h,s)=>{
 if(final)return`<div class="slab" style="inset:${-1.52*s}px;border:${1.52*s}px solid transparent;border-image:url(${look.boardFrame()}) 304 fill / ${1.52*s}px round"></div>`
 const src=look.board(w,h),box=`left:${-(RIM+.6)*s}px;top:${-(RIM+.6)*s}px;width:${(w+2*RIM+1.2)*s}px`
 return(src?`<img class="slab" alt="" src="${src}" style="${box}">`:`<div class="slab" style="${box};height:${(h+2*RIM+1.2)*s}px;border:${(RIM+.6)*s}px solid transparent;border-image:url(${look.boardFrame()}) 211 stretch"></div>`)+'<div class="rim"></div>'}
const px=(c)=>[(c%board.w)*s,(c/board.w|0)*s]
function build(){
 const W=innerWidth,H=innerHeight,body=document.body.classList
 portrait=H>W*1.05
 const low=!portrait&&H<560
 body.toggle('portrait',portrait);body.toggle('land',!portrait);body.toggle('low',low)
 ;[board,state]=parse();history=[];moves=0
 const say=lessons[id]?portrait?60:low?40:64:0,clamp=(a,x,b)=>Math.max(a,Math.min(x,b))
 const big=portrait?Math.round(clamp(66,H*.125,W<600?112:136)):0                       // the move number on a phone
 const top=portrait?12+(W<600?68:86)+big*.72+(W<600?38:48):low?6:14,foot=portrait?W<600?102:124:low?6:14 // what the HUD takes above and below the board
 const wing=portrait?0:low?108:196                                           // free width each side of the board at least
 const room=[W-2*Math.max(wing,2),H-top-say-foot]
 s=Math.floor(Math.min(room[0]/(board.w+2*RIM+2*OUT),room[1]/(board.h+1.98),190))
 const bw=s*board.w,bh=s*board.h,bx=Math.round((W-bw)/2),by=Math.round(top+say+(room[1]-s*(board.h+1.98))/2+.84*s)
 const side=Math.round(bx-(RIM+OUT)*s)
 body.toggle('snug',!portrait&&side<(low?190:210))
 const root=document.documentElement.style
 root.setProperty('--s',s+'px');root.setProperty('--wing',side+'px')
 root.setProperty('--big',(portrait?big:Math.round(clamp(58,Math.min(H*(low?.21:.18),side*.64),210)))+'px')
 const video=!store.hints&&store.coins<20&&store.video
 const key=(i,n,label,extra='')=>`<button class="key" id="${i}" aria-label="${label}" title="${label}"><span>${svg(n)}</span>${extra}</button>`
 game.innerHTML=`
 <div id="lvl" class="glass chip">Úroveň <span class="num">${id}</span></div><div id="purse" class="glass chip">${coin}<span class="num">${store.coins}</span></div>
 <div id="tally"></div>
 <div id="keys"><div id="nav">${key('home',I.home,'Domů')}${key('pause',I.pause,'Pauza')}</div><div id="acts">${key('undo',I.undo,'Krok zpět')}${key('hint',I.bulb,store.hints?`Nápověda, máš ${store.hints}`:video?'Nápověda za video':'Nápověda za 20 mincí',`<b class="price num">${store.hints?`${store.hints}×`:video?svg(I.film):`${coin}20`}</b>`)}${key('again',I.restart,'Od začátku')}</div></div>
 <div id="board" style="left:${bx}px;top:${by}px;width:${bw}px;height:${bh}px">${slab(board.w,board.h,s)}<svg id="path" aria-hidden="true"></svg></div>${say?`<p id="say" style="top:${portrait?top+2:low?4:12}px;height:${say}px">${lessons[id].text}</p>`:''}`
 game.inert=false
 const bd=game.querySelector('#board');nodes={mags:{}}
 const put=(src,c,z)=>{const e=el('p',`<img class="sp" src="${src}" alt="">`),[x,y]=px(c);e.style.transform=`translate(${x}px,${y}px)`;e.style.zIndex=z;bd.append(e);return e}
 for(let c=0;c<board.w*board.h;c++){const[x,y]=px(c),e=el('cell');e.style.left=x+'px';e.style.top=y+'px';bd.append(e)
  if(c===board.sw)put(look.switch,c,2)
  if(board.walls.has(c))put(look.wall,c,10+(c/board.w|0)*10)}
 if(board.gate!==undefined){const z=5;nodes.shut=put(look.gateClosed,board.gate,z);nodes.open=put(look.gateOpen,board.gate,2)}
 for(const m of board.magnets){
  const[dx,dy]=step[m.side],v=dy!==0,deep=Math.max(44,(RIM+OUT)*s),w=v?s:deep,h=v?deep:s
  const x=v?m.index*s:(dx<0?-deep:bw),y=v?(dy<0?-deep:bh):m.index*s
  const cx=(v?(m.index+.5)*s:dx<0?-RIM/2*s:bw+RIM/2*s)-x,cy=(v?(dy<0?-RIM/2*s:bh+RIM/2*s):(m.index+.5)*s)-y
  const sx=cx-(m.parcel?dx*.04*s:0),sy=cy-(m.parcel?dy*.04*s:0),reach=(m.parcel?.32:.035)*s,ax=cx+dx*reach,ay=cy+dy*reach-(m.parcel?.05:.1)*s
  const glyph=m.toggle?`<span class="rock${v?'':' v'}" style="left:${ax}px;top:${ay}px"><b>${svg(I[m.side])}</b><b>${svg(I[opposite[m.side]])}</b></span>`:`<span class="ar" style="left:${ax}px;top:${ay}px">${svg(m.parcel?I['c'+m.side]:I[m.side])}</span>`
  const b=el(`mag${m.parcel?' k':''}`,`<img src="${m.parcel?look.dock(m.parcel,m.side):look.holder(m.side)}" alt="" style="left:${sx}px;top:${sy}px">${m.parcel?'':`<img class="dn" src="${look.holder(m.side,true)}" alt="" style="left:${sx}px;top:${sy}px">`}${glyph}`,'button')
  b.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px;--dx:${dx};--dy:${dy};--cx:${cx}px;--cy:${cy}px;${m.parcel?`--k:var(--${m.parcel.toLowerCase()})`:''}`
  b.setAttribute('aria-label',`${m.parcel?dockName[m.parcel]:m.toggle?'Přepínací magnet':'Magnet'} ${sideName[m.side]} ${m.index+1}`)
  const lane=el('lane'+(m.parcel?' k':'')),cs=m.lane.map(px),lx=Math.min(...cs.map(c=>c[0])),ly=Math.min(...cs.map(c=>c[1]))
  lane.style.cssText=`left:${lx+2}px;top:${ly+2}px;width:${(v?1:board.w)*s-4}px;height:${(v?board.h:1)*s-4}px`
  bd.append(lane,b)
  const show=(f)=>()=>{aim(m);lane.classList.toggle('on',f);busy||(f?route(m):unroute())}
  b.onpointerenter=b.onfocus=show(true);b.onpointerleave=b.onblur=show(false)
  b.onclick=()=>press(m)
  nodes.mags[m.id]={b,lane,m};aim(m)
 }
 for(const k of PIECES)if(state[k]>=0)nodes[k]=put(k==='X'?look.crate:look.parcel(k),state[k],zOf(state[k]))
 game.querySelector('#undo').onclick=()=>{if(busy||!history.length)return;[state,moves]=history.pop();paint();hud()}
 game.querySelector('#again').onclick=()=>{if(busy)return;[,state]=parse();history=[];moves=0;paint();hud()}
 game.querySelector('#hint').onclick=()=>{if(busy)return;solve(state)?dialog('hint'):nudge()}
 game.querySelector('#pause').onclick=()=>dialog('pause')
 game.querySelector('#home').onclick=()=>moves?dialog('leave'):go('home')
 paint();hud();teach()
}
// Dotted ride: where every parcel in the lane would stop, or that it leaves through the dock.
function route(m,at0){
 const next=pull(state,m),dir=state.flip&m.toggle?opposite[m.side]:m.side,[dx,dy]=step[dir];let out=''
 for(const k of PIECES)if(nodes[k]&&next[k]!==state[k]){
  const exit=next[k]===-1,mid=(p)=>[p[0]+s/2,p[1]+s/2],f=mid(at0?.[k]||px(state[k])),t=mid(px(exit?m.lane[0]:next[k])),col=`var(--${k.toLowerCase()})`
  const end=exit?[t[0]+dx*s*.42,t[1]+dy*s*.42]:t,n=Math.abs(end[0]-f[0])+Math.abs(end[1]-f[1]),gap=s*.2
  if(!exit)out+=`<rect x="${t[0]-s*.41}" y="${t[1]-s*.41}" width="${s*.82}" height="${s*.82}" rx="${s*.2}" fill="none" stroke="${col}" stroke-width="${Math.max(2,s*.03)}" stroke-dasharray="${s*.09} ${s*.075}" opacity=".75"/>`
  for(let d=s*.54;d<n-s*.14;d+=gap)out+=`<circle class="dot" style="--fx:${dx*gap}px;--fy:${dy*gap}px" cx="${f[0]+dx*d}" cy="${f[1]+dy*d}" r="${s*.048}" fill="${col}" stroke="#fff" stroke-width="${s*.014}"/>`
  const a=s*.17,q=[end[0]+dx*a,end[1]+dy*a]
  out+=`<path d="M${q[0]} ${q[1]}L${end[0]-dx*a*.7-dy*a} ${end[1]-dy*a*.7-dx*a}L${end[0]-dx*a*.7+dy*a} ${end[1]-dy*a*.7+dx*a}Z" fill="${col}" stroke="#fff" stroke-width="${s*.03}" stroke-linejoin="round" paint-order="stroke"/>`
 }
 game.querySelector('#path').innerHTML=out
}
const unroute=()=>{game.querySelector('#path').innerHTML=''}
const zOf=(c)=>11+(c/board.w|0)*10
const clearHint=()=>document.querySelectorAll('.hint').forEach(e=>e.classList.remove('hint'))
function aim(m){
 const{b,lane}=nodes.mags[m.id],dir=state.flip&m.toggle?opposite[m.side]:m.side
 b.querySelectorAll('.rock b').forEach((e,n)=>e.classList.toggle('on',n===(state.flip&m.toggle?1:0)))
 lane.style.setProperty('--to',{N:'to top',S:'to bottom',W:'to left',E:'to right'}[dir])
 lane.style.setProperty('--k',m.parcel?`var(--${m.parcel.toLowerCase()})`:'#3f5c92')
}
function paint(){
 for(const k of PIECES)if(nodes[k]){const c=state[k];nodes[k].getAnimations().forEach(a=>a.cancel());nodes[k].style.opacity=c<0?0:1;if(c>=0){const[x,y]=px(c);nodes[k].style.transform=`translate(${x}px,${y}px)`;nodes[k].style.zIndex=zOf(c)}}
 if(nodes.shut){const o=open(state);nodes.shut.style.opacity=o?0:1;nodes.open.style.opacity=o?1:0}
 for(const{m}of Object.values(nodes.mags))aim(m)
}
const upTo=(n)=>`do ${n} ${n===1?'tahu':'tahů'}`
function hud(){
 const left=moves<=level.three?3:moves<=level.two?2:1
 const goal=left===3?upTo(level.three):left===2?upTo(level.two):'bez limitu'
 game.querySelector('#tally').innerHTML=`<div id="moves"><small>Tahy</small><b class="num${moves>99?' long':''}">${moves}</b></div>
 <div id="score"><div class="stars">${[1,2,3].map(n=>star(n<=left)).join('')}</div><div id="goal">${goal}</div></div>
 <div id="gauge">${Array.from({length:level.two},(_,n)=>`<i class="${n<moves?'x':''}${n===level.three?' t':''}"></i>`).join('')}</div>
 <div id="cargo" aria-label="Doručeno ${kinds().filter(k=>state[k]===-1).length} z ${kinds().length}">${kinds().map(k=>`<b class="${state[k]===-1?'in':''}" style="--k:var(--${k.toLowerCase()})"><svg viewBox="0 0 24 24">${mark[k]}</svg></b>`).join('')}</div>`
 const undo=game.querySelector('#undo');undo.disabled=!history.length
 undo.classList.toggle('call',history.length>0&&!won(state)&&!solve(state))
}
async function press(m){
 if(busy)return
 clearHint();untoast()
 const next=pull(state,m),{b,lane}=nodes.mags[m.id]
 if(next===state){b.classList.remove('no');void b.offsetWidth;b.classList.add('no');return}
 busy=true;history.push([state,moves]);moves++
 lane.classList.add('on');route(m)
 const dir=state.flip&m.toggle?opposite[m.side]:m.side,[dx,dy]=step[dir],jobs=[]
 for(const k of PIECES)if(nodes[k]&&next[k]!==state[k]){
  const out=next[k]===-1,from=px(state[k]),to=out?px(m.lane[0]):px(next[k]),n=Math.max(Math.abs(to[0]-from[0]),Math.abs(to[1]-from[1]))/s
  const dur=calm()?1:140+n*70
  nodes[k].style.zIndex=zOf(out?m.lane[0]:next[k])
  const t=(p)=>`translate(${p[0]}px,${p[1]}px)`,back=[to[0]-dx*s*.06,to[1]-dy*s*.06]
  jobs.push((out?nodes[k].animate([{transform:t(from)},{transform:t(to),offset:.6},{transform:t([to[0]+dx*s*.8,to[1]+dy*s*.8])+' scale(.8)',opacity:0}],{duration:calm()?1:dur+220,easing:'cubic-bezier(.5,0,.5,1)',fill:'forwards'})
   :nodes[k].animate([{transform:t(from),easing:'cubic-bezier(.45,0,.7,.8)'},{transform:t(to),offset:.7,easing:'ease-out'},{transform:t(back),offset:.84,easing:'ease-in-out'},{transform:t(to)}],{duration:dur+90,fill:'forwards'})).finished)
  if(out)setTimeout(()=>{b.classList.add('got');setTimeout(()=>b.classList.remove('got'),600)},dur*.7)
 }
 await Promise.all(jobs)
 if(!calm())game.querySelector('#board').animate([{},{transform:`translate(${dx*2}px,${dy*2}px)`,offset:.3},{}],{duration:200,easing:'ease-out'})
 state=next;paint();hud();busy=false;unroute();teach()
 if(b.matches(':hover'))route(m);else lane.classList.remove('on')
 if(won(state)){busy=true;game.querySelector('#board').classList.add('lit');setTimeout(()=>{result();busy=false},calm()?0:750)}
}
