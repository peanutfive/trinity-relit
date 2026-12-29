import {TOWER_RUBY_BOX} from './roadrunner-story.js';
import {TOWER_BOX} from './roadrunner-layout.js';

export const LID_TOOL={x:177.6,y:160.1,width:9};
const {x,y}=LID_TOOL;
// The thicker handle is on the left. Keep the slim right tip above the
// painted hasp, and leave the front board for inspecting the box.
export const LID_TOOL_SHAPE={
  kind:'polygon',x,y,priority:6,touchPadding:3,touchBottom:y+2.2,
  points:[[x-4.8,y-.8],[x-3.9,y-1.5],[x-.5,y-1.3],[x+.6,y-.85],
    [x+4.5,y-1],[x+4.35,y+.3],[x+.5,y+.8],[x-3.2,y+1.7],[x-4.8,y+1.3]],
};

export function lidToolHotspots(state,{heldItem}={}){
  if(state.room!=='base_of_tower'||heldItem==='binoculars'||state.itemAt('screwdriver')!==TOWER_RUBY_BOX)return [];
  return [{
    id:'base_of_tower:lid-screwdriver',kind:'tower_lid_tool',itemId:'screwdriver',label:'箱盖上的螺丝刀',
    baked:true,x:144,y:181,radius:9,closeReach:9,faceAt:[x,y],focusPoint:[x,y-3],
    drawAt:[x,y],depthY:TOWER_BOX.y+1,pointerShape:LID_TOOL_SHAPE,
    physicalHint:'拿起箱盖上的螺丝刀',actions:[{label:'拿取',command:'take screwdriver from box'}],
  }];
}
