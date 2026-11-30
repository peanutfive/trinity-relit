import {propImage} from './art.js';
import {barrowView} from './barrow-story.js';

const sprites={
  ug_barrow_door:['barrow-gate-v1',106],
  barrow_wight:['barrow-wight-v1',23],
  barrow_fitted_key:['ossuary-key-v1',12],
};

// Start the drop on the first visible destination frame, after the tunnel crossing.
let arriving=null;
export function beginBarrowArrival(state,from){
  arriving=from==='cemetery' && state.room==='barrow' && barrowView(state).gateClosed?{state,start:null}:null;
}

export function drawBarrowObject(ctx,object,state,time){
  const sprite=sprites[object.kind];
  if(!sprite)return false;
  const image=propImage('./assets/'+sprite[0]+'.webp');
  if(!image)return true;
  const width=sprite[1],height=width*image.naturalHeight/image.naturalWidth;
  const at=object.kind==='ug_barrow_door'?{x:240,y:286}:object.visualOptions.drawAt;
  let bottom=at.y;
  if(object.kind==='ug_barrow_door' && arriving?.state===state && time>0){
    arriving.start??=time;
    const progress=Math.min(1,Math.max(0,(time-arriving.start)/.45));
    bottom-= (1-progress*progress)*height*1.5;
    if(progress===1)arriving=null;
  }
  ctx.drawImage(image,at.x-width/2,bottom-height,width,height);
  return true;
}

export function drawBarrowLight(ctx,state,objects,player){
  const view=barrowView(state);
  if(view.dark){
    if(!view.legacyEscape){ctx.fillStyle='#08090a';ctx.fillRect(0,0,480,288);}
    return;
  }
  const floor=objects.find(o=>o.itemId===view.light);
  const x=floor?.x??player.x,y=floor?floor.y-5:player.y-14;
  const shade=ctx.createRadialGradient(x,y,13,x,y,view.light==='lantern'?193:159);
  shade.addColorStop(0,view.light==='lantern'?'rgba(255,194,114,.05)':'rgba(171,213,161,.1)');
  shade.addColorStop(.52,'rgba(7,9,15,.2)');
  shade.addColorStop(1,'rgba(4,6,10,.67)');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,480,288);
}
