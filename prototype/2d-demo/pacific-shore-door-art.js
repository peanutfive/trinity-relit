export const PACIFIC_SHORE_DOOR_ART=Object.freeze({
  innerOpen:'./assets/pacific-shore-inner-open-v1.webp',
  outerOpen:'./assets/pacific-shore-outer-open-v1.webp',
  lidOpen:'./assets/pacific-shore-box-open-v1.webp',
  lidClosed:'./assets/pacific-shore-box-closed-v1.webp',
});

const poly=(points,priority)=>({kind:'polygon',points,priority});
export const PACIFIC_SHORE_SLIDE_SECONDS=.6;
const slideFrames={
  bottom_scaffold:{
    base:'./assets/chasm-scaffold-lower-v2.webp',patch:PACIFIC_SHORE_DOOR_ART.innerOpen,
    crop:[945,0],stamp:[68,45,503,425],
    mouth:[[104,82],[524,129],[524,437],[104,347]],
    split:292,travel:[-164,186],grade:.158,
  },
  south_beach:{
    base:'./assets/pacific-south-beach-v2.webp',patch:PACIFIC_SHORE_DOOR_ART.outerOpen,
    crop:[793,59],stamp:[30,58,416,316],
    mouth:[[108,105],[397,109],[397,338],[108,311]],
    split:249,travel:[-130,124],grade:.057,
  },
};
export const PACIFIC_SHORE_DOOR_POINTS={
  bottom_scaffold:{
    door:{x:350,y:140,pointerShape:poly([[313,23],[436,41],[436,131],[312,108]],2)},
    box:{x:291,y:117,pointerShape:poly([[283,72],[299,72],[299,87],[283,87]],4)},
    lid:{x:281,y:118,pointerShape:poly([[273,72],[285,72],[285,87],[273,87]],4)},
    button:{x:293,y:116,pointerShape:{kind:'ellipse',x:291,y:79,rx:5,ry:5,priority:6}},
    arrival:{x:350,y:143,face:'down',entrance:'s'},
  },
  south_beach:{
    door:{x:312,y:130,pointerShape:poly([[265,48],[356,49],[357,117],[264,114]],2)},
    button:{x:366,y:135,pointerShape:{kind:'ellipse',x:365,y:86,rx:6,ry:6,priority:6}},
    arrival:{x:323,y:139,face:'down',entrance:'n'},
  },
};

function paintDoor(c,frame,open,propImage,age){
  const t=Math.min(1,Math.max(0,age/PACIFIC_SHORE_SLIDE_SECONDS));
  const eased=t*t*(3-2*t);
  const p=open?eased:1-eased;
  if(!p)return;
  const patch=propImage(frame.patch),closed=propImage(frame.base);
  if(!patch||!closed)return;
  c.save();c.scale(480/1619,288/971);c.translate(...frame.crop);
  c.beginPath();
  for(const [i,point] of frame.mouth.entries()){
    if(i===0)c.moveTo(...point);else c.lineTo(...point);
  }
  c.closePath();c.clip();
  c.drawImage(patch,...frame.stamp);
  const left=frame.mouth[0][0],right=frame.mouth[1][0],top=frame.mouth[0][1],bottom=frame.mouth[2][1];
  for(const [i,dx] of frame.travel.entries()){
    const x=i===0?left:frame.split,w=i===0?frame.split-left:right-frame.split;
    const shift=dx*p;
    c.drawImage(closed,frame.crop[0]+x,frame.crop[1]+top,w,bottom-top,
      x+shift,top+shift*frame.grade,w,bottom-top);
  }
  c.restore();
}

// pressAge is seconds since a successful local press. A restored door has no
// press animation. The story owns both the lid state and the shared door state.
export function drawPacificShoreDoor(c,room,view,propImage,pressAge=Infinity){
  if(!view.modern||!Object.hasOwn(PACIFIC_SHORE_DOOR_POINTS,room))return false;
  const inside=room==='bottom_scaffold';
  paintDoor(c,slideFrames[room],view.doorsOpen,propImage,pressAge);
  const lid=propImage(inside&&!view.boxOpen?PACIFIC_SHORE_DOOR_ART.lidClosed:PACIFIC_SHORE_DOOR_ART.lidOpen);
  if(!lid)return true;
  if(inside){
    if(view.boxOpen)c.drawImage(lid,275.5,72.3,22.2,13.4);
    else c.drawImage(lid,284.6,72.3,12.9,13.4);
  }else{
    const w=lid.naturalWidth,h=lid.naturalHeight;
    c.drawImage(lid,w*.53,h*.19,w*.34,h*.62,361.8,82.6,6.5,7);
  }
  if((!inside||view.boxOpen)&&pressAge>=0&&pressAge<.24){
    const {x,y}=PACIFIC_SHORE_DOOR_POINTS[room].button.pointerShape;
    c.save();c.globalAlpha=1-pressAge/.24;
    c.fillStyle='rgba(57,19,12,.66)';c.beginPath();
    c.ellipse(x,y,inside?2.4:1.9,inside?2.8:2.1,0,0,Math.PI*2);
    c.fill();c.restore();
  }
  return true;
}
