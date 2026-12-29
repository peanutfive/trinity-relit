import {shackDoorOpen} from './shack-door.js';

const clamp=x=>Math.min(1,Math.max(x,0));
const ease=x=>clamp(x)**2*(3-2*clamp(x));

// Gameplay commits the closure once, before the shot. A reload always
// paints the closed plate. A second push can never swing the door again.
export function slamAt(before,after,now){
  if(before.room==='shack'&&after.room==='shack'&&shackDoorOpen(before)&&!shackDoorOpen(after))
    return {at:now};
}
export function slamFrame(motion,time){
  if(!motion)return null;
  const age=time-motion.at;
  if(age<0||age>=1.16)return null;
  const swing=clamp((age-.12)/.36);
  const hit=Math.max(0,age-.48);
  const ring=hit<.21?.036*Math.sin(hit*45)**2*(1-hit/.21):0;
  const closed=swing**2.25-ring;
  const recoil=ease(hit/.105)-ease((hit-.19)/.48);
  const lean=ease(age/.26)-ease((age-.32)/.16);
  return {age,closed,hit,pose:{face:'right',action:'inspect',moving:false,blend:0,
    offsetX:2*lean-4.8*recoil,offsetY:1.2*recoil,actionProgress:.45*lean+.9*recoil}};
}

// Door coordinates are projected around the right jamb. The iron hinge
// stays fixed while the latch traces an arc toward the back of the room.
export function doorPoint(closed,u,v){
  const a=closed*1.26;
  const depth=Math.sin(a)/Math.sin(1.26);
  const near=(Math.cos(a)-Math.cos(1.26))/(1-Math.cos(1.26));
  const width=14*near+41*depth;
  const rise=13*near+34*depth;
  const top=2*near+11*depth;
  return [456-width*u,92+98*v-u*(top*(1-v)+rise*v)];
}
function leaf(c,progress){
  if(progress<=.002)return;
  const map=(u,v)=>doorPoint(progress,u,v);
  const face=(ink,...p)=>{
    c.beginPath();c.moveTo(...p[0]);
    for(const point of p.slice(1))c.lineTo(...point);
    c.closePath();c.fillStyle=ink;c.fill();
  };
  const plank=(ink,x,y,w,h)=>face(ink,map(x,y),map(x+w,y),map(x+w,y+h),map(x,y+h));
  const [x,y]=map(1,0),[a,b]=map(1,1);
  const edge=2.1*(1-progress);
  c.save();
  face('#20151199',[456,190],[448,193],[a-8,b+2],[a,b]);
  face('#513629',[x-edge,y+.6],[x,y],[a,b],[a-edge,b-.4]);
  const wood=c.createLinearGradient(x,y,452,180);
  wood.addColorStop(0,'#d0bba0');wood.addColorStop(.4,'#bdab91');wood.addColorStop(.81,'#937f68');wood.addColorStop(1,'#725f50');
  plank(wood,0,0,1,1);
  for(const u of [.09,.535])for(const v of [.065,.545]){
    plank('#766050',u,v,.37,.394);
    plank('#d6c5ae',u+.012,v+.012,.334,.379);
    plank('#725c49',u+.042,v+.024,.299,.353);
    plank(wood,u+.044,v+.042,.282,.328);
  }
  for(let i=0;i<69;i++){
    plank(i%2?'#29180f17':'#f4e4c31a',(i*.381)%1,(i*.129)%.6,.007+(i%3)*.003,.1+(i*.241)%.3);
  }
  plank('#3b271c88',0,0,1,.024);
  plank('#5a4835',0,.985,1,.015);
  plank('#28191088',.976,0,.024,1);
  const [kx,ky]=map(.94,.512);
  const brass=c.createRadialGradient(kx-.8,ky-.8,.3,kx,ky,2.26);
  brass.addColorStop(0,'#f9e2a5');brass.addColorStop(.5,'#977242');brass.addColorStop(1,'#3a2418');
  c.fillStyle='#503520';c.fillRect(kx-.8,ky-3,2,7);
  c.fillStyle=brass;c.beginPath();c.arc(kx,ky,2.15,0,2*Math.PI);c.fill();
  c.restore();
}
export function drawSlam(c,frame,shut){
  if(frame.closed<.998)leaf(c,frame.closed);
  else if(shut?.naturalWidth)c.drawImage(shut,0,0,480,288);
  else leaf(c,1);
  if(!frame.hit)return;
  // Dust starts at the sill only after impact.
  c.save();
  const t=frame.hit;
  c.globalAlpha*=.65*(1-ease(t/.68));
  c.fillStyle='#d0b086';
  for(let i=0;i<18;i++){
    const start=(i*17)%34+i*.17;
    const speed=10+(i*13)%17;
    const y=157+.81*start+3;
    c.beginPath();c.arc(417+start-speed*t,y-speed*t+29*t*t,.29+i%4*.065,0,Math.PI*2);c.fill();
  }
  c.restore();
}

export function doorDetail(command,rows,open){
  if(!['examine door','look through door','listen to door','look under door'].includes(command))return;
  const height=Math.min(150,rows[1]-rows[0]-14);
  if(height<55)return;
  const sill=command==='look under door';
  const focus=command!=='examine door';
  const scale=height/(sill?48:focus?78:128);
  return {x:229,y:(rows[0]+rows[1])/2,cx:open?433:432,cy:sill?166:focus?134:135,
    height,width:height*(focus?1.11:.72),scale,command,open};
}
export function doorHit(view,point){
  if(view?.command!=='examine door'||Math.abs(point.x-view.x)>view.width/2||
    Math.abs(point.y-view.y)>view.height/2)return;
  const x=view.cx+(point.x-view.x)/view.scale,y=view.cy+(point.y-view.y)/view.scale;
  if(x<412||x>458||y<80+.3*(x-412)||y>162+.82*(x-412))return;
  if(view.open)return x<442?'sill':'listen';
  return y>143+.76*(x-412)?'sill':'listen';
}
export function drawDoorDetail(c,v,plate,shut){
  if(!v||!plate?.naturalWidth)return;
  const {x,y,cx,cy,scale,width:w,height:h}=v;
  c.save();c.translate(x,y);
  c.shadowColor='#0c0907c4';c.shadowBlur=13;c.shadowOffsetY=5;
  c.fillStyle='#211f19';c.fillRect(-w/2-2,-h/2-2,w+4,h+4);
  c.shadowColor='transparent';c.strokeStyle='#c8af79';c.lineWidth=.7;
  c.strokeRect(-w/2-1,-h/2-1,w+2,h+2);
  c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();
  c.save();c.scale(scale,scale);c.translate(-cx,-cy);
  c.drawImage(plate,0,0,480,288);
  if(!v.open&&shut?.naturalWidth)c.drawImage(shut,0,0,480,288);
  c.restore();
  const shade=c.createRadialGradient(0,0,h*.18,0,0,h*.66);
  shade.addColorStop(0,'#20181200');shade.addColorStop(1,'#110d0a91');
  c.fillStyle=shade;c.fillRect(-w/2,-h/2,w,h);
  c.restore();
}
