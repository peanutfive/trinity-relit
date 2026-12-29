import {drawScrewdriver} from './ranch-workbench-art.js';
import {LID_TOOL} from './tower-lid-layout.js';
import {caseCamera} from './tower-case-view.js';
export {caseInset} from './tower-case-view.js';
import {drawStillLemming} from './tundra-art.js';
import {sampleStandoff} from './roadrunner-standoff.js';
import {CEMETERY_ITEM_ART} from './cemetery-assets.js';
const story = './assets/story-sprites-cutout.png';
const detail = './assets/story-detail.png';
const poses = './assets/companion-roadrunner-poses-v1.png';
const box = './assets/companion-roadrunner-box-v1.png';
const paperback='./assets/desert-shack-paperback-v1.png';
const openBook='./assets/desert-shack-paperback-open-v1.png';
const bookmark='./assets/desert-shack-verse-card-v1.png';
export const ROADRUNNER_ART = [story, detail, poses, box, CEMETERY_ITEM_ART];

const clamp = t => Math.max(0, Math.min(1, t));
const smooth = t => t * t * (3 - 2 * t);
const point = p => Array.isArray(p) ? {x:p[0], y:p[1]} : p;
const usable = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
const distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
const facing = (a,b,previous) => Math.abs(b.x-a.x) < .05 ? previous : b.x < a.x ? 'left' : 'right';

// Sample by distance along the supplied walkable path. Corners and intermediate
// waypoints stay intact. Nothing here chooses a shortcut across the scenery.
function track(points, length, progress, initialFacing) {
  const travelled = length * clamp(progress);
  let remaining = travelled, direction = initialFacing;
  for (let i=1; i<points.length; i++) {
    const a=points[i-1], b=points[i], span=distance(a,b);
    if (!span) continue;
    direction=facing(a,b,direction);
    if (remaining <= span || i===points.length-1) {
      const t=clamp(remaining/span);
      return {x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t, facing:direction, travelled, segment:i, t};
    }
    remaining-=span;
  }
  return {...points[0], facing:direction, travelled, segment:0, t:0};
}

