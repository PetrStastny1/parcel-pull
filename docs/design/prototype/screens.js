// Mock player: 31 levels done, the rest of the campaign ahead.
const store={coins:20,hints:0,streak:5,video:true,sound:true,music:true,vibration:true,calm:matchMedia('(prefers-reduced-motion:reduce)').matches,lang:'cs',day:3,
 owned:['parcel-1','board-1'],equipped:{parcel:'parcel-1',board:'board-1'},
 stars:Object.fromEntries(Array.from({length:31},(_,n)=>[n+1,[3,3,3,3,2,3,3,1,3,2,3,3,2,3,3,3,2,3,1,3][n%20]]))}
const lessons={
 1:{text:'Klepni na magnet. Přitáhne zásilku k sobě.',steps:1},
 2:{text:'Zásilka jede, dokud na něco nenarazí.',steps:2},
 3:{text:'Každá zásilka patří do doku se svým symbolem.',steps:1,first:'E3B'},
 4:{text:'Jedna zásilka může zastavit druhou.',steps:1},
 5:{text:'Záleží na pořadí. Krok zpět je vždy zdarma.',steps:0},
 21:{text:'Tenhle magnet střídá směr: přitáhne, pak odstrčí.',steps:2},
 41:{text:'Bedna nemá dok. Poslouží jako zarážka.',steps:1},
 61:{text:'Brána je otevřená, dokud něco stojí na spínači.',steps:1},
}
const worlds=['Ráno','Poledne','Západ','Soumrak','Mráz']
const shop={
 parcel:[['parcel-1','Sklo',0],['parcel-2','Opál',50],['parcel-3','Led',150],['parcel-4','Jantar',300],['parcel-5','Obsidián',500]],
 board:[['board-1','Čiré sklo',0],['board-2','Růženín',100],['board-3','Kouřové sklo',200],['board-4','Zlatá hrana',400]],
}
const days=[10,15,20,25,30,40,100]
const $=(q,r=document)=>r.querySelector(q),on=(q,f,r=document)=>r.querySelectorAll(q).forEach(e=>e.onclick=()=>f(e))
const done=()=>Object.keys(store.stars).length,total=()=>Object.values(store.stars).reduce((a,b)=>a+b,0)
const next=()=>Math.min(100,done()+1),worldOf=(n)=>(n-1)/20|0
const starsIn=(w)=>Object.entries(store.stars).filter(([n])=>worldOf(+n)===w).reduce((a,[,b])=>a+b,0)
const body=document.body
body.classList.toggle('baked',final)
let screen,world=0,pick

