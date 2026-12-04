export const cottageWallMap='./assets/cottage-wall-map-v1.webp';

// Registered against the original 1440 × 864 cottage painting. The outer
// two logical pixels feather into the wall; the old ink is fully covered.
const patch={x:206,y:16,w:72,h:61};
const paper={x:44,y:37,w:488,h:417};
const desktopDetail={x:166,y:6,w:148,h:126};
const portraitDetail={x:130,y:11,w:220,h:188};

function pencil(c){
  c.save();
  c.lineCap='round';c.lineJoin='round';
  c.strokeStyle='#5a4931';c.lineWidth=1.25;
  c.beginPath();c.moveTo(260,236);c.bezierCurveTo(247,245,222,247,213,243);
  c.lineTo(217,247);c.moveTo(213,243);c.lineTo(220,241);c.stroke();
  c.lineWidth=.75;
  c.beginPath();c.moveTo(201,239);c.lineTo(198,242);c.lineTo(204,239);c.lineTo(202,243);
  c.lineTo(209,240);c.stroke();c.restore();
}
export function drawCottageWallMap(c,loadImage,additions=false){
  const image=loadImage(cottageWallMap);
  if(!image)return false;
  c.drawImage(image,patch.x,patch.y,patch.w,patch.h);
  if(additions){
    c.save();c.translate(patch.x,patch.y);c.scale(patch.w/image.naturalWidth,patch.h/image.naturalHeight);
    pencil(c);c.restore();
  }
  return true;
}
export function drawCottageMapDetail(c,loadImage,additions=false,portrait=false){
  const detail=portrait?portraitDetail:desktopDetail;
  const image=loadImage(cottageWallMap);
  if(!image)return false;
  c.save();c.translate(detail.x,detail.y);
  c.fillStyle='#20221a';c.fillRect(-2,-2,detail.w+4,detail.h+4);
  c.lineWidth=.72;c.strokeStyle='#bba677';c.strokeRect(-1,-1,detail.w+2,detail.h+2);
  c.beginPath();c.rect(0,0,detail.w,detail.h);c.clip();
  c.scale(detail.w/paper.w,detail.h/paper.h);
  c.translate(-paper.x,-paper.y);c.drawImage(image,0,0);
  if(additions)pencil(c);
  c.restore();return true;
}