// Time is in seconds. For 'drop', path[0] is on the lid, path[1] on the
// adjoining sand, and dropAt is the permanent ruby's lower edge on the lid.
export function sampleRoadrunnerBeat(kind, elapsed, options={}) {
  if(kind==='standoff')return sampleStandoff(options,elapsed);
  const points=(options.path || []).map(point).filter(usable);
  const terminal={bird:null, ruby:null, hideGroundRuby:false, done:true, duration:0};
  if (!points.length) return terminal;
  const start=points[0], gem=point(options.dropAt), drops=kind==='drop';
  const atDoor=kind==='door', initialFacing=options.facing || (drops && usable(gem) ? facing(start,gem,'right') : 'right');
  const lead=drops ? 1.03 : atDoor ? .76+(options.delay||0) : .07;
  const length=points.reduce((sum,p,i)=>sum+(i ? distance(points[i-1],p) : 0),0);
  const travel=length/(atDoor ? 105 : options.catchUp ? 112 : 77);
  const duration=lead+travel+(atDoor ? .13 : .12);
  const t=options.skip || options.reducedMotion ? duration : Math.max(0,elapsed || 0);
  const progress=travel ? smooth(clamp((t-lead)/travel)) : 1;
  const position=track(points,length,progress,initialFacing);
  if (t>=duration) return {...terminal,duration,bird:atDoor ? null : {...position,pose:'idle',
    ...(kind==='follow'&&options.beakItem?{beakItem:options.beakItem}:{})}};
  const result={bird:null,ruby:null,hideGroundRuby:false,done:false,duration};
  if (drops && t<lead) {
    const bend=t<.54 ? smooth(clamp((t-.17)/.3)) : 1-smooth(clamp((t-.73)/.28));
    result.bird={...start,facing:initialFacing,pose:'offer',bend,carrying:t<.49};
    result.hideGroundRuby=t<.77;
    if (usable(gem) && t>=.49 && t<.77) {
      const u=clamp((t-.49)/.28), side=initialFacing==='left'?-1:1;
      const beakX=start.x+side*11.5, beakY=start.y-3.3;
      result.ruby={x:beakX+(gem.x-beakX)*u, y:beakY+(gem.y-beakY)*u*u, groundY:gem.y};
    }
    return result;
  }
  if(atDoor&&t<lead){
    const nod=Math.sin(Math.PI*clamp((t-lead+.5)/.4));
    result.bird={...start,facing:'right',carrying:options.carrying??true,pose:'offer',bend:nod};
    return result;
  }
  const moving=length>0 && t>lead && t<lead+travel;
  const firstHop=drops && moving && position.segment===1;
  // Land on the sand, then run the last two strides through the jamb.
  const descending=atDoor && moving && position.segment<=points.length-3;
  result.bird={...position,carrying:atDoor&&(options.carrying??true),pose:moving ? 'run' : 'idle',stride:position.travelled};
  if(atDoor&&position.segment===points.length-1)result.bird.scale=1-.46*smooth(position.t);
  if(options.beakItem)result.bird.beakItem=options.beakItem;
  if (firstHop || descending) {
    result.bird.pose=descending ? 'flutter' : 'hop';
    result.bird.lift=(firstHop ? 3.8 : 1.8)*Math.sin(Math.PI*(firstHop ? position.t : progress));
  }
  if(options.catchUp&&moving){
    // Two short bounds, measured in seconds so the feet clear the ground
    // even if the path turns sharply around one of the rocks.
    const span=Math.min(.36,travel/2),remaining=lead+travel-t;
    // Keep a few frames on the ground between takeoffs.
    const phase=(remaining%span)/(.8*span);
    if(remaining<2*span&&phase<1){
      result.bird.pose='hop';
      result.bird.lift=5.4*(span/.36)**2*4*phase*(1-phase);
    }
  }
  if(atDoor&&t>=lead+travel){
    result.bird.pose='run';
    result.bird.opacity=1-smooth(clamp((t-lead-travel)/.13));
  }
  return result;
}

