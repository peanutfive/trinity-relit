import {vertexGnomonView,vertexShadowView} from './islet-shadow.js';
import {ringCommand} from './vertex-story.js';

// Preview lives only in the open inspection. Neither the engine nor the
// saved dial knows about the cursor until the player actually turns the ring.
export function inspectDial(s,input){
  if(s.room!=='vertex'||!vertexGnomonView(s).controls||
    !/^(?:examine (?:sundial|shadow|ring)|turn ring(?: to \w+ symbol)?)$/.test(input))return null;
  return {...vertexShadowView(s),selection:0};
}

export function stepMark(view,delta){
  return ((view.selection||view.symbol)-1+delta+7)%7+1;
}

export function confirmMark(view){
  return view?.selection?ringCommand(view.selection):null;
}

export function inspectionLabel(view,touch){
  if(view.selection)return '第'+'〇一二三四五六七'[view.selection]+'个符号 · '+(touch?'轻触盘心取消':'Esc 取消');
  return touch?'轻触符号试转':'← → 或点选符号试转';
}

// Canvas-space geometry is shared by the painted engraving and the hit test.
// Keep the whole dial above the text, also on compact landscape screens.
export function dialBox(bottom){
  const radius=Math.min(113,Math.max(32,(bottom-12)/2));
  return {x:240,y:Math.min(139,bottom/2),radius};
}
export function dialPoint(index,radius=1){
  const angle=-Math.PI/2-index*2*Math.PI/7;
  return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius};
}
export function markAt(box,point){
  const x=(point.x-box.x)/box.radius,y=(point.y-box.y)/box.radius;
  if(Math.hypot(x,y)>1.06)return null;
  for(let i=0;i<7;i++){
    const mark=dialPoint(i,.77);
    if(Math.hypot(x-mark.x,y-mark.y)<.30)return i+1;
  }
  return 0;
}
