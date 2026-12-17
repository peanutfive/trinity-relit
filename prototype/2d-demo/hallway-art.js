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

// Follow the painted steps into shadow. Use only the stairwell on this
// side of the threshold; the icehouse is still hidden from the landing.
const stairCrops=new Map([
  ['examine stairs',[64,83,101,129]],
  ['look down stairs',[75,122,72,88]],
  ['look behind stairway',[78,100,66,79]],
  ['examine icehouse',[81,113,58,72]]
]);
export function drawStairDetail(c,plate,input,portrait,time){
  const crop=stairCrops.get(input);
  if(!crop||!plate?.naturalWidth)return;
  const [sx,sy,sw,sh]=crop,h=portrait?157:128,w=sw*h/sh,x=455-w,y=portrait?15:11;
  c.save();
  c.fillStyle='#251c18';c.fillRect(x-2,y-2,w+4,h+4);
  c.strokeStyle='#b79b71';c.lineWidth=.75;c.strokeRect(x-1,y-1,w+2,h+2);
  c.beginPath();c.rect(x,y,w,h);c.clip();
  c.translate(x,y);c.scale(w/sw,h/sh);c.translate(-sx,-sy);
  c.drawImage(plate,0,0,480,288);
  dust(c,88,120,46,64,time,14,'#d5ba97');
  c.restore();
}

export function drawHallwayAir(c,room,clock,effects,objects=[]){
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
    // A dropped splinter casts a small green reflection distinct from the
    // persistent grey light at the stairs. Follow the saved floor position.
    const wood=objects.find(o=>o.itemId==='splinter');
    if(wood){
      const pulse=effects?Math.sin(3*t)*.035+Math.cos(5*t)*.016:0;
      c.globalCompositeOperation='screen';
      softLight(c,wood.x,wood.y-3,34,12,-.08,'rgba(158,193,98,'+(.42+pulse)+')');
      softLight(c,wood.x,wood.y-6,17,8,.45,'rgba(201,218,136,.46)');
      c.globalCompositeOperation='source-over';
    }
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
