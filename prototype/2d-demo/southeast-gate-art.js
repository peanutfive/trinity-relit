import {southeastGateClosed} from './southeast-gate.js';
const leaves={
  se_ranch:{
    hinge:[191,105],openTip:[169,88],shutTip:[220,90],height:19,
    plate:'./assets/ranch-perimeter-se_ranch-v2.webp',
    erased:[[166,66],[189,82],[194,85],[194,89],[189,91],[189,103],[168,90],[166,87]],
    source:[139,72,30,39],dest:[165,65,30,41],
  },
  se_yard:{
    hinge:[342,206],openTip:[309,184],shutTip:[397,205],height:30,
    plate:'./assets/ranch-se_yard-v1.png',
    erased:[[305,150],[344,175],[347,179],[346,186],[341,188],[340,204],
      [336,208],[330,209],[309,191],[305,187]],
    source:[262,147,43,60],dest:[304,149,45,62],
  },
};

export function southeastGateSwing(before,after,start){
  if(!leaves[after.room]||before.room!==after.room)return null;
  const closed=southeastGateClosed(after);
  return closed!==southeastGateClosed(before)?{room:after.room,closed,start}:null;
}

export function southeastGateFraction(state,room,swing,time){
  const closed=southeastGateClosed(state);
  if(!swing||swing.room!==room||swing.closed!==closed)return Number(closed);
  const t=Math.max(0,Math.min(1,(time-swing.start)/.45));
  const eased=t*t*(3-2*t);
  return closed?eased:1-eased;
}

export function drawSoutheastGate(c,room,fraction,load,railsOnly=false){
  const leaf=leaves[room];
  if(!leaf||fraction<=0)return;
  if(!railsOnly){
    const image=load(leaf.plate);
    if(!image)return;
    const [sx,sy,w,h]=leaf.source;
    const unitX=image.naturalWidth/480,unitY=image.naturalHeight/288;
    c.save();c.beginPath();c.moveTo(...leaf.erased[0]);
    for(const p of leaf.erased.slice(1))c.lineTo(...p);
    c.closePath();c.clip();
    c.drawImage(image,sx*unitX,sy*unitY,w*unitX,h*unitY,...leaf.dest);c.restore();
  }

  const [x,y]=leaf.hinge,angle=fraction*Math.PI/2,cos=Math.cos(angle),sin=Math.sin(angle);
  const dx=(leaf.openTip[0]-x)*cos+(leaf.shutTip[0]-x)*sin;
  const dy=(leaf.openTip[1]-y)*cos+(leaf.shutTip[1]-y)*sin;
  const height=leaf.height;
  c.save();c.lineCap='round';
  function line(x1,y1,x2,y2,width,color){
    c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  }
  for(let i=0;i<=8;i++){
    const u=i/8,px=x+dx*u,py=y+dy*u,thick=i===0||i===8?1.65:1;
    line(px+.4,py+.4,px+.4,py-height+.4,thick+.55,'#644125');
    line(px,py,px,py-height,thick,'#513824');
    line(px-.32,py-2,px-.32,py-height,.32,'#b38a58');
  }
  for(const offset of [3,height-2]){
    line(x,y-offset,x+dx,y+dy-offset,1.45,'#563821');
    line(x,y-offset-.55,x+dx,y+dy-offset-.55,.45,'#b28a59');
  }
  line(x+dx-1,y+dy-height*.57,x+dx+1,y+dy-height*.57,1.65,'#6e5338');
  c.restore();
}
