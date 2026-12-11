// Words and buttons over the rendered pictures: index.html?s=game|result|shop, phone or desktop by the window width.
const I={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',bulb:'<path d="M15 14c.2-1 .7-1.7 1.5-2.5A6 6 0 1 0 6 8c0 1.300.500 2.600 1.500 3.500.8.8 1.300 1.500 1.500 2.500"/><path d="M9 18h6M10 22h4"/>',again:'<path d="M3 12a9 9 0 1 0 9-9 9.700 9.700 0 0 0-6.700 2.700L3 8"/><path d="M3 3v5h5"/>',pause:'<path d="M8.500 5v14M15.500 5v14" stroke-width="3.600"/>',film:'<path d="M20.200 6 3 11l-.900-2.400c-.300-1.100.300-2.200 1.300-2.500l13.500-4c1.100-.300 2.200.300 2.500 1.300z"/><path d="m6.200 5.300 3.100 3.900M12.400 3.400l3.100 4M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',back:'<path d="m12 19-7-7 7-7M19 12H5"/>',play:'<path d="M6 4v16l14-8z" fill="currentColor"/>',check:'<path d="m5 12.500 4.500 4.500L19 7.500" stroke-width="3.400"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1.500"/><rect x="14" y="3" width="7" height="7" rx="1.500"/><rect x="3" y="14" width="7" height="7" rx="1.500"/><rect x="14" y="14" width="7" height="7" rx="1.500"/>'}
const svg=(n,s=28)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`
const out=[],text=(x,y,size,cls,html)=>out.push(`<div class="t ${cls}" style="left:${x}px;top:${y}px;font-size:${size}px">${html}</div>`)
const button=(x,y,w,h,label,html='',style='')=>out.push(`<button aria-label="${label}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${style}">${html}</button>`)
const coin='<i class="coin"></i>',phone=innerWidth<700,kind=phone?'phone':'desktop'
const tools=(list,icon)=>list.forEach(([x,y,r,label,name])=>button(x,y,r*2,r*2,label,svg(name,icon*r/31)))
const screens={
 'game-desktop'(){
  text(152,113,29,'f p','Úroveň 33');text(1341,113,30,'f p','30')
  text(152,228,24,'f c','TAHY');text(152,322,132,'f p','2');text(152,464,21,'p','do 7 tahů')
  tools([[496,836,33,'Domů','home'],[602,836,33,'Krok zpět','undo'],[720,822,39,'Nápověda za 20 mincí nebo video','bulb'],[838,836,33,'Od začátku','again'],[944,836,33,'Pauza','pause']],32)
  text(720,877,21,'f row',`${coin}20<i class="or">|</i>${svg('film',20)}`)
 },
}
Object.assign(screens,{
 'game-phone'(){
  text(103,70,23,'f p','Úroveň 33');text(334,70,25,'f p','30');button(318,69,120,46,'Obchod, 30 mincí')
  text(94,154,28,'f p','Tahy');text(163,152,66,'f p','2')
  text(275,174,19,'p','do 7 tahů')
  tools([[49,739,27,'Domů','home'],[122,739,27,'Krok zpět','undo'],[195,737,31,'Nápověda za 20 mincí nebo video','bulb'],[268,739,27,'Od začátku','again'],[341,739,27,'Pauza','pause']],30)
  text(195,779,17,'f row',`${coin}20<i class="or">|</i>${svg('film',17)}`)
 },
 'result-desktop'(){
  text(720,300,50,'f p','Úroveň 33 hotová');text(720,344,21,'s','Nejkratší možná cesta')
  text(600,420,24,'p',`Tahy <b class="f big">7</b>`);text(834,420,24,'p row',`${coin}<b class="f big">+15</b><span class="s small">máš 45</span>`);line(720,420,1.5,52);line(720,478,440,2)
  button(720,550,420,84,'Další úroveň',`<span class="f w row" style="font-size:34px">Další úroveň ${svg('play',26)}</span>`)
  button(720,650,420,72,'Zdvojit mince za video',`<span class="row" style="font-size:22px">${svg('film',26)}Zdvojit mince +15</span>`)
  stampText(908,372,'DORUČENO')
  text(152,157,22,'f p','Vzhled Opál');text(152,346,20,'p','<b class="f">45</b> z 50 mincí')
  text(1288,157,22,'f p','Truhla');text(1288,312,20,'p','za 7 úrovní');text(1288,342,20,'p row',`Série výher <b class="f" style="font-size:22px">6</b>`)
  tools([[614,838,33,'Domů','home'],[720,838,33,'Hrát znovu','again'],[826,838,33,'Úrovně','grid']],31)
 },
 'result-phone'(){
  text(195,212,31,'f p','Úroveň 33 hotová');text(195,243,17,'s','Nejkratší možná cesta')
  text(118,292,20,'p',`Tahy <b class="f big">7</b>`);text(266,292,20,'p row',`${coin}<b class="f big">+15</b><span class="s small">máš 45</span>`);line(195,292,1.5,36)
  button(195,370,300,68,'Další úroveň',`<span class="f w row" style="font-size:27px">Další úroveň ${svg('play',21)}</span>`)
  button(195,450,300,60,'Zdvojit mince za video',`<span class="row" style="font-size:19px">${svg('film',23)}Zdvojit mince +15</span>`)
  line(195,500,300,2)
  text(141,534,17,'p l','Vzhled Opál');text(318,534,16,'p','<b class="f">45</b> / 50')
  text(128,632,17,'p l','Truhla<br><span class="s small">za 7 úrovní</span>');text(246,632,17,'p l','Série 6<br><span class="s small">výher v řadě</span>')
  tools([[107,773,29,'Domů','home'],[195,773,29,'Hrát znovu','again'],[283,773,29,'Úrovně','grid']],30)
 },
 'shop-desktop'(){shop({xs:[176,337,498,659,820],y1:486,xb:[204,400,596,792],y2:775,size:20})
  text(222,113,32,'f p','Obchod');text(1341,113,30,'f p','160');tools([[112,113,30,'Zpět','back']],30)
  text(142,252,18,'f c','Zásilky');text(132,560,18,'f c','Deska')
  text(1040,638,30,'f p l','Led');text(1352,638,20,'p row r',`Zbude ${coin}<b class="f">10</b>`)
  button(1196,732,324,78,'Koupit za 150 mincí',`<span class="f w row" style="font-size:30px">Koupit ${coin}150</span>`)
 },
 'shop-phone'(){shop({xs:[58,127,195,263,332],y1:535,xb:[70,153,237,320],y2:687,size:15})
  text(140,70,25,'f p','Obchod');text(337,70,22,'f p','160');tools([[43,70,23,'Zpět','back']],31)
  text(26,766,22,'f p l','Led');text(26,794,15,'p row l',`Zbude ${coin}<b class="f">10</b>`)
  button(276,779,178,66,'Koupit za 150 mincí',`<span class="f w row" style="font-size:22px">Koupit ${coin}150</span>`)
 },
})
function line(x,y,w,h){out.push(`<i class="line" style="left:${x-w/2}px;top:${y-h/2}px;width:${w}px;height:${h}px"></i>`)}
function stampText(x,y,word){out.push(`<div class="t f ink" style="left:${x}px;top:${y}px">${word}</div>`)}
function shop({xs,y1,xb,y2,size}){
 const off=phone?5:10,state=(c)=>c<2?`${phone&&c?`<span class="worn">${svg('check',13)}</span>`:svg('check',size)}${phone?'':`<span class="nm">${c?'Nasazeno':'Máš'}</span>`}`:`${coin}${c}`
 const item=([n,c],x,y,h,o=off)=>{text(x+o,y,size,'tag',`<b>${n}</b><span class="f row">${state(c)}</span>`);button(x,y-h/2+26,phone?66:150,h,`${n}, ${c<1?'máš':c<2?'nasazeno':c+' mincí'}`,'','border-radius:16px')}
 ;[['Sklo',0],['Opál',1],['Led',150],['Jantar',300],['Obsidián',500]].forEach((g,i)=>item(g,xs[i],y1,phone?100:180))
 ;[['Čiré sklo',1],['Růženín',0],['Kouřové sklo',200],['Zlatá hrana',400]].forEach((g,i)=>item(g,xb[i],y2,phone?116:214,phone?4:10))
}
const name=`${new URLSearchParams(location.search).get('s')||'game'}-${kind}`
document.body.innerHTML=`<img id="bg" src="img/${name}.webp" alt="">`
screens[name]();document.body.insertAdjacentHTML('beforeend',out.join(''))