const images=new Map();
function imageFor(src) {
  if (typeof Image==='undefined') return null;
  let image=images.get(src);
  if (!image) {
    image=new Image();
    image.src=new URL(src,import.meta.url).href;
    images.set(src,image);
  }
  return image.complete && image.naturalWidth ? image : null;
}
// Each anchor was measured at the weight-bearing toes, not the silhouette's
// geometric center. Changing the pose no longer skates the stationary foot.
const idleFrames = [
  {source:poses,box:[0,0,216,156],foot:[124,148],scale:.139},
  {source:poses,box:[216,0,216,156],foot:[110,148],scale:.139},
  {source:poses,box:[432,0,216,156],foot:[112,148],scale:.139},
];
const running = [
  {source:story,box:[488,385,270,165],foot:[150,158],scale:.106},
  {source:story,box:[765,385,255,165],foot:[132,158],scale:.106},
];
const flight={source:detail,box:[780,545,750,460],foot:[430,425],scale:.04};
const rubyRegion=[80,588,109,105];
function stamp(ctx,frame,resolve) {
  const image=resolve(frame.source);
  if (!image) return false;
  const [fx,fy]=frame.foot, [, , w,h]=frame.box, s=frame.scale;
  ctx.drawImage(image,...frame.box,-fx*s,-fy*s,w*s,h*s);
  return true;
}
// The flight portrait has a ruby painted into the bill. Mask the pendant
// before painting the actual cargo, including when the bill is empty.
function stampFlight(ctx,resolve){
  ctx.save();ctx.beginPath();
  ctx.rect(-19,-18,39,22);
  const s=flight.scale,[fx,fy]=flight.foot;
  ctx.rect((665-fx)*s,(150-fy)*s,65*s,66*s);ctx.clip('evenodd');
  const drawn=stamp(ctx,flight,resolve);
  ctx.restore();
  return drawn;
}
// Cut the upright portrait at the base of the neck. The tail and both feet
// stay registered while the crest, eye and bill turn together.
function stampGesture(ctx,frame,resolve,bird,drawCargo){
  const image=resolve(frame.source);
  if(!image)return false;
  const s=frame.scale,[fx,fy]=frame.foot;
  function piece(x,y,w,h){
    ctx.drawImage(image,x,y,w,h,(x-fx)*s,(y-fy)*s,w*s,h*s);
  }
  piece(0,0,123,77);
  piece(0,77,216,79);
  ctx.save();
  const neckX=(142-fx)*s,neckY=(75-fy)*s;
  if(bird.lean)ctx.translate(.52*bird.lean,-.46*bird.lean);
  ctx.translate(neckX,neckY);ctx.rotate(bird.headTilt||0);ctx.translate(-neckX,-neckY);
  // A short overlap at the feathered joint covers it while the head swivels.
  piece(123,5,93,76);
  if(bird.gape>.02){
    const gap=bird.gape*(bird.beakItem?1.1:2.3);
    const rootX=(158-fx)*s,billY=(51-fy)*s;
    ctx.fillStyle='#482d21';ctx.beginPath();ctx.moveTo(rootX,billY);
    ctx.lineTo(9.1,billY-.28);ctx.lineTo(8.8,billY+gap);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#bb9870';ctx.lineWidth=.52;
    ctx.beginPath();ctx.moveTo(rootX,billY+.3);ctx.lineTo(8.8,billY+gap);ctx.stroke();
  }
  drawCargo(9,-12.5);
  ctx.restore();
  return true;
}
function jewel(ctx,x,y,width,resolve) {
  const image=resolve(story);
  if (!image) return false;
  ctx.drawImage(image,...rubyRegion,x-width/2,y-width*.91,width,width*.91);
  return true;
}
function shadow(ctx,x,y,rx,ry,alpha) {
  ctx.fillStyle='rgba(41,28,19,'+alpha+')';
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,-.04,0,Math.PI*2);ctx.fill();
}

export function drawTowerBox(ctx,resolve=imageFor,tool=false) {
  const image=resolve(box);
  if (!image) return false;
  ctx.save();ctx.fillStyle='#29170e70';ctx.beginPath();ctx.moveTo(168,169);
  ctx.lineTo(197,170);ctx.lineTo(202,166);ctx.lineTo(205,167);
  ctx.lineTo(198,171.7);ctx.lineTo(168,170.2);ctx.closePath();ctx.fill();ctx.restore();
  ctx.drawImage(image,168,157,34,14);
  if(tool){
    const {x,y,width}=LID_TOOL;
    ctx.save();ctx.translate(x,y);ctx.rotate(-.06);
    shadow(ctx,.3,.58,width*.52,1,.45);
    ctx.scale(width/14,width/14);
    drawScrewdriver(ctx,0,0,0);
    ctx.restore();
  }
  drawCaseLock(ctx);
  return true;
}

