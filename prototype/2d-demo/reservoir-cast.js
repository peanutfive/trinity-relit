// Aim at water inside each painting. The reflection on the swimming scene
// is a distant control, so releasing an item there happens by the swimmer.
const impacts={
  edge_reservoir:[150,91],north_reservoir:[217,199],
  south_reservoir:[184,55],under_windmill:[95,153],
};
export function waterCast(before,after,start){
  const room=before.room;
  if(after.room!==room||after.dead||(!impacts[room]&&room!=='reservoir'))return null;
  const id=Object.keys(before.itemLoc).find(key=>['inventory','worn'].includes(before.itemLoc[key])
    &&after.itemAt(key)==='underwater'&&!['cage','binoculars','lemming','dead_lemming'].includes(key));
  if(!id)return null;
  const {x,y,face}=before.visual.player;
  const wet=room==='reservoir';
  const [tx,ty]=impacts[room]??[x+(face==='left'?-11:11),y+2];
  const sx=x+(tx<x?-5:5),sy=y-(wet?5:16);
  const duration=wet?.22:Math.min(.64,.28+Math.hypot(tx-sx,ty-sy)/300);
  return {id,room,sx,sy,tx,ty,start,duration};
}

export function drawWaterCast(c,cast,state,clock,paint){
  if(!cast||cast.room!==state.room||state.itemLoc[cast.id]!=='underwater')return;
  const {id,sx,sy,tx,ty,duration}=cast;
  const elapsed=clock-cast.start,age=elapsed-duration;
  if(elapsed<0||age>.78)return;
  const t=Math.min(1,elapsed/duration);
  c.save();
  if(age<.16){
    const x=sx+(tx-sx)*t;
    const y=sy+(ty-sy)*t-300*duration*duration*t*(1-t)+Math.max(0,age)*42;
    c.save();
    c.translate(x,y);
    c.rotate((tx<sx?-1:1)*t*2.5);
    c.globalAlpha*=1-Math.max(0,age)/.16;
    paint(c,{kind:id,itemId:id,x:0,y:3,visualOptions:{flying:true}},state,clock);
    c.restore();
  }
  if(age>=0){
    c.translate(tx,ty);
    c.strokeStyle='#dbf5e2';c.lineWidth=.76;
    for(const delay of [0,.135]){
      const u=(age-delay)/.645;
      if(u<0||u>1)continue;
      c.globalAlpha=.8*(1-u)**2;
      const r=2+21*Math.sqrt(u);
      c.beginPath();c.ellipse(0,0,r,r*.31,0,0,Math.PI*2);c.stroke();
    }
    c.fillStyle='#e6ffef';
    for(let i=0;i<9;i++){
      const x=(i-4)*9*age,y=260*age*age-(64+i*17%38)*age;
      if(y>0)continue;
      c.globalAlpha=.9*(1-age/.42);
      c.beginPath();c.ellipse(x,y,.65,1.25,(i-4)*.14,0,Math.PI*2);c.fill();
    }
  }
  c.restore();
}
