// Pointer targets trace the visible ends of the paths, including the last
// pixels beyond the player's foot limits. They select an existing exit. The
// character still has to walk to its sensor, with normal collision and locks.
// Keep arrival points, internal intersections and the closed lawn out of them.
export const gardenApproaches={
  palace_gate:{
    n:[[224,0],[270,0],[271,40],[221,40]],
    e:[[447,143],[480,143],[480,176],[447,176]],
  },
  broad_walk:{
    e:[[315,183],[480,183],[480,214],[315,214]],
    n:[[219,0],[263,0],[266,39],[214,39]],
    s:[[179,262],[295,262],[299,288],[173,288]],
  },
  flower_walk:{
    n:[[229,0],[271,0],[271,40],[254,81],[225,81]],
    w:[[0,145],[27,145],[27,179],[0,179]],
  },
  the_wabe:{
    n:[[225,0],[256,0],[258,40],[224,40]],
    nw:[[44,105],[60,81],[112,106],[101,129]],
    ne:[[369,99],[399,72],[419,91],[383,125]],
    sw:[[60,231],[99,204],[107,224],[86,247]],
    se:[[373,221],[385,219],[420,246],[394,260]],
  },
  round_pond:{
    n:[[214,0],[264,0],[264,32],[218,32]],
    ne:[[420,0],[458,0],[436,34],[413,32]],
    nw:[[0,41],[30,45],[30,88],[0,80]],
    w:[[0,162],[29,157],[29,182],[0,188]],
    e:[[447,197],[480,196],[480,224],[447,225]],
    s:[[210,258],[273,258],[275,288],[207,288]],
  },
  black_lion_gate:{
    e:[[446,178],[480,179],[480,234],[446,231]],
    s:[[93,258],[162,258],[157,288],[91,288]],
  },
  inverness_terrace:{
    w:[[0,81],[32,82],[32,107],[0,106]],
    e:[[448,80],[480,79],[480,107],[448,108]],
    sw:[[0,235],[29,226],[32,258],[16,270],[0,273]],
    s:[[209,258],[233,258],[241,288],[213,288]],
    se:[[441,257],[474,257],[480,270],[480,288],[452,288]],
  },
  lancaster_gate:{
    w:[[0,145],[31,151],[31,178],[0,162]],
    sw:[[155,261],[203,261],[203,288],[147,288]],
    s:[[204,261],[303,261],[309,288],[204,288]],
  },
  lancaster_walk:{
    n:[[204,0],[254,0],[256,40],[202,40]],
    w:[[0,173],[33,173],[33,214],[0,214]],
    s:[[195,259],[278,259],[278,288],[190,288]],
  },
};

// The pond path is the same fine gravel as the adjoining Flower Walk. Read
// the bare, unoccupied strip from that panel, never from a rendered frame.
let pondRoad;
function gravel(atlas){
  const tile=document.createElement('canvas');
  tile.width=660;tile.height=144;
  const c=tile.getContext('2d'),sx=atlas.naturalWidth/480,sy=atlas.naturalHeight/(3*288);
  c.drawImage(atlas,38*sx,(2*288+139)*sy,142*sx,42*sy,0,0,660,144);
  const shade=c.createLinearGradient(0,0,660,68);
  shade.addColorStop(0,'#93633c0c');shade.addColorStop(.33,'#9968350f');
  shade.addColorStop(.72,'#463b2d38');shade.addColorStop(1,'#29341e73');
  c.fillStyle=shade;c.fillRect(0,0,660,144);
  c.globalCompositeOperation='destination-in';
  const edge=c.createLinearGradient(0,0,0,144);
  for(const [at,alpha] of [[0,0],[.12,1],[.9,1],[1,0]])edge.addColorStop(at,'rgba(0,0,0,'+alpha+')');
  c.fillStyle=edge;c.fillRect(0,0,660,144);
  const join=c.createLinearGradient(0,0,48,0);
  join.addColorStop(0,'transparent');join.addColorStop(1,'#fff');
  c.fillStyle=join;c.fillRect(0,0,660,144);
  return tile;
}
export function drawPondRoad(c,atlas){
  if(!atlas?.naturalWidth)return;
  pondRoad??=gravel(atlas);
  c.save();
  c.beginPath();
  c.moveTo(268,181);c.quadraticCurveTo(290,183,296,176);c.lineTo(480,176);
  c.lineTo(480,221);c.lineTo(304,221);c.quadraticCurveTo(290,212,268,216);
  c.closePath();c.clip();
  c.drawImage(pondRoad,268,175,212,47);
  // Continue the stone edging around the inside bend of the junction.
  c.lineCap='round';
  for(let i=0;i<6;i++){
    const a=i*.25+.05;
    const x=310-Math.sin(a)*12,y=224-Math.cos(a)*9;
    c.save();c.translate(x,y);c.rotate(-a*.77);
    c.fillStyle='#513922b0';c.fillRect(-2,0,4,2.3);
    c.fillStyle=i%2?'#c69760':'#d4ad71';c.fillRect(-1.95,-.4,3.8,1.6);
    c.fillStyle='#eacc97';c.fillRect(-1.95,-.4,3.7,.45);c.restore();
  }
  c.restore();
}
