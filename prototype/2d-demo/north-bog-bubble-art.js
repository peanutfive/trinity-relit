// A highlight runs round the film, then falls away in separate droplets.
// This airborne glint is not the usable film at the promontory.
export function drawPassingBubble(c,age,flipped){
  if(age<0||age>1.96)return;
  const p=Math.min(1,age/1.42);
  const x=211-48*Math.sin(p*1.65);
  const y=48+34*Math.sin(p*1.94)+3*Math.sin(age*5);
  c.save();
  c.translate(flipped?480-x:x,y);
  if(age<1.42){
    c.globalAlpha=Math.min(1,p*6);
    const radius=8+5*Math.sin(p*1.95);
    const wash=c.createRadialGradient(1,-1,1,0,0,radius);
    wash.addColorStop(0,'#507b9116');wash.addColorStop(.6,'#53969632');
    wash.addColorStop(.83,'#a063be59');wash.addColorStop(1,'#fddfa28f');
    c.fillStyle=wash;
    c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
    for(const [start,span,offset,color] of [
      [.26,.84,1,'#ec99e4'],[1.3,1.06,0,'#fadca9'],[2.53,1.24,.6,'#80e1e2'],
      [3.82,.83,2,'#fffadc'],[4.9,.59,0,'#cae6ff'],[5.68,.65,.5,'#afd59e'],
    ]){
      c.strokeStyle=color;c.lineWidth=1.1;
      const drift=.3*Math.cos(2*age);
      c.beginPath();c.arc(0,0,radius-offset,start+drift,start+span+drift);c.stroke();
    }
    c.fillStyle='#fffde3';c.fillRect(-radius*.67,-radius*.58,3,2);
  }else{
    const t=age-1.42;
    c.globalAlpha=Math.max(0,1-t/.54);
    for(let i=0;i<18;i++){
      const d=12+t*(28+16*Math.sin(8*i));
      c.fillStyle=i%2?'#9daed1':'#fff5bd';
      c.fillRect(Math.cos(i*2.4)*d-10*t,Math.sin(i*2.4)*d+81*t*t,1.45,1.3);
    }
  }
  c.restore();
}