function go(name){
 screen=name;if(name!=='shop')pick=undefined;body.dataset.screen=name;body.classList.remove('won');shut()
 size()
 document.documentElement.style.setProperty('--bg-image',`url(${look.background(name==='game'?worldOf(id):name==='levels'?world:worldOf(next()))})`)
 ;({home,levels,shop:shopScreen,wait,game:build})[name]()
}
function size(){
 const W=innerWidth,H=innerHeight;portrait=H>W*1.05
 const low=!portrait&&H<560;body.classList.toggle('portrait',portrait);body.classList.toggle('land',!portrait);body.classList.toggle('low',low);body.classList.toggle('calm',store.calm)
 const root=document.documentElement.style
 root.setProperty('--m',(portrait?0:low?8:Math.round(Math.min(28,H*.032)))+'px')
 root.setProperty('--side',(low?Math.round(Math.max(264,Math.min(300,W*.36))):screen==='shop'?430:Math.round(Math.max(300,Math.min(360,W*.25))))+'px')
}
// A small board outside the level: same slab, same pieces, no buttons.
function scene(stage,{w,h,docks,pieces,ride}){
 const box=stage.getBoundingClientRect(),s=Math.floor(Math.min(box.width/(w+2*RIM+.3),box.height/(h+2*RIM+.5),190))
 document.documentElement.style.setProperty('--s',s+'px')
 const e=el('scene',slab(w,h,s));e.style.cssText=`width:${w*s}px;height:${h*s}px;left:${Math.round((box.width-w*s)/2)}px;top:${Math.round((box.height-(h+2*RIM+.4)*s)/2+(RIM+.1)*s)}px`
 for(let c=0;c<w*h;c++){const n=el('cell');n.style.left=c%w*s+'px';n.style.top=(c/w|0)*s+'px';e.append(n)}
 for(const d of docks){
  const[dx,dy]=step[d[0]],i=d[1]-1,k=d[2],cx=dy?(i+.5)*s:dx<0?-RIM/2*s:(w+RIM/2)*s,cy=dx?(i+.5)*s:dy<0?-RIM/2*s:(h+RIM/2)*s,reach=k?.32:.035
  const m=el('mag'+(k?' k':''),`<img alt="" src="${k?look.dock(k,d[0]):look.holder(d[0])}" style="left:${k?-dx*.04*s:0}px;top:${k?-dy*.04*s:0}px"><span class="ar" style="left:${dx*reach*s}px;top:${dy*reach*s-.05*s}px">${svg(k?I['c'+d[0]]:I[d[0]])}</span>`)
  m.style.cssText=`left:${cx}px;top:${cy}px;--cx:0px;--cy:0px;${k?`--k:var(--${k.toLowerCase()})`:''}`;e.append(m)
 }
 for(const[k,c]of pieces){
  const p=el('p',`<img class="sp" alt="" src="${k==='#'?look.wall:k==='X'?look.crate:look.parcel(k)}">`),x=c%w*s,y=(c/w|0)*s,place=(x,y)=>`translate(${x}px,${y}px)`
  p.style.transform=place(x,y);p.style.zIndex=11+(c/w|0)*10;e.append(p)
  if(ride?.[0]===k&&!store.calm){const[dx,dy]=step[ride[1]],n=ride[2],tx=x+dx*n*s,ty=y+dy*n*s
   p.animate([{transform:place(x,y),opacity:1},{transform:place(x,y),opacity:1,offset:.3,easing:'cubic-bezier(.45,0,.7,.8)'},{transform:place(tx,ty),opacity:1,offset:.42},{transform:place(tx+dx*s*.8,ty+dy*s*.8)+' scale(.8)',opacity:0,offset:.47},{transform:place(x,y),opacity:0,offset:.8},{transform:place(x,y),opacity:1,offset:.88},{transform:place(x,y),opacity:1}],{duration:4800,iterations:Infinity})}
 }
 stage.append(e)
}
const purse=()=>`<div class="glass tag" aria-label="Mince: ${store.coins}">${coin}<span class="num">${store.coins}</span></div>`
const back=(to='home')=>`<button class="glass round" data-go="${to}" aria-label="Zpět">${svg(I.W)}</button>`
const links=(r)=>on('[data-go]',e=>go(e.dataset.go),r)

