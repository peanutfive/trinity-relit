// Light grazes the asphalt. The patrol's timing has no gameplay effect.
export function drawRoadLights(c,time){
  const t=time??0;
  c.save();
  c.globalCompositeOperation='screen';
  for(const [lamp,y,phase] of [[38,87,1.7],[51,86,0]]){
    const x=100+41*Math.sin(.64*t+phase);
    const end=111+8*Math.cos(.64*t+phase);
    const length=Math.hypot(x-lamp,end-y);
    const beam=c.createLinearGradient(lamp,y,x,end);
    beam.addColorStop(0,'#ffe9b866');beam.addColorStop(.62,'#ffdd9820');beam.addColorStop(1,'#ffe7ac00');
    c.save();c.translate(lamp,y);c.rotate(Math.atan2(end-y,x-lamp));
    c.beginPath();c.moveTo(0,-.5);c.lineTo(length,-6);c.lineTo(length,6);
    c.lineTo(0,.5);c.closePath();
    c.restore();
    c.fillStyle=beam;c.fill();
    for(const [cx,cy,rx,ry,alpha] of [[lamp,y,6,5,.7],[x,end,22,4,.24]]){
      c.save();c.translate(cx,cy);c.scale(rx,ry);
      const glow=c.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,'#ffe7b5');glow.addColorStop(1,'#ffe7b500');
      c.globalAlpha=alpha;c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
    }
  }
  c.restore();
}