function drawCaseLock(c){
  c.save();c.translate(182.7,162.3);
  const steel=c.createLinearGradient(-2,0,2,.4);
  for(const [x,color] of [[0,'#272323'],[.14,'#777879'],[.32,'#ded1b0'],[.52,'#938d7d'],[.8,'#686767'],[1,'#383335']])
    steel.addColorStop(x,color);
  c.fillStyle='#361e1466';c.beginPath();c.roundRect(-1.78,2.7,4.6,3.5,.5);c.fill();
  c.fillStyle='#43372d';c.fillRect(-.83,-1.7,1.66,3.2);
  c.fillStyle=steel;c.fillRect(-.71,-1.6,1.42,2.9);
  c.fillStyle='#3a3028';c.fillRect(-.25,-1.22,.48,.38);
  c.lineCap='round';
  c.beginPath();c.moveTo(-1.32,3);c.lineTo(-1.32,1.6);
  c.bezierCurveTo(-1.32,-.1,1.32,-.1,1.32,1.6);c.lineTo(1.32,3);
  c.strokeStyle='#2b2322';c.lineWidth=1.03;c.stroke();
  c.strokeStyle=steel;c.lineWidth=.68;c.stroke();
  c.beginPath();c.roundRect(-2.12,2.25,4.24,3.45,.48);
  c.fillStyle=steel;c.fill();c.lineWidth=.23;c.strokeStyle='#332927';c.stroke();
  c.fillStyle='#fbe1b9ad';c.fillRect(-1.82,2.43,3.55,.2);
  c.fillStyle='#322925aa';c.fillRect(-1.8,5.14,3.6,.29);
  for(let i=0;i<58;i++){
    c.fillStyle=i%3?'#3523194a':'#ffe3ad61';
    c.fillRect(-1.92+(i*29%67)*.055,2.68+(i*43%59)*.046,.08+(i%4)*.04,.06);
  }
  for(const x of [-1.6,1.6])for(const y of [2.97,4.94]){
    c.fillStyle='#443933';c.beginPath();c.arc(x,y,.16,0,Math.PI*2);c.fill();
    c.fillStyle='#d2b693';c.fillRect(x-.09,y-.12,.12,.08);
  }
  c.fillStyle='#292423';c.beginPath();c.arc(0,3.56,.43,0,Math.PI*2);c.fill();
  c.fillRect(-.21,3.65,.42,.91);c.restore();
}

// Draw in the lock's own coordinates. The item approaches the aperture
// briefly, then rests beside the lock so the obstruction stays visible.
export function lockTrialPose(item,elapsed){
  const reach=smooth(clamp(elapsed/.43))*(1-smooth(clamp((elapsed-.58)/.41)));
  if(item==='screwdriver'){
    // Anchor the steel tip at the slot. The grip rises slightly on
    // contact, then withdraws, with the shackle remaining in place.
    const angle=.28-.16*reach,width=6.2;
    const tipX=182.7+2.05*(1-reach),tipY=166.1+.5*(1-reach);
    const shaft=6.6*width/14;
    return {itemId:item,width,angle,x:tipX+Math.cos(angle)*shaft,y:tipY+Math.sin(angle)*shaft};
  }
  if(item!=='ruby'&&item!=='bandage')return null;
  const width=item==='ruby'?2.4:4.8;
  return {itemId:item,width,x:182.7+width*.43+3.5*(1-reach),y:165.86+1.25*(1-reach)};
}
export function drawCaseDetail(c,resolve,showGem,focus,playerX,trial=null,elapsed=Infinity,tool=false){
  const sand=resolve('./assets/desert-ladder-foot-v6.webp');
  if(!sand?.naturalWidth||!resolve(box)?.naturalWidth)return;
  const {left,top,scale,cx,cy,zoom}=caseCamera(playerX,focus);
  c.save();c.fillStyle='rgba(21,15,14,.58)';c.fillRect(0,0,480,288);
  c.translate(left,top);c.scale(scale,scale);c.translate(-109,-15);
  c.fillStyle='#b89965';c.fillRect(109,15,262,132);
  c.beginPath();c.rect(110,16,260,130);c.clip();
  c.translate(240,81);c.scale(zoom,zoom);c.translate(-cx,-cy);
  c.drawImage(sand,0,0,480,288);
  drawTowerBox(c,resolve,tool);
  if(showGem&&focus!=='lock')drawRoadrunnerRuby(c,{x:190,y:161,groundY:161},resolve);
  const item=focus==='lock'&&lockTrialPose(trial,elapsed);
  if(item?.itemId==='screwdriver'){
    c.save();c.translate(item.x,item.y);c.rotate(item.angle);
    shadow(c,.03,.32,3.1,.5,.27);
    c.scale(-item.width/14,item.width/14);
    drawScrewdriver(c,0,0,0);
    c.restore();
  }else if(item){
    c.save();c.translate(item.x,item.y);c.rotate(-.14);
    const height=item.width*(trial==='ruby'?.91:.844);
    shadow(c,.22,.32,item.width*.47,height*.4,.32);
    drawExchangeItem(c,{...item,x:0,y:height/2},resolve);
    c.restore();
  }
  c.restore();
}
export function drawRoadrunnerRuby(ctx,ruby,resolve=imageFor) {
  if (!ruby) return false;
  ctx.save();
  if (Number.isFinite(ruby.groundY)) shadow(ctx,ruby.x,ruby.groundY,2.1,.5,.21);
  const width=ruby.width||4.1;
  const painted=jewel(ctx,ruby.x,ruby.y,width,resolve);
  if(painted && ruby.facet){
    // A narrow reflection travels across the crown. Keep its brightest
    // point on the stone, even as the bird turns, bends or hops.
    const phase=Number.isFinite(ruby.time)?(ruby.time%4.8-.38)/.24:0;
    const shine=Math.abs(phase)<1?(1-phase*phase)**2:0;
    const dx=ruby.x-width*.15+phase*shine*.55;
    const dy=ruby.y-width*.64;
    ctx.fillStyle='rgba(255,220,154,'+(.38+.6*shine)+')';
    ctx.fillRect(dx-.47,dy-.45,.94,.9);
    if(shine>.05){
      ctx.fillStyle='rgba(255,211,154,'+.44*shine+')';
      ctx.fillRect(dx-2.6*shine,dy-.23,5.2*shine,.46);
      ctx.fillRect(dx-.24,dy-1.7*shine,.48,3.4*shine);
    }
  }
  ctx.restore();
  return painted;
}