function home(){
 const r=$('#home-screen'),again=done()>0,last=next()
 r.innerHTML=`<div class="side"><div class="logo">Parcel Pull</div>
 <div class="topbar"><div class="glass tag full" aria-label="Hvězdy: ${total()} ze 300">${star(true)}<span class="num">${total()}</span><small>z 300</small></div><div class="glass tag" aria-label="Série výher: ${store.streak}">${svg(I.flame)}<span class="num">${store.streak}</span></div>${purse()}</div>
 <div class="glass card-next"><span>Úroveň</span><b class="num">${last}</b><div class="meter"><i style="width:${done()}%"></i></div><span>${done()} ze 100 hotových</span>
  <div class="ahead"><div class="mini"><img src="${look.chest()}" alt=""><span>Truhla<small>za ${10-done()%10} ${plural(10-done()%10,'úroveň','úrovně','úrovní')}</small></span></div><div class="mini"><img src="${look.skin('parcel-2')}" alt=""><span>Opál<small>${store.coins} / 50</small></span></div></div></div>
 <button class="go" id="play">${again?'Pokračovat':'Hrát'} <small>Úroveň ${last}</small></button>
 <div class="tools"><button class="glass" data-go="levels">${svg(I.grid)}Úrovně</button><button class="glass" data-go="shop">${svg(I.bag)}Obchod</button><button class="glass" id="tune">${svg(I.tune)}Nastavení</button></div>${params.get('nosave')?'<p class="note">Postup se v tomhle prohlížeči neuloží.</p>':''}</div>
 <div class="stage"></div>`
 // The phone reads: numbers, picture, name, play, tools.
 if(portrait){const side=$('.side',r);r.append($('.topbar',r),$('.stage',r),$('.logo',r),$('#play',r),$('.tools',r),...r.querySelectorAll('.note'));side.remove()}
 scene($('.stage',r),{w:3,h:3,docks:['N2A','E1B','W2C','S3'],pieces:[['A',7],['B',0],['C',5],['#',8]],ride:['A','N',2]})
 links(r);$('#play').onclick=()=>{open_(last);go('game')};$('#tune').onclick=()=>dialog('settings')
}
function levels(){
 const r=$('#levels-screen'),first=world*20+1,now=next()
 r.innerHTML=`<div class="side"><div class="topbar">${back()}<h2>Úrovně</h2><div class="glass tag" aria-label="Hvězdy: ${total()} ze 300">${star(true)}<span class="num">${total()}</span></div></div>
 <div id="worlds" class="${portrait?'glass':''}" role="tablist">${worlds.map((n,w)=>`<button class="${portrait?'':'glass'}" role="tab" aria-selected="${w===world}" aria-label="${n}, úrovně ${w*20+1} až ${w*20+20}"><em>${n}</em><span>${w*20+1}–${w*20+20}</span><b class="wst">${now>w*20?`${star(true)}<i class="num" style="font-style:normal">${starsIn(w)}</i>`:svg(I.lock)}</b></button>`).join('')}</div></div>
 <div class="worldname">${worlds[world]}<span class="got">${star(true)}<span class="num">${starsIn(world)} z 60</span></span></div>
 <div class="grid">${Array.from({length:20},(_,i)=>{const n=first+i,g=store.stars[n]
  return n===now&&!g?`<button class="lv now" data-n="${n}" aria-current="true" aria-label="Úroveň ${n}, další na řadě"><span class="num">${n}</span>${svg(I.play)}</button>`
   :g?`<button class="glass lv${g===3?' gold':''}" data-n="${n}" aria-label="Úroveň ${n}, hvězdy: ${g} ze 3"><span class="num">${n}</span><span class="stars">${[1,2,3].map(x=>star(x<=g)).join('')}</span></button>`
   :`<button class="glass lv" disabled aria-label="Úroveň ${n}, zamčená"><span class="num">${n}</span>${svg(I.lock)}</button>`}).join('')}</div>`
 links(r);on('#worlds button',e=>{world=[...e.parentNode.children].indexOf(e);go('levels')},r);on('[data-n]',e=>{open_(+e.dataset.n);go('game')},r)
}
function shopScreen(){
 const r=$('#shop-screen');pick||={...store.equipped,last:'parcel'}
 const owns=(id,p)=>p===0||store.owned.includes(id)
 const tile=(slot,[id,name,price])=>{const worn=store.equipped[slot]===id,own=owns(id,price)
  const state=worn?`<span class="on">${svg(I.check)}</span>`:own?svg(I.check):`${coin}<span class="num">${price}</span>`
  return`<button class="glass" data-slot="${slot}" data-id="${id}" aria-pressed="${pick[slot]===id&&pick.last===slot}" aria-label="${name}, ${worn?'nasazeno':own?'vlastníš':`cena ${price} mincí${store.coins<price?`, chybí ${price-store.coins}`:''}`}"><span class="thumb${slot==='board'?' b':''}"><img alt="" src="${look.skin(id)}"></span><em>${name}</em><span class="row${!own&&store.coins<price?' off':''}">${state}</span></button>`}
 const[id,name,price]=shop[pick.last].find(x=>x[0]===pick[pick.last]),own=owns(id,price),short=price-store.coins
 const deal=own?`<div><b>${name}</b><p>Nasazeno</p></div><span class="on">${svg(I.check)}</span>`
  :short<=0?`<div><b>${name}</b><p>Zbude ${coin}<span class="num">${store.coins-price}</span></p></div><button class="go" id="buy">Koupit <span class="cost">${coin}<span class="num">${price}</span></span></button>`
  :`<div style="grid-column:1/-1"><b>${name}</b><div class="meter"><i style="width:${store.coins/price*100}%"></i></div><p style="justify-content:space-between;margin-top:7px"><span>Chybí ${short} mincí</span><span class="num">${store.coins} / ${price}</span></p></div>`
 r.innerHTML=`<div class="side"><div class="topbar">${back()}<h2>Obchod</h2>${purse()}</div>
 <div class="group"><h3>Zásilky</h3><div class="sw">${shop.parcel.map(x=>tile('parcel',x)).join('')}</div></div>
 <div class="group"><h3>Deska</h3><div class="sw">${shop.board.map(x=>tile('board',x)).join('')}</div></div>
 <div class="glass deal" aria-live="polite">${deal}</div></div><div class="stage"></div>`
 if(portrait)$('.topbar',r).after($('.stage',r))
 const st=$('.stage',r)
 scene(st,{w:3,h:2,docks:['N1A','N2B','N3C','E1','W2'],pieces:[['A',3],['B',1],['C',5],['X',4]]})
 links(r)
 on('[data-slot]',e=>{const{slot,id}=e.dataset;pick[slot]=id;pick.last=slot;if(owns(id,shop[slot].find(x=>x[0]===id)[2]))store.equipped[slot]=id;shopScreen()},r)
 on('#buy',()=>{store.coins-=price;store.owned.push(id);store.equipped[pick.last]=id;shopScreen()},r)
}
function wait(){$('#wait-screen').innerHTML=`<div class="logo">Parcel Pull</div><div class="meter" role="progressbar" aria-label="Připravujeme hru"><i></i></div>`}

