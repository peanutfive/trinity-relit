import {vertexGnomonView,vertexShadowView} from './islet-shadow.js';
import {ringCommand} from './vertex-story.js';

// Index in the original mechanism stays fixed. Both the inscriptions and
// the direction around the dial reverse when viewed from the other side.
export const marks=Object.freeze(['Ω','☿','♇','♆','♎\uFE0E','♂\uFE0E','α']);
const names=['欧米伽','水星','冥王星','海王星','天秤','火星','阿尔法'];
export const markName=symbol=>names[symbol-1];
export const markDirection=flipped=>flipped?-1:1;


// Preview lives only in the open inspection. Neither the engine nor the
// saved dial knows about the cursor until the player actually turns the ring.
export function inspectDial(s,input){
  if(s.room!=='vertex'||!vertexGnomonView(s).controls||
    !/^(?:examine (?:sundial|shadow|ring)|(?:push|pull) lever|turn ring(?: to \w+ symbol)?)$/.test(input))return null;
  return {...vertexShadowView(s),flipped:Boolean(s.flipped),selection:0};
}

export function stepMark(view,delta){
  return ((view.selection||view.symbol)-1+delta+7)%7+1;
}

export function confirmMark(view){
  return view?.selection?ringCommand(view.selection):null;
}

export function inspectionLabel(view,touch){
  if(view.selection)return markName(view.selection)+' · '+(touch?'轻触盘心取消':'Esc 取消');
  const reading=view.leverUp?'影尖移动中':view.centered?'正中 · '+markName(view.symbol):'偏离刻痕';
  return reading+'　'+(touch?'轻触符号试转':'← → 或点选符号试转');
}

// Canvas-space geometry is shared by the painted engraving and the hit test.
// Keep the whole dial above the text, also on compact landscape screens.
export function dialBox(bottom,flipped=false){
  const radius=Math.min(113,Math.max(32,(bottom-12)/2));
  return {x:240,y:Math.min(139,bottom/2),radius,flipped};
}
export function dialPoint(index,radius=1,flipped=false){
  const angle=-Math.PI/2+markDirection(flipped)*index*2*Math.PI/7;
  return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius};
}
export function markAt(box,point){
  const x=(point.x-box.x)/box.radius,y=(point.y-box.y)/box.radius;
  if(Math.hypot(x,y)>1.06)return null;
  for(let i=0;i<7;i++){
    const mark=dialPoint(i,.77,box.flipped);
    if(Math.hypot(x-mark.x,y-mark.y)<.30)return i+1;
  }
  return 0;
}
