// All anchors use the same 480 × 288 coordinates as the painted rooms.
function softLight(c,x,y,rx,ry,angle,colour){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(rx,ry);
  const light=c.createRadialGradient(0,0,0,0,0,1);
  light.addColorStop(0,colour);light.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=light;c.fillRect(-1,-1,2,2);c.restore();
}

function dust(c,x,y,width,height,t,count,colour){
  c.fillStyle=colour;
  for(let i=0;i<count;i++){
    const phase=(i*.38197+t*(.045+i%3*.008))%1;
    const drift=Math.sin(t*.47+i*2.2)*1.9;
    const px=x+width*((i*.61803+.17)%1)+drift;
    c.globalAlpha=.52*Math.sin(Math.PI*phase);
    c.fillRect(px,y+height*(1-phase),i%3===0?.95:.62,.64);
  }
}

export function drawHallwayAir(c,room,clock,effects){
  if(room!=='hallway'&&room!=='icehouse')return;
  const t=effects?clock:0;
  c.save();
  if(room==='hallway'){
    // Backlight already enters through the north opening. Keep its
    // warm falloff on the planked corridor and away from the outer door.
    softLight(c,224,56,23,62,-.48,'rgba(247,201,133,.12)');
    dust(c,150,134,31,34,t,7,'#e1bf8c');
  }else{
    // The stair treads themselves are the highlights in the plate. Keep
    // the reflected light and particles below their stone plinth.
    c.save();c.beginPath();c.moveTo(40,101);c.lineTo(354,101);
    c.lineTo(326,128);c.lineTo(340,174);c.lineTo(448,177);
    c.lineTo(451,245);c.lineTo(29,245);c.closePath();c.clip();
    softLight(c,315,166,86,22,-.42,'rgba(192,205,204,.12)');
    dust(c,285,149,63,35,t,8,'#c4ccca');c.restore();
    // A few pinpoints cling to the damp mortar. They slide less than a
    // brick course and disappear before restarting, even at high refresh.
    for(const [i,[x,y]] of [[117,66],[181,74],[315,58]].entries()){
      const phase=(t*.095+i*.37+.22)%1;
      c.globalAlpha=.42*Math.sin(Math.PI*phase);
      c.fillStyle='#515b57';c.fillRect(x,y+phase*2.1,.8,1.6);
      c.fillStyle='#b2b8ab';c.fillRect(x+.15,y+phase*2.1+1,.55,.65);
    }
  }
  c.restore();
}