// ---------------------------------------------------------------- dialogs
const X=`<button class="glass close" data-shut aria-label="Zavřít">${svg(I.x)}</button>`
const toggleRow=(k,label)=>`<button role="switch" aria-checked="${store[k]}" data-flip="${k}">${label}<span class="switch"><i></i></span></button>`
const flip=(k,label,icon)=>`<button class="glass flip" aria-pressed="${store[k]}" data-flip="${k}">${svg(I[icon])}${label}</button>`
const dialogs={
 pause:()=>`${X}<h2>Pauza</h2><button class="go" data-shut>Pokračovat ${svg(I.play)}</button>
  <div class="three">${flip('music','Hudba','music')}${flip('sound','Zvuky','sound')}<button class="glass flip" data-dialog="settings">${svg(I.tune)}Nastavení</button></div>
  <div class="pair"><button class="glass second" data-go="levels">${svg(I.grid)}Úrovně</button><button class="glass second" data-home>${svg(I.home)}Domů</button></div>`,
 settings:()=>`${X}<h2>Nastavení</h2><div class="rows">${toggleRow('music','Hudba')}${toggleRow('sound','Zvuky')}${toggleRow('vibration','Vibrace')}${toggleRow('calm','Omezit pohyb')}
  <div>Jazyk<span class="seg">${[['cs','Čeština'],['en','English']].map(([k,n])=>`<button aria-pressed="${store.lang===k}" data-lang="${k}">${n}</button>`).join('')}</span></div>
  <button class="warn" data-dialog="reset">Nová hra…</button></div>`,
 hint:()=>`${X}<h2>Nápověda</h2><p>Ukáže magnet dalšího tahu na nejkratší cestě.</p><div class="acts2${store.hints||!store.video?' one':''}">${store.hints
   ?`<button class="go" data-hint="0">Použít nápovědu <small>máš ${store.hints}</small></button>`
   :`${store.coins>=20?`<button class="go" data-hint="20">Ukázat za <span class="cost">${coin}<span class="num">20</span></span></button>`:`<p>Máš ${store.coins} mincí, potřebuješ 20.</p>`}${store.video?`<button class="glass second" data-hint="0">${svg(I.film)}Ukázat za video</button>`:''}`}</div>`,
 leave:()=>`${X}<h2>Opustit úroveň?</h2><p>Postup v ní se ztratí a série výher začne od nuly.</p><div class="acts2"><button class="go" data-shut>Zůstat</button><button class="glass second" data-go="home">Opustit</button></div>`,
 reset:()=>`${X}<h2>Opravdu začít znovu?</h2><p>Smažou se úrovně, hvězdy a série. Mince a vzhledy ti zůstanou.</p><div class="acts2"><button class="go" data-shut>Zrušit</button><button class="glass second warn" data-reset>Začít znovu</button></div>`,
 daily:()=>`<h2 style="padding:0">Denní odměna</h2><div class="days">${days.map((n,i)=>{const d=i+1,c=d<store.day?'done':d===store.day?'today':''
   return`<div class="day ${c}${d===7?' big':''}"${c==='today'?' aria-current="date"':''}>${d===7?`<img alt="" src="${look.chest()}"><span>Den 7<b>${coin}100</b></span>`:`Den ${d}${c==='done'?svg(I.check):`<b>${coin}${n}</b>`}`}</div>`}).join('')}</div>
  <div class="acts2${store.video?'':' one'}"><button class="go" data-claim>Vyzvednout <span class="cost">${coin}<span class="num">${days[store.day-1]}</span></span></button>${store.video?`<button class="glass second" data-claim>${svg(I.film)}Zdvojit na ${days[store.day-1]*2}</button>`:''}</div>`,
 error:()=>`<h2 style="padding:0">Úroveň se nenačetla</h2><p>Zkontroluj připojení a zkus to znovu.</p><div class="acts2"><button class="go" data-shut>Zkusit znovu</button><button class="glass second" data-go="home">Domů</button></div>`,
 waitad:()=>`<div class="spin"></div><p style="text-align:center">Čekáme na video…</p>`,
 loadlevel:()=>`<div class="spin"></div><p style="text-align:center">Načítáme úroveň…</p>`,
}
let shown
function dialog(name,from){
 const v=$('#veil');shown=name;v.className='on'
 v.innerHTML=`<div class="dlg${name==='daily'?' wide':''}" role="dialog" aria-modal="true">${dialogs[name]()}</div>`
 const under=()=>from?dialog(from):shut()
 on('[data-shut]',under,v);on('[data-go]',e=>go(e.dataset.go),v)
 on('[data-dialog]',e=>dialog(e.dataset.dialog,name),v)
 on('[data-flip]',e=>{const k=e.dataset.flip;store[k]=!store[k];e.setAttribute(e.hasAttribute('role')?'aria-checked':'aria-pressed',store[k]);body.classList.toggle('calm',store.calm)},v)
 on('[data-lang]',e=>{store.lang=e.dataset.lang;v.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b===e))},v)
 on('[data-home]',()=>moves?dialog('leave','pause'):go('home'),v)
 on('[data-hint]',e=>{store.coins-=+e.dataset.hint;$('#purse .num').textContent=store.coins;shut();const m=solve(state);m&&nodes.mags[m.id].b.classList.add('hint')},v)
 on('[data-claim]',()=>{store.coins+=days[store.day-1];go('home')},v)
 on('[data-reset]',()=>{store.stars={};store.streak=0;open_(1);go('game')},v)
 v.onclick=(e)=>{if(e.target===v&&!['daily','waitad','loadlevel','error'].includes(name))under()}
}
const shut=()=>{shown=undefined;const v=$('#veil');v.className='';v.innerHTML=''}
addEventListener('keydown',e=>{if(e.key==='Escape'){if(shown)$('#veil').click();else if(screen==='game'&&!body.classList.contains('won'))dialog('pause');else if(screen!=='home')go('home')}})
const toast=(t)=>{const e=$('#toast');e.textContent=t;e.className='on'},untoast=()=>{$('#toast').className=''}
function nudge(){const u=$('#undo');u.animate([{},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{}],220)}

