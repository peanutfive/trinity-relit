import {RANCH_PERIMETER_LAYOUT} from './ranch-perimeter-layout.js';

// The raised scrub bank stops above the east trail. Its edge meanders in
// the native dirt beside the former concrete rim (480 × 288 scene units).
const bankEdge=[[343,-4],[341,7],[337,16],[338,23],[331,33],[331,41],
  [327,51],[326,64],[319,78],[320,83],[313,94],[314,103],[321,108],
  [332,109],[340,113],[352,112],[366,115],[382,113],[397,117],[412,117],
  [424,119],[442,117],[461,120],[480,119]];

function terrainClip(c,spread){
  c.beginPath();c.moveTo(480,-4);
  for(const [x,y] of bankEdge)c.lineTo(x-spread,y+spread);
  c.lineTo(480,119+spread);c.closePath();c.clip();
}

function patch(c,image,sx,sy,sw,sh,x,y,w,h){
  const unitX=image.naturalWidth/480,unitY=image.naturalHeight/288;
  c.drawImage(image,sx*unitX,sy*unitY,sw*unitX,sh*unitY,x,y,w,h);
}

export function drawSoutheastScrub(c,load){
  const hillside=load('./assets/ranch-reservoir-north_reservoir-v1.png');
  const image=hillside||load(RANCH_PERIMETER_LAYOUT.se_ranch.image);
  if(!image)return;
  // The neighbouring painting has an uninterrupted rocky slope above the
  // bank path. Use local earth while it loads; keep the east road below y=128.
  const source=hillside?[230,0,161,76]:[249,154,228,134];
  for(const [spread,opacity] of [[6,.20],[4,.30],[2,.55],[0,1]]){
    c.save();terrainClip(c,spread);c.globalAlpha*=opacity;
    patch(c,image,...source,304,-2,178,128);
    c.restore();
  }
}
