// Cache the gravel and the distant silhouette at the resolution of the
// scenery. The dawn pass shades them together with the painted basin.
let plate;
function build(){
  const plate=document.createElement('canvas');
  plate.width=240*3;plate.height=160*3;
  const c=plate.getContext('2d');c.scale(3,3);
  let seed=456;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function stroke(x,y,u,v,width,color){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  c.save();c.translate(112,48);
  const iron='#302d39';
  c.globalAlpha=.94;
  for(const side of [-1,1]){
    stroke(side*4,0,side*1.9,-29,1.5,iron);
    stroke(side*4+.65,0,side*1.9+.65,-29,.43,'#cda084');
    for(let i=0;i<5;i++)
      stroke(side*(4-i*.4),-i*5.8,-side*(3.6-i*.4),-(i+1)*5.8,.85,iron);
  }
  c.fillStyle=iron;c.fillRect(-3.5,-30,7,2);c.fillRect(-2.15,-32,4,2);
  stroke(1,-32,1,-36,.66,iron);
  c.restore();

  // Grey floor, a broken inner shadow, then a lip of angular loose rubble.
  c.save();c.translate(163,118);c.rotate(-.12);c.scale(1,.39);
  const ash=c.createRadialGradient(0,11,5,0,0,68);
  for(const [t,color] of [[0,'#aea6a1ea'],[.48,'#9b9188e8'],[.73,'#574c4cdb'],[.87,'#72594595'],[1,'#ba826100']])
    ash.addColorStop(t,color);
  c.fillStyle=ash;c.fillRect(-69,-69,138,138);
  c.restore();
  for(let i=0;i<3200;i++){
    const angle=random()*Math.PI*2,r=Math.sqrt(random());
    const edge=1+.06*Math.sin(5*angle)+.05*Math.cos(9*angle);
    const x=62*r*Math.cos(angle)*edge,y=24*r*Math.sin(angle)*edge-x*.12;
    const light=y<0?0:1;
    const rim=r>.66+random()*.17&&r<.95;
    const size=(rim ? .45+random()*1.95 : .18+random()*.98)*(1+y/80);
    const px=163+x,py=118+y;
    c.globalAlpha=(.24+random()*.62)*(r>.94 ? .4 : 1);
    c.fillStyle=rim?(light?'#543e37':'#392e31'):(random()<.6?'#584d49':'#ded1b4');
    c.fillRect(px-size,py,size*1.6,size*.56);
    if(rim){
      c.fillStyle=light?'#d69e74':'#ab8a76';
      c.fillRect(px,py-size*.38,size*.9,size*.42);
    }
  }
  c.globalAlpha=1;
  return plate;
}

export function drawShallowCrater(ctx,age){
  plate??=build();
  ctx.drawImage(plate,0,0,240,160);
  if(!(age>=0&&age<1.6))return;
  ctx.save();
  // A few small puffs lift off in succession, then disperse in the wind.
  for(let i=0;i<6;i++){
    const t=age-i*.12;
    if(t<0||t>1)continue;
    const x=149+i*4+16*t,y=126-12*t+Math.cos(i*3)*3,r=4+9*t;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#efddc0');g.addColorStop(1,'#edd6b500');
    ctx.globalAlpha=.6*Math.sin(t*Math.PI);
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  ctx.restore();
}

// The excursion is a single turn. Keep the saved position at the lip
// even if the player dismisses the text halfway through the search.
export function craterSearchPose(player,age){
  if(!(age>=0&&age<1.96))return null;
  const headingIn=age<.62,returning=age>=1.3;
  const t=headingIn?age/.62:returning?(1.96-age)/.66:1;
  const moving=headingIn||returning;
  const offsetX=(161-player.x)*t+4*Math.sin(Math.PI*t);
  const offsetY=(122-player.y)*t+2*Math.sin(2*Math.PI*t);
  return {offsetX,offsetY,moving,blend:moving?Math.min(1,t*5,(1-t)*7):0,
    face:headingIn?'up':returning?'down':'left',action:moving?'walk':'pickup',
    actionProgress:moving?0:(age-.62)/.68,walk:Math.hypot(offsetX,offsetY)*Math.PI/17*(returning?-1:1)};
}
