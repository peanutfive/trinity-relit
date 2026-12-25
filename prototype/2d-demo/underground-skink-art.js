import {skinkView} from './underground-skink.js';

export const skinkArt='./assets/underground-skink-v1.webp';
const routes={
  // Floor-level edges under the cables lead into the painted left-hand bend.
  west:[[146,153],[127,151],[95,148],[74,144],[51,132],[32,119],[24,102],[26,87]],
  // The dark notch begins at the lip of the foreground wall in the west room.
  crevice:[[272,168],[260,171],[249,174],[240,177],[236,179],[233,184],[234,190]]
};
const plates={west:'./assets/ug-middle-v1.png',crevice:'./assets/ug-entry-v2.webp'};
const duration={west:2.6,crevice:1.9};
const ease=t=>{const p=Math.max(0,Math.min(1,t));return p*p*(3-2*p);};

export function skinkMotion(before,after){
  const prev=skinkView(before),next=skinkView(after);
  if(next.dark || prev.stage===next.stage)return null;
  if(after.room==='underground_2' && ['unseen','middle'].includes(prev.stage) && next.stage==='west')return 'west';
  if(after.room==='underground_1' && prev.stage==='west' && next.inCrevice)return 'crevice';
  return null;
}
export function flightPage(kind,text,last){
  if(last)return true;
  const cue=kind==='west'?/scrambles away|慌忙向西/:/nimble leap|灵巧地一跃/;
  return cue.test(text);
}
export function skinkPose(kind,age,still=false){
  if(!routes[kind] || !(age>=0 && age<duration[kind]))return null;
  const t=still && age>0 ? (kind==='west' ? .55 : 1.24) : age;
  const path=routes[kind],progress=ease((t-.58)/(duration[kind]-.7))*(path.length-1);
  const index=Math.min(path.length-2,Math.floor(progress)),along=progress-index;
  const [x1,y1]=path[index],[x2,y2]=path[index+1];
  const leap=kind==='crevice'&&index===4?2.2*Math.sin(Math.PI*along):0;
  return {x:x1+(x2-x1)*along,y:y1+(y2-y1)*along-leap,
    tilt:Math.atan2(y1-y2,Math.max(1,Math.abs(x1-x2)))*.68,
    right:x2-x1>3,width:(kind==='west'?5-.9*progress/(path.length-1):5.2),
    visible:1-ease(progress-(path.length-2)),
    stride:t>.58 && !still?Math.sin(progress*16):0};
}
export function drawLizard(c,image,pose,width){
  c.save();c.translate(pose.x,pose.y);c.scale(pose.right?-1:1,1);c.rotate(pose.tilt);
  c.globalAlpha*=pose.visible;
  const h=width*image.naturalHeight/image.naturalWidth;
  // The forward body keeps its bearing. The tail follows the quick strides
  // with a very small lateral flex, anchored continuously at the hips.
  for(let i=0;i<8;i++){
    const sx=i*image.naturalWidth/8,sw=image.naturalWidth/8;
    const bend=Math.max(0,i-3)/4;
    c.drawImage(image,sx,0,sw,image.naturalHeight,
      (i/8-.47)*width,-h*.48+pose.stride*bend*bend*h*.11,width/8+.01,h);
  }
  c.restore();
}
export function drawTunnelSkink(c,kind,age,propImage,still=false){
  const pose=skinkPose(kind,age,still),image=propImage(skinkArt);
  if(!pose || !image)return;
  drawLizard(c,image,pose,pose.width);
}
export function drawSkinkDetail(c,kind,age,propImage,light,still=false){
  const pose=skinkPose(kind,age,still);
  if(!pose || pose.visible<.03)return;
  const image=propImage(skinkArt),bg=propImage(plates[kind]);
  if(!image || !bg)return;
  // Fix the lens on a patch of real rock. The small animal can run clear
  // out of this frame; there is no high-speed camera chasing its tail.
  const patch=kind==='west'?{x:145,y:153}:pose.x>251?{x:270,y:168}:{x:237,y:180};
  const zoom=9.4,w=118,h=51;
  if(Math.abs(pose.x-patch.x)>(w/zoom+pose.width)/2 || Math.abs(pose.y-patch.y)>h/(2*zoom)+1)return;
  c.save();c.translate(181,17);c.fillStyle='#20231d';c.fillRect(-2,-2,w+4,h+4);
  c.strokeStyle='#beaa7b';c.lineWidth=.7;c.strokeRect(-1,-1,w+2,h+2);
  c.beginPath();c.rect(0,0,w,h);c.clip();
  c.translate(w/2,h/2);c.scale(zoom,zoom);c.translate(-patch.x,-patch.y);
  c.drawImage(bg,0,0,480,288);
  c.fillStyle=light==='lantern'?'rgba(31,22,11,.14)':'rgba(12,27,19,.36)';
  c.fillRect(patch.x-20,patch.y-10,40,20);
  drawLizard(c,image,pose,pose.width);
  c.restore();
}
