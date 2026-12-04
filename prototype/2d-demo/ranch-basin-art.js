import {basinContents} from './ranch-basin.js';
import {ITEMS} from './exploration-items.js';

// Both views use the same rim on the original 480 × 288 room painting.
export function drawBasinContents(c,state,paint){
  const ids=basinContents(state);
  if(!ids.length)return;
  c.save();
  ids.slice().reverse().forEach((id,index)=>{
    const x=199+(index-(ids.length-1)/2)*Math.min(4,12/ids.length),y=81;
    c.save();c.translate(x,y);c.scale(.57,.57);
    const object=id==='cage'?{kind:'cottage_cage',visualOptions:{onWall:true,art:{x:0,y:-6,width:17,height:16}}}:
      {kind:id,itemId:id,label:ITEMS[id].cn,visualOptions:{onShelf:true}};
    paint(c,{...object,x:0,y:0},state,0);
    c.restore();
  });
  c.restore();
}

export function drawBasinDetail(c,state,image,paint,drain=null){
  if(!image)return;
  c.save();c.fillStyle='rgba(18,17,13,.58)';c.fillRect(0,0,480,288);
  const x=112,y=23,w=256,h=120;
  c.fillStyle='#725f40';c.fillRect(x-1,y-1,w+2,h+2);
  c.beginPath();c.rect(x,y,w,h);c.clip();
  c.translate(x,y);c.scale(4,4);c.translate(-167,-61);
  c.drawImage(image,0,0,480,288);drawBasinContents(c,state,paint);
  if(drain && drain.elapsed>=0 && drain.elapsed<1.35){
    const t=Math.min(1,drain.elapsed/1.35);
    const slide=t*t*(3-2*t),size=.75*(1-Math.max(0,(t-.62)/.38));
    c.translate(193+7*slide,77+3.2*slide);
    c.rotate(.15+slide*.88);c.scale(size,size);
    paint(c,{kind:drain.id,itemId:drain.id,label:ITEMS[drain.id].cn,x:0,y:0,visualOptions:{onShelf:true}},state,0);
  }
  c.restore();
}
