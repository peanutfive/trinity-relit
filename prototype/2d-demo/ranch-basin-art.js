import {basinContents} from './ranch-basin.js';
import {ITEMS} from './exploration-items.js';

// The fetch begins on the pre-command rim, even if the other items recenter.
export function basinItemPlacements(state){
  const ids=basinContents(state.cnt?state:{itemLoc:state.itemLoc,cnt:key=>state.counters?.[key]??0});
  return ids.reverse().map((id,index)=>({
    id,x:199+(index-(ids.length-1)/2)*Math.min(4,12/ids.length),y:81
  }));
}

export function drawBasinContents(c,state,paint){
  const items=basinItemPlacements(state);
  if(!items.length)return;
  c.save();
  items.forEach(({id,x,y})=>{
    c.save();c.translate(x,y);c.scale(.57,.57);
    const object=id==='cage'?{kind:'cottage_cage',visualOptions:{onWall:true,art:{x:0,y:-6,width:17,height:16}}}:
      {kind:id,itemId:id,label:ITEMS[id].cn,visualOptions:{onShelf:true}};
    paint(c,{...object,x:0,y:0},state,0);
    c.restore();
  });
  c.restore();
}

function basinView(state,input){
  if(input==='examine mildew')return [204,78,11];
  if(input==='look under sink')return [199,86,7];
  if(input==='examine bandage'){
    const strip=basinItemPlacements(state).find(p=>p.id==='bandage');
    if(strip)return [strip.x,strip.y,12];
  }
  return [199,76,4];
}

export function drawBasinDetail(c,state,image,paint,drain=null,input=''){
  if(!image)return;
  c.save();c.fillStyle='rgba(18,17,13,.58)';c.fillRect(0,0,480,288);
  const x=112,y=23,w=256,h=120;
  c.fillStyle='#725f40';c.fillRect(x-1,y-1,w+2,h+2);
  c.beginPath();c.rect(x,y,w,h);c.clip();
  const [cx,cy,zoom]=basinView(state,input);
  c.translate(x+w/2,y+h/2);c.scale(zoom,zoom);c.translate(-cx,-cy);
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
