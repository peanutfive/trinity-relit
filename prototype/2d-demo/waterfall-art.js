// Work in source coordinates. Only part the spray after the player has
// searched the ledge or returned through the cavern.
export function drawWaterCurtain(c,s,t,inspected){
  const found=s.hasFlag?.('waterfall_opening_found')??s.flags?.includes('waterfall_opening_found');
  c.save();
  if(s.flipped){c.translate(480,0);c.scale(-1,1);}
  if(found){
    const light=c.createLinearGradient(121,55,135,77);
    light.addColorStop(0,'#081a25');light.addColorStop(.6,'#102635');
    light.addColorStop(.88,'#344553');light.addColorStop(1,'#98a6a5');
    c.fillStyle=light;
    c.beginPath();c.moveTo(116,80);c.lineTo(119,65);c.lineTo(124,57);
    c.lineTo(128,55);c.lineTo(132,58);c.lineTo(135,68);
    c.lineTo(134,76);c.lineTo(130,78);c.closePath();c.fill();
    c.fillStyle='#c5d6d5a8';
    c.fillRect(123,78,9,1);c.fillRect(126,76,7,1);
  }
  // The curtain accelerates over the lip, then fans out at the rocks.
  c.lineWidth=.85;
  for(let i=0;i<28;i++){
    const f=(i*.618+t*(.94+i%4*.044))%1;
    const x=93+(i*19%34)+Math.sin(i+5*f)*1.4;
    const y=4+83*f*f;
    c.strokeStyle=i%3?'#ebfaff62':'#fff0c8a3';
    c.beginPath();c.moveTo(x,y);c.lineTo(x+.4,y+2+6*f);c.stroke();
  }
  for(let i=0;i<34;i++){
    const f=(i*.423+t*(.8+.08*(i%6)))%1,edge=i%3===0;
    const x=edge?119+f*(10+i%8):102+f*((i*11%41)-20);
    const y=(edge?81:94)+6*f-f*(1-f)*(edge&&inspected?43:21+i%14);
    c.globalAlpha=(1-f)*(edge&&inspected ? .92 : .64);
    c.fillStyle='#effbff';c.fillRect(x,y,1.2,1.5);
  }
  c.restore();
}
