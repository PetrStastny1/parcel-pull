// Writes on the plates, wheels and keys of the painted scene; anchors.js says where they are. Icons: Lucide (ISC).
const I={"home": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"/><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/>", "undo": "<path d=\"M9 14 4 9l5-5\"/><path d=\"M4 9h10.5a5.5 5.5 0 0 1 0 11H11\"/>", "restart": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/>", "bulb": "<path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\"/><path d=\"M9 18h6\"/><path d=\"M10 22h4\"/>", "play": "<path d=\"M7 4.500v15l12-7.500z\"/>", "film": "<path d=\"M20.200 6 3 11l-.9-2.400c-.3-1.100.3-2.200 1.300-2.500l13.500-4c1.100-.3 2.200.3 2.500 1.300Z\"/><path d=\"m6.200 5.300 3.100 3.900\"/><path d=\"m12.400 3.400 3.100 4\"/><path d=\"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z\"/>", "check": "<path d=\"M20 6 9 17l-5-5\"/>", "grid": "<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"/>", "lock": "<rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>", "x": "<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>", "bag": "<path d=\"M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z\"/><path d=\"M3 6h18\"/><path d=\"M16 10a4 4 0 0 1-8 0\"/>", "pause": "<path d=\"M8 5v14M16 5v14\" stroke-width=\"4\"/>", "back": "<path d=\"m12 19-7-7 7-7\"/><path d=\"M19 12H5\"/>"}
const svg=(n)=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`
const coin='<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#FFE38A"/><stop offset=".5" stop-color="#FFC02E"/><stop offset="1" stop-color="#E68A00"/></linearGradient></defs><circle cx="12" cy="12" r="11" fill="url(#g)" stroke="#A86200" stroke-width="1.2"/><circle cx="12" cy="12" r="7.6" fill="none" stroke="#B87400" stroke-opacity=".6" stroke-width="1.3"/><path d="m12 7.6 1.35 2.8 3.05.42-2.22 2.13.54 3.03L12 14.53l-2.72 1.45.54-3.03-2.22-2.13 3.05-.42z" fill="#B87400" fill-opacity=".75"/></svg>'
const screen=new URLSearchParams(location.search).get('s')||'game'
const kind=innerHeight>innerWidth?'phone':'desktop',A=ANCHORS[`${screen}-${kind}`],P=kind==='phone'
const scene=document.getElementById('scene')
scene.style.backgroundImage=`url(img/${screen}-${kind}.webp)`
const put=(name,html,size,{dx=0,dy=0,tag='div',cls='',label='',w,h}={})=>{
 const[x,y,aw,ah]=A[name],e=document.createElement(tag)
 e.className=cls;e.innerHTML=html;if(label){e.setAttribute('aria-label',label);e.title=label}
 e.style.cssText=`left:${x+dx}px;top:${y+dy}px;font-size:${size}px;${w||aw?`width:${w||aw}px;`:''}${h||ah?`height:${h||ah}px;`:''}`
 scene.append(e);return e
}
const key=(name,icon,label,k=.5)=>{const d=A[name][2];put(name,svg(icon),d*k,{tag:'button',label,w:Math.max(44,d*1.1),h:Math.max(44,d*1.1)})}
const drum=(name,n)=>put(name,`<b class="up num">${(n+9)%10}</b><b class="num">${n}</b><b class="dn num">${(n+1)%10}</b>`,A[name][3]*.80,{cls:'drum'})

// text on a long key
const pill=(name,html,size,label)=>put(name,html,size,{tag:'button',cls:'pill',label})
const paper=(html)=>{const[x,y,w,h]=A.sheet,e=document.createElement('div');e.className='paper';e.innerHTML=html;e.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;scene.append(e)}
const mark=(size)=>`<svg class="postmark" viewBox="0 0 200 110" style="width:${size}px" aria-hidden="true"><defs><path id="arc" d="M16 55a39 39 0 0 1 78 0"/><path id="arc2" d="M10 55a45 45 0 0 0 90 0"/></defs><g fill="none" stroke="#1d3f8f" stroke-width="2.6"><circle cx="55" cy="55" r="50"/><circle cx="55" cy="55" r="30" stroke-width="1.8"/>${[0,1,2,3].map(i=>`<path stroke-width="3" d="M108 ${31+i*16}q11-9 22 0t22 0 22 0 22 0"/>`).join('')}</g><g fill="#1d3f8f" font-family="Stencil" text-anchor="middle"><text font-size="13.500" letter-spacing="1.500"><textPath href="#arc" startOffset="50%">DORUČENO</textPath></text><text x="55" y="63" font-size="25">38</text><text font-size="10"><textPath href="#arc2" startOffset="50%" letter-spacing="1">★ ★ ★</textPath></text></g></svg>`

const screens={
 hud(coins){
  put('level','Úroveň&nbsp;<span class="num">38</span>',P?21:30,{cls:'cut'})
  put('coins',`<span class="num">${coins}</span>`,P?23:32,{cls:'cut',dx:P?10:14})
 },
 tally(n){
  drum('drum0',0);drum('drum1',n)
  put('tallyTitle','Tahy',P?15:25,{cls:'cut light'})
  put('goal','do 8 tahů',P?17:21,{cls:'small'})
 },
 game(){
  screens.hud(45);screens.tally(2)
  for(const[x,y,w,h]of A.bars){const e=document.createElement('i');e.className='bar';e.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;scene.append(e)}
  key('home','home','Domů');key('undo','undo','Krok zpět');key('hint','bulb','Nápověda za 20 mincí nebo za video',.52);key('restart','restart','Od začátku');key('pause','pause','Pauza')
  const d=A.hint[2]
  put('hint',`${coin}20<u></u>${svg('film')}`,15,{cls:'tag num',dy:d*(P?.70:.66)}).style.cssText+='width:auto;height:24px'
 },
 result(){
  screens.hud(60);if(!P)screens.tally(8)
  paper(`<h1>Úroveň 38${P?'<br>':' '}hotová</h1><p>Nejkratší možná cesta</p><hr><dl><div><dt>Tahy</dt><dd class="num">8</dd></div><div><dt>Mince</dt><dd class="num">${coin}+15</dd></div></dl><hr><div class="next"><div><span>Vzhled Opál</span><span class="num">35 / 50</span></div><i><b style="width:70%"></b></i></div>${mark(P?96:158)}`)
  key('again','restart','Hrát znovu',.48);key('levels','grid','Úrovně',.46)
  pill('next',`Další úroveň${svg('play')}`,P?27:36,'Další úroveň')
  pill('twice',`${svg('film')}<span class="num">+15</span>${coin}`,P?20:20,'Zdvojit mince za video, +15')
 },
 shop(){
  put('level','Obchod',P?22:31,{cls:'cut'})
  put('coins','<span class="num">260</span>',P?20:30,{cls:'cut',dx:P?13:15})
  const tag=(slot,list)=>list.forEach(([name,price,state],i)=>{
   put(`tag${slot}${i}`,state==='on'?'<b class="worn">'+svg('check')+'</b>':state==='own'?svg('check'):`${coin}<span class="num">${price}</span>`,P?13.5:17,{cls:'price'+(price>260?' far':'')})
   put(`name${slot}${i}`,name,P?12:16,{cls:'name'})
   put(`item${slot}${i}`,'',10,{tag:'button',label:`${name}, ${state==='on'?'nasazeno':state==='own'?'vlastníš':`cena ${price} mincí`}`})})
  tag('p',[['Sklo',0,'own'],['Opál',50,'on'],['Led',150],['Jantar',300],['Obsidián',500]])
  tag('b',[['Čiré sklo',0,'on'],['Růženín',100,'own'],['Kouřové sklo',200],['Zlatá hrana',400]])
  put('rowp','Zásilky',P?20:27,{cls:'cut light'});put('rowb','Deska',P?20:27,{cls:'cut light'})
  put('plate',`<span class="sel"><b class="cutname">Led</b><span>zbude ${coin}<span class="num">110</span></span></span>`,P?17:18)
  key('back','back','Zpět')
  pill('buy',`Koupit&nbsp;${coin}<span class="num">150</span>`,P?26:28,'Koupit Led za 150 mincí')
 },
}
document.fonts.ready.then(()=>{screens[screen]();document.body.dataset.ready=1})
