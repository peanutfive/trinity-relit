// The raw RGBA atlas is preserved; these measured source rectangles are sampled
// directly by Canvas. Flight/heat affect presentation only, never game turns.
import {cemeteryShroudAtlas} from './cemetery-art.js';
import {paintCharacter} from './character.js';
const sheet=new Image();sheet.src=new URL('./assets/cliff-props-v1.png',import.meta.url).href;
const cooledMetal=new Image();
cooledMetal.src=new URL('./assets/cliff-metal-cooled-v1.webp',import.meta.url).href;
export const CLIFF_PROP_REGIONS=Object.freeze({
  hive:[31,0,612,809],beeA:[710,20,490,433],beeB:[710,455,475,350],metal:[1295,296,588,500],
});
function stamp(c,key,x,y,width,height,flip=false){
  if(!sheet.complete||!sheet.naturalWidth)return false;
  c.save();c.translate(x,y);if(flip)c.scale(-1,1);
  c.drawImage(sheet,...CLIFF_PROP_REGIONS[key],-width/2,-height,width,height);c.restore();return true;
}

const hive=new Image();
hive.src=new URL('./assets/cliff-hive-gray-v1.webp',import.meta.url).href;

export function drawGiantBee(c,point,time,index=0){
  const flap=Math.sin(time*34+index*2.4)>0;
  return stamp(c,flap?'beeA':'beeB',point.x,point.y+2.7,6.8,5.5,
    Math.sin(time*2.35+index)>0);
}

export const METAL_COOLING_SECONDS=1.25;

// Elapsed time belongs to a single pour. A cooled lump at rest produces no steam.
export function drawMetalCoolingSteam(c,x,y,elapsed,reducedMotion=false){
  if(!Number.isFinite(elapsed)||elapsed<=0||elapsed>=METAL_COOLING_SECONDS)return false;
  c.save();
  c.translate(x,y-8);
  const progress=elapsed/METAL_COOLING_SECONDS;
  const spread=reducedMotion ? .42 : 1;
  if(progress<.72){
    // The first vapour is still issuing from the hot surface. After the
    // hiss, only the detached, expanding cloud remains.
    const rise=2+progress*25*spread;
    const stem=c.createLinearGradient(0,0,0,-rise);
    const density=Math.sin(progress/.72*Math.PI)*.40;
    stem.addColorStop(0,'rgba(235,240,233,0)');
    stem.addColorStop(.38,`rgba(231,239,233,${density})`);
    stem.addColorStop(1,'rgba(219,229,227,0)');
    c.fillStyle=stem;
    c.beginPath();c.moveTo(-2,0);
    c.bezierCurveTo(2,-rise*.4,-5,-rise*.62,-.8,-rise);
    c.bezierCurveTo(-3,-rise*.6,4,-rise*.4,1.8,0);
    c.fill();
  }
  // Each wisp trails its neighbour by a fraction of a second; their edges
  // soften and separate as they leave the fissures on the top of the lump.
  for(let i=0;i<5;i++){
    const age=(progress-i*.065)/(.70+i*.01);
    if(age<=0||age>=1)continue;
    const side=i%2===0?-1:1;
    const cx=side*(.5+i*.45+spread*Math.sin(age*Math.PI)*1.5)+age*4*spread;
    const cy=-1-(3+i*.65)*age-(16+i*1.4)*age*spread;
    const radius=2.5+age*(4+i*.75);
    const vapour=c.createRadialGradient(cx,cy,0,cx,cy,radius);
    const opacity=Math.sin(Math.PI*age)**.8*(reducedMotion ? .30 : .50);
    vapour.addColorStop(0,`rgba(241,243,234,${opacity})`);
    vapour.addColorStop(.48,`rgba(211,223,221,${opacity*.72})`);
    vapour.addColorStop(1,'rgba(185,202,204,0)');
    c.fillStyle=vapour;
    c.fillRect(cx-radius,cy-radius,radius*2,radius*2);
  }
  c.restore();
  return true;
}

function drawCooledMetal(c,x,y){
  if(cooledMetal.complete&&cooledMetal.naturalWidth){
    c.drawImage(cooledMetal,x-9,y-14,18,14);
    return;
  }
  // Also show the cold material during a slow or unavailable image request.
  c.beginPath();
  c.moveTo(x-8.5,y-7);c.lineTo(x-5,y-11);c.lineTo(x+1.5,y-13.5);
  c.lineTo(x+7.5,y-9);c.lineTo(x+8,y-3);c.lineTo(x+2,y-.5);
  c.lineTo(x-4.5,y-1.8);c.closePath();
  c.fillStyle='#25272a';c.fill();
  c.beginPath();c.moveTo(x-7.5,y-7.4);c.lineTo(x-4.6,y-10.6);
  c.lineTo(x+1.5,y-13);c.lineTo(x-.9,y-9.4);c.closePath();
  c.fillStyle='#525558';c.fill();
}

export function renderCliffSprite(c,o,state,time=0){
  if(!o.kind?.startsWith('cliff_'))return false;
  if(o.kind==='cliff_traveller'){
    const v=o.visualOptions||{};paintCharacter(c,o.x,o.y,'#bca071',v.facing||'up',(v.distance||0)/6,false,{moving:v.walking,blend:v.walking?1:0,sceneScale:v.sceneScale,costumeAtlas:state.itemLoc?.shroud==='worn'?cemeteryShroudAtlas():null,action:'idle'});return true;
  }
  if(o.kind==='cliff_hive'){
    const p=o.visualOptions?.drawAt||{x:340,y:91};
    if(!hive.complete||!hive.naturalWidth)return false;
    c.drawImage(hive,0,0,hive.naturalWidth,hive.naturalHeight,p.x-17,p.y-44,34,44);return true;
  }
  if(o.kind==='cliff_bees'){
    for(let i=0;i<7;i++){
      const t=time*(1.2+i*.07)+i*2.3,x=340+Math.cos(t)* (12+i*2.8),y=91+Math.sin(t*1.4)*(8+i*.6);
      stamp(c,Math.sin(time*22+i)>0?'beeA':'beeB',x,y,3.2,2.6,Math.sin(t)>0);
    }return true;
  }
  if(o.kind==='cliff_metal'){
    c.save();c.fillStyle='rgba(28,24,20,.24)';c.beginPath();c.ellipse(o.x,o.y,8,2,0,0,Math.PI*2);c.fill();
    if(o.visualOptions?.embedded){
      c.beginPath();c.rect(o.x-10,o.y-15,20,14);c.clip();
    }
    if(o.visualOptions?.cooled){
      drawCooledMetal(c,o.x,o.y);c.restore();return true;
    }
    const ok=stamp(c,'metal',o.x,o.y,18,14);c.restore();return ok;
  }
  return true;
}
export const cliffArtStatus=()=>sheet.complete&&sheet.naturalWidth&&cooledMetal.complete&&cooledMetal.naturalWidth&&hive.complete&&hive.naturalWidth?'loaded':'loading';
