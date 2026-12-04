import {CLIFF_POINTS} from './cliff-route-layout.js';
const mouth={x:CLIFF_POINTS.hiveArt.x+1.8,y:CLIFF_POINTS.hiveArt.y-3.1};
const limit=(value,min,max)=>Math.max(min,Math.min(max,value));
const smooth=value=>{const p=limit(value,0,1);return p*p*(3-2*p);};

// A single point controls the sprite and its clickable outline. Its near-player
// foot never becomes the default F target or a physical navigation obstacle.
export function beePoint(player,clock,emergingAge=Infinity){
  const side=player.x>448?-1:1;
  const to={x:player.x+side*(14+4*Math.cos(clock*2.35)),y:player.y-23+3.5*Math.sin(clock*3.3)};
  const p=smooth(emergingAge/.8);
  return {x:mouth.x+(to.x-mouth.x)*p,y:mouth.y+(to.y-mouth.y)*p-9*Math.sin(Math.PI*p)};
}
export function beeTarget(room,player,point){
  return {id:room+':hive-bee',kind:'hive_bee',baked:true,pointerOnly:true,x:player.x,y:player.y,radius:16,
    label:'巨蜂',pointerShape:{kind:'ellipse',x:point.x,y:point.y,rx:4.7,ry:3.6,priority:1},
    actions:[{label:'观察',command:'examine bee'}]};
}
export function hiveSwarmPoint(player,index,time,age){
  const p=smooth((age-index*.036)/.7);
  const phase=index*2.4+time*(1.7+(index%4)*.15);
  const x=player.x+Math.cos(phase)*(9+index%5*3);
  const y=player.y-19+Math.sin(phase*1.27)*(9+index%5);
  return {x:mouth.x+(x-mouth.x)*p,y:mouth.y+(y-mouth.y)*p-8*Math.sin(p*Math.PI)};
}
export function drawHoneyHand(c,player){
  const side=player.face==='left'||player.face==='up'?-1:1;
  c.save();c.translate(player.x+side*5,player.y-11);c.scale(side,1);
  c.fillStyle='#986127';c.beginPath();c.ellipse(.35,.15,1.7,1.25,.15,0,Math.PI*2);c.fill();
  c.fillStyle='#dda747';c.fillRect(.1,-.85,1,.95);c.fillRect(.4,.55,.6,1.35);
  c.restore();
}

export const HIVE_REACH_SECONDS=1.3;
// Crop the actual hanging hive at its original scene coordinates. Keeping the
// sleeve attached to the edge of the close-up makes the scale of the hand
// independent of the distant player sprite below the rock arch.
export function drawHiveReach(c,kind,age,propImage,still=false){
  if(!['sting','honey'].includes(kind)||!(age>=0&&age<HIVE_REACH_SECONDS))return false;
  const cliff=propImage('./assets/under-cliff-v2.webp'),hive=propImage('./assets/cliff-hive-gray-v1.webp');
  if(!cliff||!hive)return false;
  const time=still?.79:age;
  const extension=smooth(time/.4)*(1-smooth((time-.58)/.62));
  c.save();c.translate(165,18);
  c.fillStyle='#21271e';c.fillRect(-2,-2,152,80);c.strokeStyle='#b6a276';c.lineWidth=.8;c.strokeRect(-1,-1,150,78);
  c.beginPath();c.rect(0,0,148,76);c.clip();
  const left=307,top=63,scale=2.05;
  c.scale(scale,scale);c.translate(-left,-top);
  c.drawImage(cliff,0,0,480,288);c.drawImage(hive,CLIFF_POINTS.hiveArt.x-17,CLIFF_POINTS.hiveArt.y-44,34,44);
  c.translate(mouth.x+13*(1-extension),mouth.y+9*(1-extension));
  const cloth=c.createLinearGradient(0,1,0,16);cloth.addColorStop(0,'#b49c73');cloth.addColorStop(1,'#635942');
  c.fillStyle=cloth;c.beginPath();c.moveTo(20,.8);c.lineTo(52,8);c.lineTo(52,21);c.lineTo(19,10);c.closePath();c.fill();
  c.save();c.clip();
  c.lineWidth=.3;
  for(let i=0;i<65;i++){
    const x=19+(i*17)%35,y=(i*13)%21;
    c.strokeStyle=i%3?'rgba(66,53,31,.27)':'rgba(206,184,144,.36)';
    c.beginPath();c.moveTo(x,y);c.lineTo(x+2.6,y+1.1);c.stroke();
  }
  c.strokeStyle='rgba(64,50,29,.48)';c.lineWidth=.6;c.beginPath();
  c.moveTo(20,7);c.quadraticCurveTo(26,5.7,37,12);c.stroke();c.restore();
  c.fillStyle='#cbb898';c.beginPath();c.moveTo(20,.8);c.lineTo(23,1.4);
  c.lineTo(21.8,10.6);c.lineTo(19,10);c.closePath();c.fill();
  const skin=c.createLinearGradient(0,0,2,9);skin.addColorStop(0,'#d1a583');skin.addColorStop(.55,'#ba8966');skin.addColorStop(1,'#886048');
  c.fillStyle=skin;c.beginPath();c.moveTo(21,2);c.lineTo(15,.8);
  c.bezierCurveTo(11,-1.7,9,-1.8,5,-1.3);c.lineTo(.8,-.75);
  c.quadraticCurveTo(-.9,-.1,.1,1);c.lineTo(6,1.1);
  c.quadraticCurveTo(3,1.4,2.2,2);c.quadraticCurveTo(1.1,3.1,3.1,3.4);c.lineTo(6.6,3.1);
  c.bezierCurveTo(7,5.7,10,6.3,13,6.3);c.lineTo(20,9.5);c.closePath();c.fill();
  c.save();c.clip();c.lineWidth=.4;c.strokeStyle='rgba(116,76,57,.58)';
  for(const [x,y] of [[5.4,0],[10.1,-.6],[13.6,1.5],[17.9,4.2],[10,3.1]]){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+1.2,y+.3,x+1,y+1.4);c.stroke();
  }
  c.strokeStyle='#976d59';c.beginPath();c.moveTo(7,3.3);c.quadraticCurveTo(10,3.1,11,3.9);c.stroke();
  c.fillStyle='#e0b69a';c.beginPath();c.ellipse(1.3,-.1,.9,.36,0,0,Math.PI*2);c.fill();c.restore();
  if(time>.4){
    if(kind==='honey'){
      c.fillStyle='#a56820';c.beginPath();c.ellipse(4,.65,4.2,2.2,.12,0,Math.PI*2);c.fill();
      c.fillStyle='#e5b44e';c.beginPath();c.ellipse(3.2,.2,2.2,.65,0,0,Math.PI*2);c.fill();
      c.strokeStyle='#d19c38';c.lineWidth=.8;c.beginPath();c.moveTo(3,2);c.quadraticCurveTo(2.8,3.5,3,4.7);c.stroke();
    }else{c.fillStyle='#a95f4b';c.beginPath();c.ellipse(8,1.1,1.5,1.1,.15,0,Math.PI*2);c.fill();}
  }
  c.restore();return true;
}
