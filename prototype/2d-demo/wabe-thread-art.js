// Close view of the same two threads the player can inspect separately.
// On an attempted fit the male thread meets resistance and backs out.
const tau=Math.PI*2;
function brass(c,width){
  const gold=c.createLinearGradient(-width,0,width,0);
  for(const [at,colour] of [[0,'#56331c'],[.13,'#aa7441'],[.31,'#f7d28a'],[.44,'#d9ad64'],
    [.72,'#855026'],[.88,'#634123'],[1,'#c8964d']])gold.addColorStop(at,colour);
  return gold;
}
function threads(c,hand,inside,phase){
  c.save();
  const r=11;
  c.beginPath();c.rect(-r,0,r*2,22);c.clip();
  if(hand==='left')c.scale(-1,1);
  for(let i=-2;i<=6;i++){
    const y=i*5+phase;
    const line=dy=>{
      c.beginPath();c.moveTo(-r,y+2.4+dy);c.quadraticCurveTo(0,y+(inside?-1.6:2)+dy,r,y-2.4+dy);c.stroke();
    };
    c.strokeStyle=inside?'#150f09':'#513019';c.lineWidth=2.6;line(0);
    c.strokeStyle=inside?'#ba8b4a':'#ffe6a6';c.lineWidth=1;line(1.25);
  }
  c.restore();
}
function socket(c,hand){
  c.fillStyle=brass(c,23);c.fillRect(-23,0,46,22);
  c.beginPath();c.ellipse(0,22,23,7,0,0,tau);c.fill();
  c.fillStyle='#ad8449';c.beginPath();c.ellipse(0,0,23,7,0,0,tau);c.fill();
  c.strokeStyle='#fad692';c.lineWidth=.85;c.stroke();
  c.fillStyle='#382918';c.beginPath();c.ellipse(0,0,11,3.5,0,0,tau);c.fill();c.fillRect(-11,0,22,22);
  threads(c,hand,true,0);
  c.fillStyle='#f9d891';c.fillRect(-17,1,1,19);c.fillRect(16,1,1,19);
}
function bolt(c,hand,turn){
  c.fillStyle=brass(c,11);c.fillRect(-11,0,22,22);
  threads(c,hand,false,turn);
  c.fillStyle=brass(c,20);c.beginPath();
  c.moveTo(-20,-3);c.lineTo(-16,-8);c.lineTo(16,-8);c.lineTo(20,-3);c.lineTo(16,1);c.lineTo(-16,1);c.closePath();
  c.fill();c.strokeStyle='#573b25';c.lineWidth=.8;c.stroke();
  c.fillStyle='#ffe3a0';c.fillRect(-17,-3,34,1);
}
export function drawThreadDetail(c,{holeThread,boltThread},age){
  c.save();
  c.translate(240,85);
  const both=holeThread&&boltThread;
  const contact=both && age<1.1?Math.sin(Math.PI*age/1.1)**2:0;
  const background=c.createRadialGradient(-7,-9,5,0,0,45);
  background.addColorStop(0,'#425244');background.addColorStop(1,'#101d18');
  c.beginPath();c.arc(0,0,44,0,tau);
  c.fillStyle=background;c.shadowColor='#17140fbb';c.shadowBlur=6;c.fill();c.shadowBlur=0;
  c.strokeStyle='#cba668';c.lineWidth=1.4;c.stroke();
  c.beginPath();c.arc(0,0,41,0,tau);c.strokeStyle='#887543';c.lineWidth=.6;c.stroke();
  if(holeThread){c.save();c.translate(0,both?4:-12);socket(c,holeThread);c.restore();}
  if(boltThread){c.save();c.translate(0,both?-26+contact*7:-7);bolt(c,boltThread,contact*2.5);c.restore();}
  c.restore();
}