// Ground, hand, and bill all use the same cloth sprite and card design.
// The exchange coordinates are the lower edge of the item, as for the ruby.
export function drawExchangeItem(ctx,object,resolve=imageFor){
  const id=object.itemId??object.kind;
  const [x,y]=object.drawAt??[object.x,object.y];
  if(id==='paperback'||id==='slip'){
    const card=id==='slip',open=!card&&object.bookOpen;
    const image=resolve(card?bookmark:open?openBook:paperback);
    if(!image)return false;
    const grip=object.inBill?1:1-(object.fall??1);
    const side=object.paperSide??1;
    // Land at the same size and lower edge as the loose prop in the scene.
    const w=(card?8:open?16:11)*(1-grip*(open ? .30 : .18));
    const h=(card?5:9)*(1-grip*(open ? .26 : .18));
    ctx.save();
    if(Number.isFinite(object.groundY))shadow(ctx,x,object.groundY,w*.39,h*.13,.16);
    ctx.translate(x,y);
    // The pose atlas is flipped when the bird faces left; the cover itself
    // keeps the same front, gripped by the opposite edge of the spine.
    if(object.mirroredBird)ctx.scale(-1,1);
    ctx.rotate(side*grip*((card ? .19 : .10)+(object.sway??0)));
    ctx.drawImage(image,-w/2+side*w*.36*grip-(open?2*(1-grip):0),-h+h*.44*grip,w,h);
    ctx.restore();
    return true;
  }
  if(id==='key_padlock'){
    ctx.save();ctx.translate(x,y);
    const hanging=object.inBill?1:1-(object.fall??1);
    if(!hanging)shadow(ctx,0,0,5,1.25,.35);
    ctx.scale(.9-.21*hanging,.9-.21*hanging);
    ctx.translate(-hanging,3.6*hanging);
    ctx.rotate(-.38+1.54*hanging);ctx.lineCap='round';
    for(const [width,color] of [[2.15,'#392c24'],[1.35,'#999e99'],[.58,'#e8dfc3']]){
      ctx.strokeStyle=color;ctx.lineWidth=width;
      ctx.beginPath();ctx.arc(-2.8,-2.6,1.62,0,Math.PI*2);ctx.stroke();
      ctx.beginPath();ctx.moveTo(-1.2,-2.6);ctx.lineTo(4.8,-2.6);ctx.lineTo(4.8,-1.1);
      ctx.moveTo(3.1,-2.6);ctx.lineTo(3.1,-1.6);ctx.stroke();
      ctx.translate(-.09,-.14);
    }
    ctx.restore();return true;
  }
  if(id==='ruby')return drawRoadrunnerRuby(ctx,{...object,x,y},resolve);
  if(!['bandage','credit_card','dead_lemming'].includes(id))return false;
  ctx.save();
  if(Number.isFinite(object.groundY))shadow(ctx,x,object.groundY,2.9,.65,.2);
  ctx.translate(x,y);
  if(id==='bandage'){
    const sheet=resolve(CEMETERY_ITEM_ART);
    if(sheet){
      const sw=sheet.naturalWidth/3,sh=sheet.naturalHeight,w=object.width??11,h=w*sh/sw;
      ctx.drawImage(sheet,sw,0,sw,sh,-w/2,-h,w,h);
    }
  }else if(id==='credit_card'){
    const w=object.width??7.6,h=w*.6;
    ctx.rotate(-.15);ctx.fillStyle='#654735';ctx.fillRect(-w/2,-h+.5,w,h);
    ctx.fillStyle='#c9b890';ctx.fillRect(-w/2,-h,w,h);
    ctx.fillStyle='#62503d';ctx.fillRect(-w/2,-h*.77,w,h*.24);
    ctx.fillStyle='#efe1c1';ctx.fillRect(-w*.31,-h*.31,w*.33,.38);
  }else drawStillLemming(ctx,0,0,object.width??9);
  ctx.restore();return true;
}

