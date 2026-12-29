// The hanging loop and barrels are parts of the same prop. The strap
// affords a closer look without taking anything off the landing.
export function millDeckChoices(s,input){
  if(s.dead||s.room!=='windmill')return [];
  if(input==='examine planks')return [
    {id:'boards-listen',label:'贴近木板听',command:'listen to planks'},
    {id:'boards-under',label:'望向木台下方',command:'look under planks'},
    {id:'boards-ladder',label:'回望木梯',command:'examine ladder'},
  ];
  if(input==='examine ladder')return [
    {id:'boards-rung',label:'摸摸梯级',command:'touch ladder'},
    {id:'boards-sound',label:'贴近听听',command:'listen to ladder'},
  ];
  if(!s.inRoom('binoculars')||!['examine binoculars','examine strap'].includes(input))return [];
  const actions=[{id:'optics-reach',label:'伸手拿取',command:'take binoculars'}];
  if(input==='examine binoculars')actions.unshift({id:'optics-strap',label:'细看挂带',command:'examine strap'});
  return actions;
}

export function drawStrap(c,x,y,fall=0){
  c.save();
  c.translate(x,y);
  const drag=6*Math.sin(fall*Math.PI);
  c.lineCap='round';
  // The leather strap runs from one barrel to the other. During a fall
  // its middle trails the heavier body, then straightens behind it.
  c.beginPath();c.moveTo(-4,-6);
  c.bezierCurveTo(-5,3,7,3+drag,5,11+drag);
  c.bezierCurveTo(4,17+drag,18,15+drag,18,10+drag);
  c.bezierCurveTo(18,4,5,1,5,-7);
  c.strokeStyle='#3e261aac';c.lineWidth=2.55;c.stroke();
  c.strokeStyle='#422a19';c.lineWidth=1.6;c.stroke();
  c.strokeStyle='#b98951';c.lineWidth=.55;c.stroke();
  c.save();c.translate(12,14+drag);c.rotate(-.25);
  c.strokeStyle='#e8bd75';c.lineWidth=.5;c.strokeRect(-1.4,-.86,2.8,1.72);c.restore();
  c.restore();
}

const crops=new Map([
  ['examine binoculars',[162,90,43,44]],['examine strap',[164,96,34,36]],
  ['examine planks',[200,104,70,51]],['look under planks',[182,138,81,60]],
  ['examine ladder',[278,121,62,112]],['touch ladder',[278,121,53,60]],
  ['listen to ladder',[278,121,53,60]],
]);
export function landingDetail(input,player,[top,bottom]=[0,288]){
  const crop=crops.get(input);
  if(!crop||bottom-top<28)return null;
  const [sx,sy,sw,sh]=crop,scale=Math.min(138/sw,132/sh,(bottom-top-10)/sh);
  const w=sw*scale,h=sh*scale;
  return {sx,sy,scale,w,h,x:player.x<227?459-w:22,y:Math.max(top+5,Math.min(39,bottom-h-5)),
    glass:input==='examine binoculars'||input==='examine strap'};
}

// Map close-up taps back to the same two painted objects used on the boards.
export function landingPoint(view,{x,y}){
  if(!view?.glass || x<view.x || y<view.y || x>view.x+view.w || y>view.y+view.h)return null;
  return {x:view.sx+(x-view.x)/view.scale,y:view.sy+(y-view.y)/view.scale};
}

export function drawLandingDetail(c,view,board,paint){
  if(!view||!board?.naturalWidth)return;
  const {sx,sy,scale,w,h,x,y,glass}=view;
  c.save();
  c.fillStyle='#251c18';c.fillRect(x-2,y-2,w+4,h+4);
  c.strokeStyle='#b79b71';c.lineWidth=.75;c.strokeRect(x-1,y-1,w+2,h+2);
  c.beginPath();c.rect(x,y,w,h);c.clip();
  c.translate(x,y);c.scale(scale,scale);c.translate(-sx,-sy);
  c.drawImage(board,0,0,480,288);
  if(glass)paint(c,{kind:'binoculars',x:174,y:112,visualOptions:{onLanding:true}});
  c.restore();
}
