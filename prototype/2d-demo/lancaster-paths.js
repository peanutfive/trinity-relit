// Horizontal keys follow the iron fence on the west spur. The blend towards
// its centre only applies inside the mouth, never on the southern fork.
export function lancasterSlope(x,y,dx){
  const centre=155+.30*x;
  if(x>212 || (dx>0&&x>179) || Math.abs(y-centre)>28 || y>223)return 0;
  return Math.max(-.75,Math.min(.75,dx*.30+(centre-y)*.065));
}

// Continue the neighbouring lawn across the painted eastern lane. Feather
// into the existing flowerbed and shade, retaining the foreground shrubs.
let lawn;
function grassPatch(atlas){
  const canvas=document.createElement('canvas');canvas.width=324;canvas.height=124;
  const c=canvas.getContext('2d');
  c.drawImage(atlas,523,394,174,87,0,0,324,124);
  const shade=c.createLinearGradient(0,0,324,89);
  shade.addColorStop(0,'#fff6ad10');shade.addColorStop(.5,'#16301620');
  shade.addColorStop(1,'#17291888');c.fillStyle=shade;c.fillRect(0,0,324,124);
  c.globalCompositeOperation='destination-in';
  const edge=c.createLinearGradient(0,0,0,124);
  edge.addColorStop(0,'transparent');edge.addColorStop(.16,'#fff');
  edge.addColorStop(.85,'#fff');edge.addColorStop(1,'transparent');
  c.fillStyle=edge;c.fillRect(0,0,324,124);
  return canvas;
}
export function drawLancasterLawn(c,atlas){
  if(!atlas?.naturalWidth)return;
  lawn??=grassPatch(atlas);
  c.save();
  c.beginPath();
  c.moveTo(318,157);c.lineTo(480,157);c.lineTo(480,181);
  c.lineTo(467,182);c.lineTo(459,198);c.lineTo(436,205);c.lineTo(426,218);
  c.lineTo(414,218);c.lineTo(406,213);c.lineTo(397,213);
  c.lineTo(389,219);c.lineTo(339,219);
  c.closePath();c.clip();
  c.drawImage(lawn,318,157,162,62);
  c.restore();
  // Low stone edging marks the no-walking boundary without putting a solid
  // fence across the subsequent wind-driven ride.
  c.save();c.translate(321,169);c.transform(1,0,.36,1,0,0);
  c.fillStyle='#251d11a8';c.fillRect(-2,.5,3.5,45);
  for(let i=0;i<9;i++){
    const y=i*5;
    c.fillStyle=i%3===0?'#856441':'#947545';c.fillRect(-1.4,y,2.5,4.7);
    c.fillStyle='#ecc484';c.fillRect(-.2,y,1.3,4.2);
  }
  c.restore();
}