// ---------------------------------------------------------------- lesson
function teach(){
 document.querySelectorAll('.teach').forEach(e=>e.classList.remove('teach'));document.querySelectorAll('.hand').forEach(e=>e.remove())
 const l=lessons[id];if(!l||moves>=l.steps||won(state))return
 const m=l.first?board.magnets.find(x=>x.id===l.first):solve(state);if(!m)return
 const{b}=nodes.mags[m.id],h=el('hand',`<svg viewBox="0 0 24 24">${I.hand}</svg>`);b.classList.add('teach')
 h.style.left=b.offsetLeft+b.offsetWidth/2+'px';h.style.top=b.offsetTop+b.offsetHeight/2+'px';$('#board').append(h)
}

// ---------------------------------------------------------------- win
const plural=(n,a,b,c)=>n===1?a:n>1&&n<5?b:c
function result(kind='stars'){
 const r=$('#result'),got=moves<=level.three?3:moves<=level.two?2:1,had=store.stars[id]||0,plus=Math.max(0,got-had)*5
 const first=!had,chest=first&&id%10===0,last=id===100
 if(kind==='stars'){store.stars[id]=Math.max(got,had);store.coins+=plus;if(first)store.streak++}
 document.querySelectorAll('.lane.on').forEach(e=>e.classList.remove('on'))
 const opal=Math.min(1,store.coins/50),toChest=10-done()%10
 const close=`<button class="glass close" aria-label="Domů">${svg(I.x)}</button>`
 const trophy=`<div class="trophy">${[1,2,3].map(n=>`<img class="s${n}${[1,3,2][n-1]<=got?'':look.starEmpty?' empty':' off'}" src="${[1,3,2][n-1]<=got||!look.starEmpty?look.star:look.starEmpty}" alt="">`).join('')}</div>`
 const hero={
  stars:`<div><h1>Úroveň ${id} hotová</h1><p>${got===3?'Nejkratší možná cesta':`Na tři hvězdy stačí ${level.three} ${plural(level.three,'tah','tahy','tahů')}`}</p></div>${trophy}
   <div class="pills"><div class="glass pill">Tahy <b class="num">${moves}</b></div><div class="glass pill">${coin}${plus?`<b class="num">+${plus}</b><span class="sub">máš ${store.coins}</span>`:`<b class="num">${store.coins}</b>`}</div></div>`,
  chest:`<div><h1>Truhla je tvoje</h1><p>Za deset hotových úrovní</p></div><div class="trophy chest"><img src="${look.chest(true)}" alt=""></div>
   <div class="pills" style="grid-template-columns:1fr"><div class="glass pill">${coin}<b class="num">+100</b><span class="sub">máš ${store.coins}</span></div></div>`,
  final:`<div><h1>Všech 100 úrovní</h1><p>Kampaň máš celou</p></div>${trophy}<div class="pills"><div class="glass pill">${star(true)}<b class="num">${total()}</b><span class="sub">z 300</span></div><div class="glass pill">${coin}<b class="num">${store.coins}</b></div></div>`,
 }[kind]
 const extra=`<div class="extra"><button class="skinrow" aria-label="Obchod"><img class="skin" src="${look.skin('parcel-2')}" alt=""><span class="grow"><span class="name"><span>Vzhled Opál</span><span class="num">${opal<1?`${store.coins} / 50`:'Můžeš koupit'}</span></span><span class="bar" style="display:block"><i style="--part:${opal};--from:${Math.max(0,(store.coins-plus)/50)}"></i></span></span></button>
  <div class="mini"><img src="${look.chest()}" alt=""><span>Truhla<small>za ${toChest} ${plural(toChest,'úroveň','úrovně','úrovní')}</small></span></div><div class="mini">${svg(I.flame)}<span>Série ${store.streak}<small>${plural(store.streak,'výhra','výhry','výher')} v řadě</small></span></div></div>`
 const act={
  stars:`<button class="go" data-next="${chest?'chest':'level'}">${chest?'Otevřít truhlu':`Další úroveň ${svg(I.play)}`}</button>${plus&&store.video?`<button class="glass twice">${svg(I.film)}Zdvojit mince +${plus}</button>`:''}${extra}<div class="more"><button class="glass" data-next="again">Hrát znovu</button><button class="glass" data-next="levels">Úrovně</button></div>`,
  chest:`<button class="go" data-next="${last?'final':'level'}">${last?'Pokračovat':`Další úroveň ${svg(I.play)}`}</button>${extra}`,
  final:`<button class="go" data-next="levels">${total()<300?'Doplnit hvězdy':'Vybrat úroveň'}</button><div class="more"><button class="glass" data-next="shop">Obchod</button><button class="glass" data-next="home">Domů</button></div>`,
 }[kind]
 r.innerHTML=`<div class="win glass">${close}<div class="hero">${hero}</div><div class="act">${act}</div></div>`
 body.classList.add('won');game.inert=true
 $('.close',r).onclick=()=>go('home')
 on('.skinrow',()=>go('shop'),r)
 on('.twice',e=>{store.coins+=plus;e.remove();$('.pill .sub',r).textContent=`máš ${store.coins}`;$('.pills .pill:last-child b',r).textContent=`+${plus*2}`},r)
 on('[data-next]',e=>{const n=e.dataset.next;if(n==='chest'){store.coins+=100;result('chest')}else if(n==='final')result('final')
  else if(n==='level'){if(last)return result('final');open_(id+1);go('game')}else if(n==='again')go('game');else{if(n==='levels')world=worldOf(id);go(n)}},r)
}

