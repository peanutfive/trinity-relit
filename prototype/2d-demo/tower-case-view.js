// Use the same camera for painting and picking. Coordinates below are in
// the tower scene, not DOM pixels, even when the inset shifts at the right.
import {LID_TOOL_SHAPE} from './tower-lid-layout.js';
import {pointInPolygon} from './world.js';
const cameras={box:[185,164,6],lock:[182.7,165.6,14.8],ruby:[190,159.7,11]};
export function caseInset(playerX){
  const left=Math.min(264,Math.max(208,playerX+24));
  return {left,top:43,scale:(464-left)/262};
}

export function caseCamera(playerX,focus){
  const {left,top,scale}=caseInset(playerX);
  const [cx,cy,zoom]=cameras[focus];
  return {left,top,width:262*scale,height:132*scale,scale,cx,cy,zoom};
}

// In the binoculars there is no physical contact. The whole field is
// displaced and magnified, and a tap can only redirect the lens.
export function caseLensHit(point,motion,gem){
  if(motion?.from!=='base_of_tower'||motion.target!=='box')return;
  const [cx,cy]=motion.focusAt;
  const x=cx+(point.x-240)/motion.zoom,y=cy+(point.y-143)/motion.zoom;
  if(gem&&((x-190)/3.6)**2+((y-159.4)/3.25)**2<=1)return 'case-lens-ruby';
  if(Math.abs(x-182.7)<=3.25&&y>=160&&y<=169.2)return 'case-lens-lock';
}

export function caseHit(point,playerX,focus,{gem=false,replace=false,trial=false,tool=false,placeTool=false}={}){
  const {left,top,width,height,scale,cx,cy,zoom}=caseCamera(playerX,focus);
  if(point.x<=left||point.x>=left+width||point.y<=top||point.y>=top+height)return;
  const x=cx+((point.x-left)/scale-131)/zoom;
  const y=cy+((point.y-top)/scale-66)/zoom;
  const near=(px,py,rx,ry)=>((x-px)/rx)**2+((y-py)/ry)**2<=1;
  if(focus==='ruby')return gem&&near(190,159.4,3.1,2.8)?'case-take':undefined;
  if(focus==='lock'){
    if(trial&&near(182.7,166.1,1.35,1.25))return 'case-try-item';
    if(Math.abs(x-182.7)<=2.5&&y>=164.5&&y<=168.4)return 'case-touch';
    if(Math.abs(x-182.7)<=2.3&&y>=161.8&&y<164.5)return 'case-pull';
    return;
  }
  if(tool&&pointInPolygon(x,y,LID_TOOL_SHAPE.points))return 'case-take-tool';
  if(gem&&near(190,159.4,3.65,3.4))return 'case-ruby';
  if(Math.abs(x-182.7)<=3.4&&y>=160&&y<=169.3)return 'case-lock';
  // Only activate a real object. The rear sky, padding, and gaps beside
  // the chest are still safe places to dismiss the panel.
  if(y>=157.5&&y<162.75&&x>=170+(162.75-y)*1.12&&x<=197+(162.75-y)*.75)
    return placeTool?'case-place-tool':replace?'case-replace':'case-open';
}
