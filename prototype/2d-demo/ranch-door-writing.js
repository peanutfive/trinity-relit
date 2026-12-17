// The writing is on the wood itself. It turns edge-on with the right door.
export function drawDoorMarks(c,open){
  c.save();
  c.translate(open?107.6:95.8,open?54:61);
  c.transform(open?.29:1,open?-.41:-.70,0,1,0,0);
  c.strokeStyle=open?'#c29e74':'#dfbe8b';
  c.lineWidth=.45;
  c.beginPath();
  for(let i=0;i<10;i++){
    const x=i*1.15+(i>4?.65:0);
    c.moveTo(x,.6);c.lineTo(x+.25,-1.2);c.lineTo(x+.8,-.65);
  }
  c.stroke();c.restore();
}

export function drawDoorWritingDetail(c,image){
  if(!image)return;
  const x=214,y=13,w=238,h=99;
  c.save();
  c.fillStyle='rgba(17,20,17,.38)';c.fillRect(0,0,480,288);
  c.shadowColor='#161611';c.shadowBlur=7;c.fillStyle='#4c3927';c.fillRect(x-2,y-2,w+4,h+4);
  c.shadowBlur=0;
  c.beginPath();c.rect(x,y,w,h);c.clip();
  // Rectify the obliquely painted upper panel into a face-on close view.
  c.save();c.translate(x,y);c.scale(w/18,h/14);c.transform(1,.7,0,1,0,0);
  c.drawImage(image,-93,-56,480,288);c.restore();
  c.translate(x+w/2,y+54);c.rotate(-.025);
  c.font='italic bold 18px Georgia, serif';c.textAlign='left';
  const inscription='PLEASE WIPE FEET';
  let pen=-c.measureText(inscription).width/2;
  for(let i=0;i<inscription.length;i++){
    const letter=inscription[i],offset=Math.sin(i*4.3);
    c.save();c.translate(pen,offset*1.2);c.rotate(offset*.035);
    c.fillStyle='#4b3827';c.fillText(letter,.5,.7);
    c.fillStyle='#e6cca1';c.fillText(letter,0,0);c.restore();
    pen+=c.measureText(letter).width;
  }
  c.restore();
}
