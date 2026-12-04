// Sample original generated PNG; keep movable objects out of painted backgrounds.
import {renderJapanSprite} from './japan-art.js';
import {propImage} from './art.js';
import {UG_POINTS} from './underground-points.js';
import {SKINK_CREVICE} from './skink-capture.js';
import {litFissure} from './skink-capture-art.js';
const sheet=new Image();sheet.src=new URL('./assets/ug-props-v1.png',import.meta.url).href;
export const UG_PROP_REGIONS={lantern:[54,7,350,755],lit:[545,7,350,755],walkie_talkie:[1000,0,360,764],soap_bubble:[1396,175,574,565]};
const flag=(s,id)=>s.hasFlag?.(id)??(s.flags instanceof Set?s.flags.has(id):(s.flags||[]).includes(id));
const at=(s,id)=>s.itemAt?.(id)??s.itemLoc?.[id];
const held=(s,id)=>['inventory','worn','pocket'].includes(at(s,id));
function stamp(c,key,x,y,h,w){if(!sheet.complete||!sheet.naturalWidth)return false;const r=UG_PROP_REGIONS[key];c.drawImage(sheet,...r,x-w/2,y-h,w,h);return true;}
export function undergroundLighting(s){
  const near=id=>held(s,id)||Boolean(s.room && at(s,id)===s.room);
  const inFissure=s.room==='underground_1' && at(s,'splinter')===SKINK_CREVICE;
  return {lantern:flag(s,'lantern_on')&&near('lantern'),splinter:near('splinter')||inFissure};
}
export function tunnelEmitters(s,player,objects){
  const lit=undergroundLighting(s);
  return ['lantern','splinter'].filter(id=>lit[id]).map(id=>{
    if(id==='splinter' && at(s,id)===SKINK_CREVICE)return {id,...litFissure};
    const floor=at(s,id)===s.room?objects.find(o=>o.itemId===id):null;
    const p=floor?.visualOptions?.drawAt||floor||player;
    const y=p.y-(floor?(id==='lantern'?9:3):11);
    return {id,x:p.x+(floor?0:4),y};
  });
}
export function renderUndergroundSprite(c,o,s,time=0){
  const p=o.visualOptions?.drawAt||o;
  if(o.kind==='ossuary_key'||o.kind==='key_barrow'||o.itemId==='key_barrow'){
    const key=propImage('./assets/ossuary-key-v1.webp');
    if(key){
      const width=o.visualOptions?.inFingers?12:13;
      const height=width*key.naturalHeight/key.naturalWidth;
      c.drawImage(key,p.x-width/2,p.y-height,width,height);
    }
    return true;
  }
  if(o.kind==='passage'&&o.visualOptions?.prop==='japan_door')return renderJapanSprite(c,{...o,kind:'japan_door'},s,time);
  if(o.kind==='lantern'){
    const frame=flag(s,'lantern_on')?'lit':'lantern';
    if(o.itemId!=='lantern'||!s.room?.startsWith('underground_'))return stamp(c,frame,p.x,p.y,19,9);
    if(!sheet.complete||!sheet.naturalWidth)return false;
    c.save();
    c.translate(p.x,p.y);
    c.save();
    c.scale(1,.27);
    const contact=c.createRadialGradient(0,0,0,0,0,6);
    contact.addColorStop(0,'rgba(27,23,15,.58)');
    contact.addColorStop(1,'rgba(27,23,15,0)');
    c.fillStyle=contact;
    c.fillRect(-6,-6,12,12);
    c.restore();
    c.rotate(-.09);
    stamp(c,frame,0,0,19,9);
    c.restore();
    return true;
  }
  if(o.kind==='walkie_talkie')return stamp(c,'walkie_talkie',p.x,p.y,17,8);
  if(o.kind==='soap_bubble')return stamp(c,'soap_bubble',p.x,p.y-3-Math.sin(time*.9)*1.2,19,19);
  return false;
}
export function drawUndergroundAtmosphere(c,room,s,player,time=0,objects=[]){
  if(room==='ossuary'&&objects.some(o=>o.kind==='ug_bones'&&o.visualOptions?.handExposed)){
    const hand=propImage('./assets/ossuary-hand-v1.webp');
    if(hand){
      const {x,y}=UG_POINTS.skeletonKey;
      const width=21,height=width*hand.naturalHeight/hand.naturalWidth;
      c.drawImage(hand,x-width*.54,y-height+2,width,height);
    }
  }
  if(!room.startsWith('underground_'))return;
  const light=undergroundLighting(s);c.save();
  const sources=tunnelEmitters(s,player,objects);
  const primary=sources[0]||player;
  const shade=c.createRadialGradient(primary.x,primary.y,17,primary.x,primary.y,235);
  shade.addColorStop(0,'rgba(2,8,10,0)');
  shade.addColorStop(1,`rgba(2,8,10,${s.dead ? .78 : light.lantern ? .29 : .52})`);
  c.fillStyle=shade;c.fillRect(0,0,480,288);
  c.globalCompositeOperation='screen';
  for(const {id,x,y} of sources){
    const lamp=id==='lantern';
    const glow=c.createRadialGradient(x,y,0,x,y,lamp?80:43);
    glow.addColorStop(0,lamp?'rgba(238,177,67,.23)':'rgba(150,202,138,.21)');
    glow.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=glow;c.fillRect(0,0,480,288);
  }
  c.restore();
}
export const undergroundArtStatus=()=>sheet.complete&&sheet.naturalWidth?'loaded':'loading';
