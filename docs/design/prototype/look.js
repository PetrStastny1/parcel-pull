// The only place that knows where pictures are. Another look is another map of the same shape.
// final=true takes the finished pictures from ../assets/game, false the first drafts from assets/.
const final=new URLSearchParams(location.search).get('draft')===null&&FINAL,dir=final?'../assets/game/':'assets/'
const worn=(slot)=>(pick||store.equipped)[slot].split('-')[1]
const look={
 board:(w,h)=>!final&&['5x4','4x5'].includes(`${w}x${h}`)?`assets/board-${w}x${h}.webp`:undefined,
 boardFrame:()=>final?`${dir}board-${worn('board')}.webp`:'assets/board-4x5.webp',
 parcel:(k)=>final?`${dir}parcel-${worn('parcel')}-${k.toLowerCase()}.webp`:`assets/parcel-${k.toLowerCase()}.webp`,
 crate:dir+'crate.webp',wall:dir+'wall.webp',switch:dir+'switch.webp',gateClosed:dir+'gate-closed.webp',gateOpen:dir+'gate-open.webp',
 dock:(k,side)=>`${dir}dock-${k}-${side}.webp`.toLowerCase(),
 holder:(side,down)=>`${dir}holder-${side.toLowerCase()}${down?'-down':''}.webp`,
 star:dir+'star.webp',starEmpty:final?dir+'star-empty.webp':undefined,chest:(open)=>final&&open?dir+'chest-open.webp':dir+'chest.webp',
 background:(world)=>`${dir}bg-${world+1}${innerHeight>innerWidth*1.05?'-tall':''}.webp`,
 skin:(id)=>final?`${dir}shop-${id}.webp`:'assets/skin-opal.webp',
}
