// The only place that knows where pictures are. Another look is another map of the same shape.
const look={
 board:(w,h)=>['5x4','4x5'].includes(`${w}x${h}`)?`assets/board-${w}x${h}.webp`:undefined,
 boardFrame:'assets/board-4x5.webp',
 parcel:(k)=>`assets/parcel-${k.toLowerCase()}.webp`,
 crate:'assets/crate.webp',wall:'assets/wall.webp',switch:'assets/switch.webp',gateClosed:'assets/gate-closed.webp',gateOpen:'assets/gate-open.webp',
 dock:(k,side)=>`assets/dock-${k}-${side}.webp`.toLowerCase(),
 holder:(side)=>`assets/holder-${side.toLowerCase()}.webp`,
 star:'assets/star.webp',chest:'assets/chest.webp',
 skin:(id)=>'assets/skin-opal.webp',
}
