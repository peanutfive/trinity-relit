import {drawParcel} from './islet-parcel-art.js';

const cover='./assets/desert-shack-paperback-v1.png';
const pages='./assets/desert-shack-paperback-open-v1.png';
const paper='./assets/desert-shack-verse-card-v1.png';

function nail(c,x,y){
  c.fillStyle='#241915';
  c.beginPath();c.arc(x,y,1.25,0,Math.PI*2);c.fill();
  c.fillStyle='#c29c65';c.fillRect(x-.8,y-.9,1.4,.5);
}

// A short strip of exposed grain catches the light at the door. It belongs
// to the floor layer, below the traveller and any dropped articles.
export function drawJoint(c,bright){
  c.save();
  c.translate(385,216);c.transform(1,-.14,.34,.65,0,0);
  const light=c.createRadialGradient(0,0,1,0,0,29);
  light.addColorStop(0,bright?'#ffc87533':'#c897631f');light.addColorStop(1,'#b9803900');
  c.fillStyle=light;c.fillRect(-29,-29,58,58);
  c.fillStyle='#21150ebd';c.fillRect(-17,-2,33,1.1);c.fillRect(6,-2,1,9);
  c.fillStyle='#b4865477';c.fillRect(-15,-.9,29,.75);
  c.fillStyle='#d9ac7170';c.fillRect(-9,2,12,.6);c.fillRect(-6,3.3,5,.55);
  nail(c,3,1.6);nail(c,10,1.5);
  c.restore();
}

function book(c,image,open,w){
  const art=image(open?pages:cover);
  if(!art?.naturalWidth)return;
  const h=w*art.naturalHeight/art.naturalWidth;
  c.save();c.shadowColor='#130b07c0';c.shadowBlur=5;c.shadowOffsetY=4;
  c.drawImage(art,-w/2,-h/2,w,h);c.restore();
}
function prop(c,o,image,open){
  c.save();c.translate(o.x,o.y);
  if(o.id==='slip'){
    const card=image(paper);
    if(card?.naturalWidth){
      c.shadowColor='#1c0e08aa';c.shadowBlur=3;c.shadowOffsetY=2;
      c.drawImage(card,-24,-13,48,26);
    }
  }else if(o.id==='paperback')book(c,image,open,open?76:50);
  else{
    const spade=o.id==='spade';
    c.shadowColor='#140905ce';c.shadowOffsetY=3;c.shadowBlur=4;
    drawParcel(c,{id:o.id,x:0,y:0,scale:spade?5:o.id==='bandage'?3.4:3,angle:spade?1.42:undefined},image);
  }
  c.restore();
}

function leaf(c,age){
  if(age>.8)return;
  const t=age/.8,lift=Math.sin(t*Math.PI),reach=Math.cos(t*Math.PI);
  c.save();c.rotate(-.21);c.translate(1,0);
  const x=67*reach,y=-40-16*lift;
  const fill=c.createLinearGradient(0,0,x||1,0);
  fill.addColorStop(0,'#a47c49');fill.addColorStop(.34,'#edce97');fill.addColorStop(1,'#fae3b2');
  c.fillStyle=fill;c.strokeStyle='#b28a57';c.lineWidth=.65;
  c.beginPath();c.moveTo(0,-38);c.quadraticCurveTo(x*.52,-40-36*lift,x,y);
  c.lineTo(x+3*lift,y+80);c.quadraticCurveTo(x*.5,40-34*lift,1,39);c.closePath();
  c.fill();c.stroke();
  c.strokeStyle='#76512866';c.lineWidth=.65;
  for(let j=-26;j<32;j+=4){
    c.beginPath();c.moveTo(x*.11,j-6*lift);
    c.quadraticCurveTo(x*.48,j-28*lift,x*(j%12?.88:.72),j-16*lift);c.stroke();
  }
  c.restore();
}

export function drawBoardView(c,view,plate,image,age,focus){
  if(!view)return;
  const boards=view.kind==='boards',w=boards?298:188,h=126;
  c.save();c.translate(view.x,view.y);c.scale(view.scale,view.scale);
  c.shadowColor='#0e0807c0';c.shadowBlur=14;c.shadowOffsetY=4;
  c.fillStyle='#241a13';c.fillRect(-w/2-2,-h/2-2,w+4,h+4);c.shadowColor='transparent';
  c.strokeStyle='#c8af79';c.lineWidth=.75;c.strokeRect(-w/2-1,-h/2-1,w+2,h+2);
  c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();
  if(plate?.naturalWidth){
    const dx=plate.naturalWidth/480,dy=plate.naturalHeight/288;
    c.drawImage(plate,197*dx,218*dy,w*.49*dx,65*dy,-w/2,-h/2,w,h);
  }
  for(const [x,y] of [[-75,-29],[72,16],[-34,40]]){
    c.save();c.translate(x,y);c.rotate(-.075);
    c.fillStyle='#24180f85';c.fillRect(0,0,2,28);
    c.fillStyle='#dbb38238';c.fillRect(2,0,1,28);
    nail(c,5,6);nail(c,-5,6);c.restore();
  }
  const light=c.createRadialGradient(-14,-12,3,0,0,w*.54);
  light.addColorStop(0,'#ffc97336');light.addColorStop(.58,'#d081290e');light.addColorStop(1,'#080503aa');
  c.fillStyle=light;c.fillRect(-w/2,-h/2,w,h);
  if(boards){
    for(const item of view.items)prop(c,item,image,view.open);
    const item=view.items.find(o=>o.id===focus);
    if(item){
      c.translate(item.x,Math.max(-48,item.y-item.d));
      c.strokeStyle='#ffde89';c.lineWidth=2;
      c.beginPath();c.moveTo(-5,-6);c.lineTo(0,-1);c.lineTo(5,-6);c.stroke();
    }
  }else{
    book(c,image,view.open,view.open?150:96);
    if(view.kind==='reading')leaf(c,age);
  }
  c.restore();
}
