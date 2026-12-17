export const westFramePlate='./assets/tower-west-close-v1.webp';

// Source rectangles share the plate's 5:3 aspect. The traveller's eye
// follows the left upright up, or dips to the gap beneath the barrel.
const views=new Map([
  ['examine framework',[0,0,480]],
  ['examine barrel',[86,34,308]],
  ['look under barrel',[124,122,230,-24]],
  ['climb framework',[45,1,304,79]],
  ['listen to framework',[219,51,195]],
]);
export function drawWestFrame(c,resolve,command,age){
  const view=views.get(command);
  if(!view)return false;
  const plate=resolve(westFramePlate);
  if(!plate?.naturalWidth)return false;
  const [x,top,width,travel=0]=view;
  const t=age===null?1:Math.min(1,Math.max(0,age/.85));
  const y=top+travel*(1-t*t*(3-2*t));
  const sx=plate.naturalWidth/480,sy=plate.naturalHeight/288;
  c.save();c.imageSmoothingEnabled=true;
  c.drawImage(plate,x*sx,y*sy,width*sx,width*.6*sy,0,0,480,288);
  const edge=c.createRadialGradient(240,119,97,240,119,290);
  edge.addColorStop(0,'#1e132100');edge.addColorStop(1,'#1e13215e');
  c.fillStyle=edge;c.fillRect(0,0,480,288);c.restore();
  return true;
}