export function drawRoadrunner(ctx,bird,time=0,reducedMotion=false,resolve=imageFor) {
  if (!usable(bird)) return false;
  const pose=bird.pose || 'idle', lift=bird.lift || 0;
  const flying=pose==='flutter'||pose==='basin_leap';
  const idleClock=reducedMotion ? 0 : (time + (bird.phase || 0)) % 8.7;
  const scratch=pose==='idle' && !bird.carrying && !bird.beakItem && idleClock>7.48 && idleClock<8.33;
  let frame=idleFrames[0];
  if (pose==='run') frame=running[Math.floor((bird.stride || 0)/6.3)%2];
  else if (flying) frame=flight;
  else if (pose==='hop') frame=running[1];
  else if (pose==='offer' && bird.bend>.5) frame=idleFrames[1];
  else if (scratch) frame=idleClock>7.68 && idleClock<8.1 ? idleFrames[2] : idleFrames[1];
  ctx.save();
  ctx.globalAlpha*=bird.opacity ?? 1;
  ctx.translate(bird.x,bird.y);
  if(bird.scale)ctx.scale(bird.scale,bird.scale);
  if (bird.facing==='left') ctx.scale(-1,1);
  if (!flying) shadow(ctx,0,.4,lift ? 3.7 : 4.5,lift ? .7 : 1.05,lift ? .15 : .25);
  ctx.translate(0,-lift);
  if (pose==='offer') ctx.rotate(.055*(bird.bend || 0));
  const cargo=bird.beakItem??(bird.carrying?'ruby':null);
  function drawCargo(x,y){
    if(!cargo)return;
    const w={ruby:4,credit_card:5,bandage:7.2,dead_lemming:6.6}[cargo];
    const left=bird.facing==='left';
    const runSway=!reducedMotion&&pose==='run'?Math.sin((bird.stride||0)/6.3*Math.PI):0;
    drawExchangeItem(ctx,{itemId:cargo,x,y,width:w,inBill:true,bookOpen:bird.bookOpen,
      mirroredBird:left,paperSide:left?-1:1,sway:runSway*(cargo==='slip' ? .08 : .025),
      facet:cargo==='ruby',time:reducedMotion?null:time},resolve);
  }
  const painted=pose==='gesture'?stampGesture(ctx,frame,resolve,bird,drawCargo):
    flying?stampFlight(ctx,resolve):stamp(ctx,frame,resolve);
  if (cargo && pose!=='gesture') {
    const dipped=frame===idleFrames[1];
    const runningFrame=pose==='run'||pose==='hop'&&(cargo==='slip'||cargo==='paperback');
    const x=dipped?11.5:flying?10.4:runningFrame?11.4:9;
    const y=dipped?-3.3:flying?-9.3:runningFrame?-10.4:-12.5;
    drawCargo(x,y);
  }
  // The pupil occupies less than one logical pixel; briefly cover just the
  // eye with the lid colour while standing, without moving the head or feet.
  if (pose!=='gesture' && pose!=='basin_leap' && frame===idleFrames[0] && idleClock>3.21 && idleClock<3.34) {
    ctx.fillStyle='#957244';ctx.fillRect(4.05,-15.25,.82,.42);
  }
  ctx.restore();
  return painted;
}

