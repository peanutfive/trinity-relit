// Use local soil as a terrain texture. Draw before mirroring so that
// the verge and its foot-level collision change sides together.
const layers=new WeakMap();
const paths={
  forest_clearing:[[240,150],[174,165],[122,173],[58,168],[-12,157]],
  south_bog:[[235,159],[181,198],[121,242],[44,296]],
  summit:[[272,115],[322,103],[369,98],[407,110]]
};
function verge(c,path,width){
  c.save();
  // Vary the edge of the track to fit the broken ground, with a soft
  // transition from path to grass outside the walkable area.
  c.lineJoin=c.lineCap='round';
  c.beginPath();for(const [x,y] of path)c.lineTo(x,y);
  for(let i=8;i>=0;i--){
    c.strokeStyle='rgba(255,255,255,'+(i===0?1:.95/(i+.45))+')';
    c.lineWidth=width-8+i*3.5;c.stroke();
  }
  c.restore();
}
function soil(c,atlas,scene){
  const sw=atlas.naturalWidth,sh=atlas.naturalHeight;
  if(scene==='summit'){
    c.save();
    c.transform(.22,-.92,1.05,.025,82,321);
    c.drawImage(atlas,0,sh/4,sw,sh/4,0,0,480,288);
    c.restore();
    c.save();c.beginPath();c.rect(387,152,93,98);c.clip();
    c.transform(.45,-1,1.06,.42,105,333);
    c.drawImage(atlas,0,sh/4,sw,sh/4,0,0,480,288);
    c.restore();
  }else{
    if(scene==='forest_clearing')c.transform(-1,.064,0,1,480,-15);
    else c.transform(-1,0,-.08,1,492,0);
    c.drawImage(atlas,0,0,480,288);
  }
}

export function drawSummitTrails(ctx,atlas,scene){
  if(!Object.hasOwn(paths,scene))return;
  if(!layers.has(atlas)){
    const layer=document.createElement('canvas'),c=layer.getContext('2d');
    layer.width=1440;layer.height=864;
    c.scale(3,3);
    verge(c,paths[scene],scene==='summit'?23:37);
    if(scene==='summit')verge(c,[[436,171],[455,189],[488,204]],26);
    c.save();c.globalCompositeOperation='source-atop';
    soil(c,atlas,scene);c.restore();
    const light=c.createLinearGradient(0,0,480,0);
    light.addColorStop(0,'#0a191b70');light.addColorStop(.43,'#26331a08');
    light.addColorStop(.68,'#ffd38410');light.addColorStop(1,'#15201f55');
    c.globalCompositeOperation='source-atop';c.fillStyle=light;c.fillRect(0,0,480,288);
    layers.set(atlas,layer);
  }
  ctx.drawImage(layers.get(atlas),0,0,480,288);
}
