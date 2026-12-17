// A single painting origin for the frame, the pointer and the lens.
// The approach is on the floor in front of the sill, never inside the wall.
function pane(x,y,scale,feet,zoom){
  const left=x-26*scale,top=y-27*scale,right=left+52*scale,bottom=top+55*scale;
  return {label:'窗户',at:[x,feet],center:[x,y],zoom,scale,origin:[left,top],
    regions:[[[left,top],[right,top],[right,bottom],[left,bottom]]]};
}
export const roomWindows={
  se_room:pane(344,40,1,94,3),
  kitchen:pane(168,40,.78,98,3.8),
  nw_room:pane(325,31,.70,79,4.2),
  spare_room:pane(168,31,.70,79,4.2),
  bedroom:pane(104,30,.68,71,4.3),
  bathroom:pane(280,56,.76,108,3.9),
};