const lensBuffers=new WeakMap();
function lensBuffer(canvas,width,height) {
  let buffer=lensBuffers.get(canvas);
  if (!buffer || buffer.canvas.width<width || buffer.canvas.height<height) {
    const surface=canvas.ownerDocument?.createElement('canvas') || new OffscreenCanvas(width,height);
    surface.width=width;
    surface.height=height;
    buffer=surface.getContext('2d');
    lensBuffers.set(canvas,buffer);
  }
  return buffer;
}

// Sample the completed world frame before darkening it. The crop uses backing
// pixels; all destination geometry still uses the game's 480 × 288 space.
export function drawBirdThroughOptics(ctx,elapsed,duration,_propImage,feet) {
  if (!usable(feet) || !(elapsed>0 && elapsed<duration)) return false;
  const canvas=ctx.canvas, sx=canvas.width/480, sy=canvas.height/288;
  if (!sx || !sy) return false;
  const strength=smooth(clamp(Math.min(elapsed/.22,(duration-elapsed)/.28)));
  const span=50+12*(1-strength);
  const pw=Math.ceil(span*sx), ph=Math.ceil(span*sy);
  const sample=lensBuffer(canvas,Math.ceil(62*sx),Math.ceil(62*sy));
  const x=Math.round((feet.x-2-span/2)*sx), y=Math.round((feet.y-9-span/2)*sy);
  const left=Math.max(0,x), top=Math.max(0,y);
  const width=Math.min(canvas.width,x+pw)-left, height=Math.min(canvas.height,y+ph)-top;
  if (width<=0 || height<=0) return false;
  // An animal near the screen edge stays centered. Beyond the painting the
  // scope falls into shadow instead of wrapping to unrelated terrain.
  sample.fillStyle='#161611';
  sample.fillRect(0,0,pw,ph);
  sample.drawImage(canvas,left,top,width,height,left-x,top-y,width,height);

  const cx=240, cy=142, radius=101+4*strength;
  ctx.save();
  ctx.globalAlpha*=strength;
  ctx.fillStyle='rgba(12,14,12,.975)';
  ctx.fillRect(0,0,480,288);
  ctx.save();
  ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.clip();
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(sample.canvas,0,0,pw,ph,cx-radius,cy-radius,radius*2,radius*2);
  const glass=ctx.createRadialGradient(cx-2,cy-3,radius*.58,cx,cy,radius);
  glass.addColorStop(0,'rgba(23,31,26,0)');
  glass.addColorStop(.66,'rgba(22,29,24,.16)');
  glass.addColorStop(1,'rgba(12,16,14,.71)');
  ctx.fillStyle=glass;ctx.fillRect(cx-radius,cy-radius,radius*2,radius*2);
  ctx.restore();

  const rim=ctx.createLinearGradient(cx-radius,cy-radius,cx+radius,cy+radius);
  rim.addColorStop(0,'#926f45');rim.addColorStop(.27,'#493b2c');
  rim.addColorStop(.58,'#27251f');rim.addColorStop(1,'#665139');
  ctx.strokeStyle=rim;ctx.lineWidth=2.8;
  ctx.beginPath();ctx.arc(cx,cy,radius+1.2,0,Math.PI*2);ctx.stroke();
  ctx.restore();
  return true;
}
