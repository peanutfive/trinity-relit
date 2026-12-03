// All coordinates are foot-level coordinates in the 480×288 chasm painting.
export const CHASM_OAK_ART=Object.freeze({
  standing:'./assets/chasm-oak-standing-v1.webp',
  bridge:'./assets/chasm-oak-bridge-v1.webp',
  fallen:'./assets/chasm-oak-fallen-v1.webp',
});

function contactShadow(c,x,y,radiusX,radiusY,angle,strength){
  c.save();
  c.translate(x,y);c.rotate(angle);c.scale(radiusX,radiusY);
  const shadow=c.createRadialGradient(0,0,.12,0,0,1);
  shadow.addColorStop(0,`rgba(41,32,18,${strength})`);
  shadow.addColorStop(1,'rgba(41,32,18,0)');
  c.fillStyle=shadow;c.fillRect(-1,-1,2,2);
  c.restore();
}

// The standing oak is sorted at its roots. Put the bridge below the feet of a
// traveller crossing it. The distant crown rests on the mesa's southern lip.
export function drawChasmOak(c,pose,propImage,elapsed=0,reducedMotion=false){
  const source=CHASM_OAK_ART[pose==='swaying'?'standing':pose];
  if(!source)return false;
  const image=propImage(source);
  if(!image)return false;
  c.save();
  c.translate(219,128);
  contactShadow(c,3,.8,15,3.7,.08,.46);
  if(pose==='bridge'){
    contactShadow(c,34,-85,13,2.3,-.15,.32);
    c.rotate(.40);
    c.drawImage(image,-24,-97,48,99);
  }else if(pose==='fallen'){
    contactShadow(c,42,18,45,6,.43,.38);
    contactShadow(c,93,34,23,8,.22,.45);
    c.rotate(.52);
    c.drawImage(image,-4,-28,115,36);
  }else{
    const t=Math.min(1,Math.max(0,elapsed/.9));
    const sway=pose==='swaying'&&!reducedMotion?
      Math.sin(t*Math.PI*4)*Math.sin(t*Math.PI)*.052:0;
    c.rotate(-.12+sway);
    c.drawImage(image,-45.5,-113,91,115);
  }
  c.restore();
  return true;
}
