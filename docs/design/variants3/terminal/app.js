// Static mockup: index.html?s=game|result|shop. Portrait screens show the board mirrored along its diagonal.
const I={home:'<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="4.200"/>',undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.500a5.500 5.500 0 0 1 0 11H11"/>',restart:'<path d="M3 12a9 9 0 1 0 9-9 9.750 9.750 0 0 0-6.740 2.740L3 8"/><path d="M3 3v5h5"/>',bulb:'<path d="M15 14c.2-1 .7-1.700 1.500-2.500 1-.9 1.500-2.200 1.500-3.500A6 6 0 0 0 6 8c0 1 .2 2.200 1.500 3.500.7.7 1.300 1.500 1.500 2.500"/><path d="M9 18h6"/><path d="M10 22h4"/>',film:'<path d="M20.200 6 3 11l-.9-2.400c-.3-1.100.3-2.200 1.300-2.500l13.500-4c1.100-.3 2.200.3 2.500 1.300Z"/><path d="m6.200 5.300 3.100 3.900"/><path d="m12.400 3.400 3.100 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',play:'<path d="M7 4.500v15l12-7.500z"/>',check:'<path d="M20 6 9 17l-5-5" stroke-width="3.200"/>',back:'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1.500"/><rect x="14" y="3" width="7" height="7" rx="1.500"/><rect x="14" y="14" width="7" height="7" rx="1.500"/><rect x="3" y="14" width="7" height="7" rx="1.500"/>'}
const svg=(d)=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`
const coin='<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11.500" fill="url(#gold)" stroke="#B87400" stroke-width="1"/><circle cx="12" cy="12" r="7" fill="#ffffff30" stroke="#B87400" stroke-opacity=".75" stroke-width="1.400"/><path d="M4.500 9.500A8 8 0 0 1 10 4.300" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/></svg>'
const screen=new URLSearchParams(location.search).get('s')||'game'
const W=innerWidth,H=innerHeight,P=H>W
document.body.className=P?'p':'d'
const img=(n,x,y,w,z,extra='')=>`<img alt="" src="${n.startsWith('parcel-3')?'../../assets/game/':'img/'}${n}.webp" style="left:${x}px;top:${y}px;width:${w}px;${z!=null?`z-index:${z};`:''}${extra}">`
const key=(icon,label,k,tag='')=>`<button class="key" aria-label="${label}" style="--k:${k}px"><img alt="" src="img/button.webp">${svg(I[icon])}${tag?`<span class="tag">${tag}</span>`:''}</button>`
const at=(l,t,w,h,e='')=>`style="left:${l}px;top:${t}px;width:${w}px;${h?`height:${h}px;`:''}${e}"`
const DIR={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]},turn={N:'W',W:'N',E:'S',S:'E'},opp={N:'S',S:'N',E:'W',W:'E'},ANG={N:0,E:90,S:180,W:270}

// the board; x0,y0 = centre of the board, s = cell
function board(lv,cx,cy,s,drop){
 let{c,r,pieces,edges,pic}=lv
 const RIM=.74,w=c+2*RIM,h=r+2*RIM,x0=cx-c*s/2,y0=cy-r*s/2
 let o=`<div class="shade" style="left:${cx-w*s*.44}px;top:${cy-h*s*.40+drop}px;width:${w*s*.88}px;height:${h*s*.86}px"></div>`
 o+=img(pic,cx-(w+.5)*s/2,cy+.34*s-(h+1.1)*s/2,(w+.5)*s,0)
 for(const[n,x,y]of pieces)o+=img(n,x0+(x-.5)*s-.9*s,y0+(y-.5)*s-.82*s,1.8*s,10+y*2)
 for(const[side,i,kind]of edges){
  const[dx,dy]=DIR[side],dock=/[abc]/.test(kind),d=dock?.50:.42,v=side==='N'||side==='S'
  const x=v?x0+(i-.5)*s:side==='W'?x0-d*s:x0+c*s+d*s,y=v?(side==='N'?y0-d*s:y0+r*s+d*s):y0+(i-.5)*s,z=side==='S'?32:v?6:8+i*2
  o+=img(dock?'dock-'+kind:'magnet',x-.7*s,y-.7*s,1.4*s,z)
  const arrow=(side,col,w=3)=>`<g transform="rotate(${ANG[side]})"><path d="M0 8V-8M-7 -1.500 0-8.500 7-1.500" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></g>`
  let g
  if(dock)g=`<svg width="${.2*s}" viewBox="-12 -12 24 24" style="position:absolute;left:${x+dx*.275*s-.1*s}px;top:${y+dy*.262*s-.16*s}px;z-index:${z}"><g transform="rotate(${ANG[side]})"><path d="M-8 4 0-4 8 4" fill="none" stroke="#fff" stroke-width="4.200" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`
  else if(kind==='t')g=`<svg width="${.6*s}" viewBox="-30 -30 60 60" style="position:absolute;left:${x-.3*s}px;top:${y-.41*s}px;z-index:${z}">${v?`<path d="M0-29A29 29 0 0 1 0 29Z" fill="#12296A"/><g transform="translate(-13 0) scale(.95)">${arrow(side,'#7A8DB0')}</g><g transform="translate(13 0)">${arrow(opp[side],'#fff',4)}</g>`:`<path d="M-29 0A29 29 0 0 0 29 0Z" fill="#12296A"/><g transform="translate(0 -13) scale(.95)">${arrow(side,'#7A8DB0')}</g><g transform="translate(0 13)">${arrow(opp[side],'#fff',4)}</g>`}</svg>`
  else g=`<svg width="${.46*s}" viewBox="-14 -14 28 28" style="position:absolute;left:${x-.23*s}px;top:${y-.34*s}px;z-index:${z}">${arrow(side,'#0D2150',3.4)}</svg>`
  o+=g}
 return`<div class="board">${o}</div>`
}
// level 46 after two moves: N4, then E1, which sent the blue parcel off
const L={c:5,r:4,pic:'board-d',pieces:[['parcel-b',5,1],['parcel-c',4,2],['wall',2,3],['wall',3,3],['crate',5,4]],edges:[['E',1,'a'],['W',4,'b'],['S',5,'c'],['N',4,'t'],['N',5,'m'],['E',2,'m'],['S',3,'m'],['S',2,'m']]}
const flip=(l)=>({c:l.r,r:l.c,pic:'board-p',pieces:l.pieces.map(([n,x,y])=>[n,y,x]),edges:l.edges.map(([e,i,k])=>[turn[e],i,k])})
const stars=(n)=>Array(3).fill(0).map((_,k)=>`<img class="st" alt="" src="img/star${k<n?'':'-empty'}.webp">`).join('')
const purse=(n,e)=>`<div class="plaque" style="${e}">${coin}<span class="num" style="font-size:20px">${n}</span></div>`
const level=(e)=>`<div class="plaque level" style="${e}">Úroveň<span class="gate num">46</span></div>`

const screens={
 game(){
  const keys=(k,big,gap)=>key('home','Domů',k)+key('undo','Krok zpět',k)+key('bulb','Nápověda za 20 mincí nebo za video',big,`${coin}20<u></u>${svg(I.film)}`)+key('restart','Od začátku',k)+key('pause','Pauza',k)
  if(P){const s=65,cy=442
   return level('left:14px;top:14px')+purse(45,'right:14px;top:14px')
   +`<div class="post" style="left:66px;top:176px;width:12px;height:46px"></div><div class="post" style="left:196px;top:176px;width:12px;height:46px"></div>
   <div class="sign" ${at(14,78,244,108)}><div class="in" style="height:100%;padding:0 12px 0 8px;gap:13px"><div class="flaps"><div class="flap num" style="width:76px;height:80px;font-size:66px">2</div></div><div><div class="lab" style="font-size:15px">Tahy</div><div class="stars" style="font-size:35px;margin:1px 0 2px -2px">${stars(3)}</div><div class="goal" style="font-size:16px">do 7 tahů</div></div></div></div>`
   +`<img class="drone" alt="" src="img/drone-a.webp" style="left:252px;top:76px;width:138px">`
   +board(flip(L),195,cy,s,118)
   +`<div class="keys" style="left:0;right:0;bottom:36px;gap:9px">${keys(58,74)}</div>`}
  const s=120,cy=412
  return level('left:28px;top:26px')+purse(45,'right:28px;top:26px')
  +`<div class="post h" style="left:236px;top:300px;width:112px;height:14px"></div><div class="post h" style="left:236px;top:430px;width:112px;height:14px"></div>
  <div class="sign" ${at(58,216,190,330)}><div class="in" style="height:100%;flex-direction:column;padding:13px 0 14px"><div class="lab" style="font-size:20px">Tahy</div><div class="flaps" style="margin:7px 0 10px"><div class="flap num" style="width:138px;height:152px;font-size:132px">2</div></div><div class="stars" style="font-size:52px">${stars(3)}</div><div class="goal" style="font-size:20px;margin-top:4px">do 7 tahů</div></div></div>`
  +board(L,720,cy,s,205)
  +`<img class="drone" alt="" src="img/drone-a.webp" style="left:1112px;top:72px;width:236px">`
  +`<div class="keys" style="left:0;right:0;bottom:27px;gap:18px">${keys(68,86)}</div>`
 },
 result(){
  const look=(sz)=>`<div class="look"><img alt="" src="../../assets/game/shop-parcel-3.webp" width="${sz}" height="${sz}"><div><p><span>Vzhled Led</span><span class="num">60 / 150</span></p><div class="meter"><i style="width:40%"></i></div></div></div>`
  const f=(label,v,size,e='')=>`<div class="field" style="${e}"><small>${label}</small><b style="font-size:${size}px">${v}</b></div>`
  if(P){const y=398,h=196
   return`<div class="halo" ${at(-20,62,430,330)}></div><h1 style="top:72px;font-size:34px">Úroveň 46 hotová</h1><p class="sub" style="top:114px;font-size:17px">Nejkratší možná cesta</p>`
   +`<img class="podium" alt="" src="img/podium.webp" style="left:-8px;top:224px;width:406px"><div class="foot" ${at(46,300,106,22)}></div><div class="foot" ${at(238,300,106,22)}></div><div class="foot" ${at(116,318,158,28)}></div>`
   +`<img class="big" alt="" src="img/star.webp" style="left:34px;top:196px;width:130px"><img class="big" alt="" src="img/star.webp" style="left:226px;top:196px;width:130px"><img class="big" alt="" src="img/star.webp" style="left:106px;top:164px;width:178px;z-index:2">`
   +`<img class="drone" alt="" src="img/drone-c.webp" style="left:276px;top:2px;width:104px">`
   +`<div class="ticket" ${at(14,y,362,h,`--notch:radial-gradient(circle 11px at 0 112px,#0000 98%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle 11px at 100% 112px,#0000 98%,#000) 100% 0/51% 100% no-repeat`)}><div class="paper"></div><div class="perf" style="left:18px;right:18px;top:111px;border-top-width:2px"></div>
    <div class="abs" style="left:22px;right:22px;top:26px;display:flex;justify-content:space-between">${f('Tahy','7',46)}${f('Mince',`${coin}<span>+15</span>`,46,'')}<div class="field" style="text-align:right"><small>Máš</small><b class="num" style="font-size:24px;margin-top:8px">60</b></div></div>
    <div class="abs" style="left:18px;right:22px;top:122px;font-size:15px">${look(62)}</div></div>`
   +`<button class="go abs" ${at(17,610,356,68,'font-size:23px')}>Další úroveň ${svg(I.play)}</button><button class="alt abs" ${at(17,692,356,54,'font-size:17px')}><span style="font-size:23px">${svg(I.film)}</span>Zdvojit mince +15</button>`
   +`<div class="keys" style="left:0;right:0;bottom:18px;gap:30px">${key('home','Domů',56)}${key('restart','Hrát znovu',56)}${key('grid','Úrovně',56)}</div>`}
  return`<div class="halo" ${at(330,60,780,560)}></div><h1 style="top:44px;font-size:58px">Úroveň 46 hotová</h1><p class="sub" style="top:114px;font-size:22px">Nejkratší možná cesta</p>`
  +`<img class="podium" alt="" src="img/podium.webp" style="left:345px;top:284px;width:750px"><div class="foot" ${at(430,420,190,36)}></div><div class="foot" ${at(820,420,190,36)}></div><div class="foot" ${at(578,438,284,48)}></div>`
  +`<img class="big" alt="" src="img/star.webp" style="left:412px;top:240px;width:228px"><img class="big" alt="" src="img/star.webp" style="left:800px;top:240px;width:228px"><img class="big" alt="" src="img/star.webp" style="left:560px;top:172px;width:320px;z-index:2">`
  +`<img class="drone" alt="" src="img/drone-c.webp" style="left:1010px;top:96px;width:196px">`
  +`<div class="ticket" ${at(350,592,740,150,`--notch:radial-gradient(circle 13px at 372px 0,#0000 98%,#000) 0 0/100% 51% no-repeat,radial-gradient(circle 13px at 372px 100%,#0000 98%,#000) 0 100%/100% 51% no-repeat`)}><div class="paper"></div><div class="perf" style="left:371px;top:22px;bottom:18px;border-left-width:2px"></div>
   <div class="abs" style="left:30px;top:34px;display:flex;gap:36px">${f('Tahy','7',60)}${f('Mince',`${coin}<span>+15</span>`,60)}<div class="field"><small>Máš</small><b class="num" style="font-size:30px;margin-top:17px">60</b></div></div>
   <div class="abs" style="left:398px;right:30px;top:36px;font-size:18px">${look(88)}</div></div>`
  +`<div class="abs" style="left:350px;top:772px;width:740px;display:flex;gap:18px;align-items:center"><div style="display:flex;gap:16px">${key('home','Domů',64)}${key('restart','Hrát znovu',64)}${key('grid','Úrovně',64)}</div><button class="alt" style="flex:1;height:68px;font-size:18px"><span style="font-size:25px">${svg(I.film)}</span>Zdvojit +15</button><button class="go" style="width:270px;height:72px;font-size:25px">Další úroveň ${svg(I.play)}</button></div>`
 },
 shop(){
  const G='../../assets/game/'
  const st=(x)=>x==='on'?`<span class="pr"><span class="on">${svg(I.check)}</span></span>`:x==='own'?`<span class="pr">${svg(I.check)}</span>`:`<span class="pr${x>260?' off':''} num">${coin}${x}</span>`
  const parcels=[['Sklo','own'],['Opál','on'],['Led',150],['Jantar',300],['Obsidián',500]],boards=[['Azur','on'],['Růženín','own'],['Grafit',200],['Zlatá hrana',400]]
  const tile=(src,n,x,sz,sel)=>`<button class="tile${sel?' sel':''}" aria-label="${n}"><img alt="" src="${src}" width="${sz}" height="${sz}">${P?'':`<em>${n}</em>`}${st(x)}</button>`
  const A=(sz)=>parcels.map(([n,x],i)=>tile(`${G}shop-parcel-${i+1}.webp`,n,x,sz,i===2)).join(''),B=(sz)=>boards.map(([n,x],i)=>tile(`img/shop-board-${i+1}.webp`,n,x,sz)).join('')
  const C=(w)=>`<button class="tile place"><span class="pic" style="width:${w}px;background-image:url(img/place-sky.webp)"></span><div class="t">Nebeský terminál</div><span class="on">${svg(I.check)}</span></button><button class="tile place"><span class="pic" style="width:${w}px;background-image:url(img/place-night.webp)"></span><div class="t">Noční sklad${P?'':''}<span class="pr off num">${coin}1000</span></div></button>`
  const mini={c:3,r:2,pic:'board-s',pieces:[['parcel-3-b',2,1],['parcel-3-a',1,2],['crate',2,2],['parcel-3-c',3,2]],edges:[['N',1,'a'],['N',2,'b'],['N',3,'c'],['E',1,'m'],['W',2,'m']]}
  const buy=(w,h)=>`<button class="go" style="width:${w}px;height:${h}px;font-size:22px">Koupit <span style="display:flex;gap:6px;align-items:center">${coin}<span class="num">150</span></span></button>`
  const deal=`<div><b>Led</b><p>Zbude ${coin}<span class="num">110</span></p></div>`
  if(P)return`<div class="keys" style="left:14px;top:12px">${key('back','Zpět',50)}</div><h2 style="left:80px;top:21px">Obchod</h2>`+purse(260,'right:14px;top:14px')
   +board(mini,195,205,62,66)
   +`<div class="abs" style="left:14px;right:14px;top:355px"><h3>Zásilky</h3><div class="rowx" style="grid-template-columns:repeat(5,1fr);grid-auto-rows:94px">${A(58)}</div><h3 style="margin-top:13px">Deska</h3><div class="rowx" style="grid-template-columns:repeat(4,1fr);grid-auto-rows:94px">${B(58)}</div><h3 style="margin-top:13px">Místo</h3><div class="rowx" style="grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:72px">${C(62)}</div></div>`
   +`<div class="deal" style="left:14px;right:14px;bottom:16px;height:82px;padding:0 12px 0 20px">${deal}${buy(206,60)}</div>`
  return`<div class="keys" style="left:28px;top:24px">${key('back','Zpět',54)}</div><h2 style="left:104px;top:32px;font-size:32px">Obchod</h2>`+purse(260,'right:28px;top:26px')
   +board(mini,378,424,118,180)
   +`<div class="abs" style="left:780px;right:28px;top:108px"><h3 style="font-size:19px">Zásilky</h3><div class="rowx" style="grid-template-columns:repeat(5,1fr);grid-auto-rows:170px;gap:12px">${A(98)}</div><h3 style="font-size:19px;margin-top:22px">Deska</h3><div class="rowx" style="grid-template-columns:repeat(4,1fr);grid-auto-rows:170px;gap:12px">${B(100)}</div><h3 style="font-size:19px;margin-top:22px">Místo</h3><div class="rowx" style="grid-template-columns:1fr 1fr;grid-auto-rows:104px;gap:12px">${C(132)}</div></div>`
   +`<div class="deal" style="left:780px;right:28px;bottom:28px;height:92px;padding:0 16px 0 28px">${deal}${buy(270,66)}</div>`
 }}
document.getElementById('app').innerHTML=screens[screen]()
