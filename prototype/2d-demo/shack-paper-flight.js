import {shackDoorOpen} from './shack-door.js';

const ids={paperback:'throw book through door',slip:'throw bookmark through door'};
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(a,b,t)=>a+(b-a)*t;

export function doorOffer(s,id){
  if(s.room!=='shack'||!Object.hasOwn(ids,id)||!s.carrying(id))return;
  const book=id==='paperback',open=shackDoorOpen(s);
  const name=book?'平装书':'书签';
  return {id,command:ids[id],hint:'举起'+name,action:'掷出'+name,
    focus:name+'　·　'+(open?'敞开的白门':'紧闭的白门')};
}

// Only the closed door produces a floor item. Keep its saved coordinates,
// its shadow and the clickable drawing on the same side of the threshold.
export function sillDrop(before,after,input){
  if(before.room!=='shack'||after.room!=='shack'||shackDoorOpen(after))return;
  const id=Object.keys(ids).find(k=>ids[k]===input&&after.inRoom(k)&&before.itemLoc[k]!==after.room);
  if(!id)return;
  const player=before.visual.player;
  const busy=before.visual.hotspots.filter(o=>o.itemId&&before.itemLoc[o.itemId]==='shack');
  const safe=([x,y])=>Math.hypot(player.x-x,player.y-y-6)>18&&
    busy.every(o=>{
      const [a,b]=o.drawAt||[o.x,o.y];
      return Math.hypot(a-x,b-y)>19;
    });
  const x0=Math.round(player.x),y0=Math.round(player.y);
  const targets=[[x0+12,y0+11],[x0-12,y0+11],[x0,y0+16],[411,204],[389,208],[423,220],
    [407,229],[384,230],[365,211],[363,234]].filter(([x,y])=>x<412||y>=196);
  const [x,y]=targets.find(safe)||targets[0];
  after.setCnt(id==='paperback'?'desert_book_x':'bookmark_x_shack',x);
  after.setCnt(id==='paperback'?'desert_book_y':'bookmark_y_shack',y);
  return {x,y,id};
}

export function castPaper(before,after,input,sill,now){
  if(before.room!=='shack'||after.room!=='shack')return;
  const id=Object.keys(ids).find(k=>ids[k]===input);
  if(!id||before.itemLoc[id]===after.itemLoc[id]||(!sill&&after.itemLoc[id]!=='beyond_shack_door'))return;
  return {id,at:now,player:before.visual.player,sill};
}
export function paperFrame(aim,cast,player,now){
  if(!aim&&!cast)return;
  const {id}=aim||cast;
  const card=id==='slip';
  const p=aim?player:cast.player;
  const t=aim?0:now-cast.at;
  const hold=.2,air=.34,fall=card?.69:.43;
  const impact=hold+air;
  const end=impact+(cast?.sill?fall:.17);
  if(t<0||t>=end)return;
  const release=smooth(t/hold);
  const recoil=smooth((t-hold)/.32);
  const pose=t<.52?{face:'right',action:'inspect',actionProgress:(.38+.31*release)*(1-recoil),
    offsetX:2.1*release*(1-recoil),moving:false,blend:0}:null;
  const hand=[p.x+11,p.y-34];
  const startX=hand[0]+4,startY=hand[1]-5;
  const hitX=cast?.sill?426:431,hitY=130;
  const roll=card?.43:.58;
  if(t<hold)return {id,pose,x:mix(hand[0],startX,release),y:mix(hand[1],startY,release),angle:-.28-.27*release};
  if(t<impact){
    const u=(t-hold)/air;
    return {id,pose,x:mix(startX,hitX,u),y:mix(startY,hitY,u)-30*u*(1-u),
      angle:mix(-.55,roll,u),shadow:mix(p.y,170,u)};
  }
  if(!cast.sill){
    const u=(t-impact)/.17;
    return {id,x:hitX+15*u,y:hitY+u*2,angle:roll+.44*u,through:true,opacity:1-u*u};
  }
  const v=clamp((t-impact)/fall);
  const bounce=card?0:Math.sin(clamp((v-.79)/.21)*Math.PI)*3;
  const drift=card?Math.sin(3.3*Math.PI*v)*6*(1-v):0;
  const height=card?v**1.42:clamp(v/.79)**2;
  const x=mix(hitX,cast.sill.x,1-(1-v)**1.6)+drift;
  const dy=card?2.5:4.5;
  return {id,x,y:mix(hitY,cast.sill.y-dy,height)-bounce,
    angle:roll*(1-v)+(card?Math.sin(5*Math.PI*v)*.47:Math.sin(Math.PI*v)*.79),
    shadow:mix(170,cast.sill.y,v)};
}

export function drawCast(c,frame,s,image){
  if(!frame)return;
  const card=frame.id==='slip',open=!card&&s.hasFlag('paperback_open');
  const path=card?'verse-card':open?'paperback-open':'paperback';
  const asset=image('./assets/desert-shack-'+path+'-v1.png');
  if(!asset?.naturalWidth)return;
  const w=card?8:open?16:11,h=card?5:9;
  c.save();
  if(frame.shadow){
    c.fillStyle='#1d100e49';c.beginPath();c.ellipse(frame.x,frame.shadow-1,w*.5,1.5,0,0,Math.PI*2);c.fill();
  }
  if(frame.through){
    c.beginPath();c.rect(417,98,25,55);c.clip();
    c.globalAlpha*=frame.opacity;
  }
  c.translate(frame.x,frame.y);c.rotate(frame.angle);
  c.drawImage(asset,-w/2,-h/2,w,h);
  c.restore();
}
