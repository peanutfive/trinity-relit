import {arborLetters} from './arbor-light-state.js';
export const ARBOR_LIGHT_ART = Object.freeze({
  arboretum: './assets/arboretum-v2.webp',
  top_of_arbor: './assets/arbor-top-v2.webp',
  trellises: './assets/trellises-v4.webp',
  north_arbor: './assets/arbor-north-v2.webp',
  south_arbor: './assets/arbor-south-v2.webp',
  crystal: './assets/arbor-crystal-v1.png',
});

export function drawArborCrystal(ctx, x, y, resolve, flipped = false) {
  const image = resolve(ARBOR_LIGHT_ART.crystal);
  if (!image?.naturalWidth) return false;
  const height = 51;
  const width = height * image.naturalWidth / image.naturalHeight;
  ctx.save();
  ctx.translate(x, y);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 12);
  shadow.addColorStop(0, 'rgba(39,34,19,.52)');
  shadow.addColorStop(1, 'rgba(39,34,19,0)');
  ctx.save();
  ctx.scale(1, .26);
  ctx.fillStyle = shadow;
  ctx.fillRect(-12, -12, 24, 24);
  ctx.restore();
  ctx.drawImage(image, -width / 2, -height, width, height);
  // The inscription changes reading order after crossing. Its engraved face,
  // crystal highlights and cast shadow all keep their original orientation.
  ctx.translate(0, -2.4);
  ctx.scale(.15, .18);
  ctx.font = '10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(54,48,36,.78)';
  ctx.fillText(arborLetters(flipped), 0, 0);
  ctx.restore();
  return true;
}

export function drawArborTopLight(ctx, {lit, x = 240, y = 144, lantern = false}) {
  ctx.save();
  if (!lit) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 480, 288);
    ctx.restore();
    return;
  }
  const radius = lantern ? 185 : 137;
  const warmth = ctx.createRadialGradient(x, y, 0, x, y, radius);
  warmth.addColorStop(0, 'rgba(219,165,94,.16)');
  warmth.addColorStop(.32, 'rgba(178,141,84,.10)');
  warmth.addColorStop(1, 'rgba(126,108,78,0)');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = warmth;
  ctx.fillRect(0, 0, 480, 288);
  ctx.globalCompositeOperation = 'source-over';
  const falloff = ctx.createRadialGradient(x, y, 8, x, y, radius * 1.6);
  falloff.addColorStop(0, 'rgba(1,4,5,0)');
  falloff.addColorStop(.37, 'rgba(1,4,5,.08)');
  falloff.addColorStop(.75, 'rgba(1,4,5,.38)');
  falloff.addColorStop(1, 'rgba(1,4,5,.66)');
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, 480, 288);
  ctx.restore();
}
// A player who never stopped at the sculpture gets the regular room view.
// Compare only inscriptions they have actually seen, never a predicted exit.
export function readingInscription(s,page){
  return s.room==='arboretum' && s.hasFlag('arbor_sculpture_examined') && page?.includes(arborLetters(s.flipped));
}
export function drawInscription(c,{x,y,radius},flipped,resolve,time){
  const image=resolve(ARBOR_LIGHT_ART.crystal);
  if(!image?.naturalWidth)return;
  c.save();
  c.fillStyle='rgba(8,20,16,.51)';c.fillRect(0,0,480,288);
  c.translate(x,y);
  const scale=Math.min(1.35,radius/77);c.scale(scale,scale);
  const glass=c.createRadialGradient(-8,-14,6,0,-12,69);
  glass.addColorStop(0,'#81a994c2');glass.addColorStop(.72,'#18342de0');glass.addColorStop(1,'#11201bf5');
  c.beginPath();c.arc(0,-10,62,0,2*Math.PI);
  c.shadowColor='#121509';c.shadowBlur=9;
  c.fillStyle=glass;c.fill();c.shadowBlur=0;c.strokeStyle='#b29259';c.lineWidth=1.5;c.stroke();
  c.beginPath();c.arc(0,-10,59,0,2*Math.PI);c.strokeStyle='#e0bf7c88';c.lineWidth=.6;c.stroke();
  const width=101*image.naturalWidth/image.naturalHeight;
  c.drawImage(image,-width/2,-63,width,101);
  const rim=c.createLinearGradient(0,37,0,69);
  for(const [at,tone] of [[0,'#eedfb1'],[.12,'#908061'],[.23,'#c9ba91'],[.85,'#a99c7c'],[1,'#574835']])rim.addColorStop(at,tone);
  c.fillStyle=rim;c.strokeStyle='#342d1a';c.lineWidth=1;
  c.beginPath();c.moveTo(-82,37);c.lineTo(82,37);c.lineTo(89,44);c.lineTo(89,67);
  c.lineTo(-89,67);c.lineTo(-89,44);c.closePath();c.fill();c.stroke();
  c.fillStyle='#52422d';c.fillRect(-89,43,178,1);
  c.textAlign='center';c.textBaseline='middle';c.font='bold 13px Georgia, serif';
  const letters=arborLetters(flipped);
  c.fillStyle='#f6e9be';c.fillText(letters,0,56,163);
  c.fillStyle='#393021';c.fillText(letters,0,55,163);
  if(time){
    const beam=125*Math.sin(time*1.4),light=c.createLinearGradient(beam-14,0,beam+14,0);
    light.addColorStop(0,'#fffbd000');light.addColorStop(.5,'#fffad84d');light.addColorStop(1,'#fffbd000');
    c.fillStyle=light;c.fillRect(-88,44,176,22);
  }
  c.restore();
}