// ---------------------------------------------------------------- start
function start(){
 if(store.calm)body.classList.add('calm')
 world=worldOf(next())
 if(mode==='shop'){Object.assign(store,{coins:260,owned:['parcel-1','board-1','parcel-2','board-2'],equipped:{parcel:'parcel-2',board:'board-1'}})
  const w=params.get('pick')||'parcel-3';pick={...store.equipped,last:w.split('-')[0]};pick[pick.last]=w}
 if(params.get('novideo'))store.video=false
 if(params.get('hints'))store.hints=+params.get('hints')
 if(params.get('coins'))store.coins=+params.get('coins')
 if(params.get('level')){for(let n=1;n<id;n++)store.stars[n]||=n%5?3:2;for(let n=id;n<=100;n++)delete store.stars[n];world=worldOf(id)}
 const screens=['home','levels','shop'],over=['hint','pause','leave','error','waitad','loadlevel']
 if(screens.includes(mode))return go(mode)
 if(mode==='loading')return go('wait')
 if(['daily','settings','reset'].includes(mode)){go('home');return dialog(mode)}
 go('game')
 if(over.includes(mode))return dialog(mode)
 if(mode==='pull')return freeze()
 if(mode==='deadend')return deadend()
 if(mode==='result'){moves=level.three+(+params.get('over')||0);state={...state,A:-1,B:-1,C:-1};paint();result()}
 if(mode==='chest'){moves=level.three;store.stars[id]=3;store.coins+=115;result('chest')}
 if(mode==='final'){for(let n=1;n<=100;n++)store.stars[n]=n%7?3:2;moves=level.three;store.coins=340;result('final')}
 if(mode==='toast')toast('Video teď není k dispozici')
}
// Pictures for the bible: a pressed magnet with its dotted path, and a dead end.
function freeze(){const m=board.magnets.find(m=>m.id===params.get('magnet'))||solve(state),{b,lane}=nodes.mags[m.id];lane.classList.add('on');b.classList.add('down');route(m)}
function deadend(){
 const seen=new Set([key(state)]);let q=[[state,[]]]
 while(q.length){const n=[];for(const[x,path]of q)for(const m of board.magnets){const y=pull(x,m);if(y===x||won(y))continue;const k=key(y);if(seen.has(k))continue;seen.add(k);if(!solve(y)){history=[...path,x].map((p,i)=>[p,i]);state=y;moves=path.length+1;paint();hud();return teach()}n.push([y,[...path,x]])}q=n}
}
start()
let timer
addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>{
 if(body.classList.contains('won'))return size()
 const d=shown
 if(screen==='game'){const keep=[state,moves,history],was=portrait;build();if(was===portrait){[state,moves,history]=keep;paint();hud();teach()}}else go(screen)
 if(d)dialog(d)
},120)})
