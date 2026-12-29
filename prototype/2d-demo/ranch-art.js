import {drawCageObject} from './cottage-cage-layout.js';
import {roomWindows} from './ranch-windows.js';
import { paintCharacter } from './character.js';
import {drawRanchWindow} from './ranch-window-art.js';
import {toolOnLid} from './tower-lid.js';
import {drawScrewdriver,drawPaperRoll,paperRollMotion} from './ranch-workbench-art.js';
import {drawBasinContents} from './ranch-basin-art.js';
import {drawBlockhouse} from './blockhouse-art.js';
import {shepherdPresent} from './desert-clock.js';
import { cemeteryShroudAtlas } from './cemetery-art.js';
import { propImage } from './art.js';
import { closetView } from './ranch-closet-story.js';
import {drawCliffHerdMember,drawStillLemming,TUNDRA_LEMMING_FRAMES} from './tundra-art.js';
import {RANCH_WINDMILL_LANDING_LAYOUT} from './ranch-windmill-landing-layout.js';
import {RANCH_DECK_LAYOUT} from './ranch-deck-layout.js';
import {RANCH_PERIMETER_LAYOUT} from './ranch-perimeter-layout.js';
import {yardLensMotion} from './ranch-yard-layout.js';
import {drawSoutheastGate} from './southeast-gate-art.js';
import {drawSoutheastScrub} from './southeast-ranch-art.js';
import {mountainLensMotion,drawHighwayDetails} from './mountain-optics-art.js';
import {drawFrame} from './tower-frame-art.js';
import {drawLanding} from './tower-landing-art.js';
import {drawTowerBox,drawRoadrunnerRuby} from './roadrunner-art.js';
import {TOWER_RUBY_BOX} from './roadrunner-story.js';
import {northBankLensMotion} from './north-bank-art.js';
import {findPath,isBlocked} from './world.js';
import {wallVaultMotion,drawWallVault} from './ranch-wall-motion.js';
import {reservoirPlunge,plungePose,drawPlunge} from './reservoir-plunge-motion.js';
import {drawStrap} from './landing-glass.js';
import {reservoirSwim,swimPose,drawReservoirSwim} from './reservoir-swim-motion.js';
import {reservoirStairs,reservoirStairPose,drawReservoirStairs} from './reservoir-stair-motion.js';

const art = new Map();
function plate(name) {
  if (!art.has(name) && typeof Image !== 'undefined') {
    const image=new Image();
    image.src=new URL(`./assets/${name}-v1.png`,import.meta.url).href;
    art.set(name,image);
  }
  const image=art.get(name);
  return image?.complete && image.naturalWidth ? image : null;
}
export function warmWindmillArt(room) {
  if (room==='windmill' || room==='under_windmill') {
    for (const name of ['ranch-binoculars','ranch-windmill-landing-open','ranch-windmill-landing-planks']) plate(name);
  }
}
export function drawCupboardDetail(c,state,objects,paint,knifeOnly){
  const wall=propImage('./assets/ranch-kitchen-v1.png');
  if(!wall?.naturalWidth)return;
  const shelf=objects.filter(o=>o.visualOptions?.onShelf);
  const knife=knifeOnly&&shelf.find(o=>o.itemId==='knife');
  const [cx,cy]=knife?knife.drawAt:[325,57],zoom=knife?7.5:2.25;
  c.save();
  c.fillStyle='rgba(18,17,13,.56)';c.fillRect(0,0,480,288);
  c.fillStyle='#cfa361';c.fillRect(122,12,236,139);
  c.beginPath();c.rect(123,13,234,137);c.clip();
  c.translate(240,81);c.scale(zoom,zoom);c.translate(-cx,knife?3-cy:-cy);
  c.drawImage(wall,0,0,480,288);
  for(const object of shelf)paint(c,object,state,0);
  c.restore();
}
export function drawRanchProp(c,object,time=0) {
  if(object.kind==='screwdriver'){
    drawScrewdriver(c,object.x,object.y-2,-.48);
    return true;
  }
  if(object.kind==='ranch_snake'){
    drawClosetSnake(c,object.x,object.y,21,object.visualOptions??{tongue:snakeFlick(time)});
    return true;
  }
  const tableware=object.kind==='ranch_tableware'||object.itemId==='knife';
  if (!tableware && object.kind!=='binoculars') return false;
  const {onLanding,underwater,falling}=object.visualOptions??{};
  if(onLanding)drawStrap(c,object.x,object.y);
  const image=tableware?propImage('./assets/ranch-tableware-v1.png'):plate('ranch-binoculars');
  if (image) {
    if(!tableware&&(onLanding||underwater||falling)){
      drawMillGlasses(c,image,object.x,object.y,underwater,falling,time);
    }else{
      const width=tableware?12:13, height=width*image.naturalHeight/image.naturalWidth;
      c.drawImage(image,object.x-width/2,object.y-height,width,height);
    }
  }
  return true;
}

function drawMillGlasses(c,image,x,y,underwater,falling,time){
  const width=14.5,height=width*image.naturalHeight/image.naturalWidth;
  c.save();
  c.translate(x,y);
  if(!falling){
    c.fillStyle=underwater?'rgba(12,31,27,.42)':'rgba(47,28,17,.47)';
    c.beginPath();c.ellipse(.7,-1.25,6.3,1.8,.21,0,Math.PI*2);c.fill();
  }
  c.imageSmoothingEnabled=true;
  c.drawImage(image,-width/2,-height,width,height);
  // The illustration is too small at gameplay scale to resolve its original
  // glass glints. Put the reflected sky back inside the two objective lenses.
  // On the bottom a little refracted light shifts across the glass itself.
  const drift=underwater&&time?Math.sin(time*1.15)*.26:0;
  c.lineCap='round';
  for(const [u,v] of [[.17,.646],[.65,.804]]){
    const cx=(u-.5)*width,cy=(v-1)*height;
    c.beginPath();c.ellipse(cx,cy,2.2,1.8,.66,3.12,4.37);
    c.strokeStyle=underwater?'#a0b7a4':'#d6ac76';c.lineWidth=.56;c.stroke();
    c.beginPath();c.moveTo(cx-.74+drift,cy-.65);
    c.lineTo(cx-.38+drift,cy-.98);
    c.strokeStyle=underwater?'#b8d1c2':'#e5ddbb';c.lineWidth=.86;c.stroke();
  }
  c.restore();
}
function drawClosetSnake(c,x,y,width,pose){
  const image=propImage('./assets/ranch-closet-snake-v1.png');
  if(!image)return;
  const height=width*image.naturalHeight/image.naturalWidth;
  c.save();c.translate(x,y);
  if(pose?.right)c.scale(-1,1);
  c.drawImage(image,-width/2,-height,width,height);
  if(pose?.tongue>.1){
    const lip=-width/2,tip=lip-3*pose.tongue;
    c.beginPath();c.moveTo(lip+.6,1-height);c.lineTo(tip,1-height);
    c.lineTo(tip-.8,.4-height);c.moveTo(tip,1-height);c.lineTo(tip-.8,1.6-height);
    c.lineWidth=.42;c.strokeStyle='#612519';c.stroke();
  }
  c.restore();
}
const snakeFlick=time=>Math.max(0,Math.sin(time*4.2))**8 * (.65+.35*Math.sin(time*34));
export function drawClosetThreshold(c,state,scene,player,time=0){
  const view=closetView(state);
  if(!view.doorOpen)return;
  // A foreshortened timber leaf catches the light on the right jamb.
  // The ring belongs to the door. Keep the opening and the snake clear.
  c.save();
  const wood=c.createLinearGradient(254,0,268,0);
  wood.addColorStop(0,'#361b10');wood.addColorStop(.17,'#ad6935');
  wood.addColorStop(.29,'#7c4120');wood.addColorStop(1,'#391e11');
  c.fillStyle=wood;c.beginPath();c.moveTo(254,98);c.lineTo(267,91);
  c.lineTo(267,164);c.lineTo(254,155);c.closePath();c.fill();
  c.lineWidth=.72;c.strokeStyle='#30190f';c.stroke();
  for(let i=0;i<17;i++){
    const x=254.6+i*.7,y=100+(i*17)%24;
    c.strokeStyle=i%2?'#ffc68226':'#250e0d40';c.lineWidth=.25+i%3*.13;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+.45,y+13,x,153+(i*7)%6);c.stroke();
  }
  c.strokeStyle='#341908';c.lineWidth=.7;
  for(const y of [105,137]){
    c.beginPath();c.moveTo(258,y);c.lineTo(265,y+(y>120?2:-2));
    c.lineTo(265,y+17);c.lineTo(258,y+14);c.closePath();c.stroke();
  }
  c.fillStyle='#251813';c.fillRect(256,122,5,9);
  c.strokeStyle='#b58347';c.lineWidth=1.1;c.beginPath();c.ellipse(258.5,128,2.1,3.5,0,0,Math.PI*2);c.stroke();
  c.fillStyle='#f0c07d';c.fillRect(257.5,123,2,2);
  c.fillStyle='rgba(255,227,160,'+(.58+.37*Math.cos(3*time))+')';c.fillRect(256,126,1,3);
  c.restore();
  if(view.snake!=='atDoor')return;
  // The lintel is above the tallest hat even at the closest walkable point.
  const [x,y]=scene.snakeAt;
  const reach=player?clamp((186-player.y)/25)*clamp((30-Math.abs(player.x-x))/16):0;
  drawClosetSnake(c,x+reach*12,y-reach*15,scene.snakeWidth,{tongue:snakeFlick(time)});
}
export function drawClosetLight(c,state,player,objects){
  const {doorOpen,lit}=closetView(state);
  if(doorOpen)return;
  if(!lit){c.fillStyle='#080706';c.fillRect(0,0,480,288);return;}
  const lantern=state.hasFlag?.('lantern_on') ?? state.flags?.includes?.('lantern_on');
  const near=id=>['closet','inventory'].includes(state.itemLoc?.[id]);
  const source=lantern&&near('lantern')?'lantern':'splinter';
  const dropped=objects.find(object=>object.itemId===source);
  const at=dropped || player;
  const y=at.y-(dropped?4:17);
  const glow=c.createRadialGradient(at.x,y,5,at.x,y,source==='lantern'?161:111);
  glow.addColorStop(0,source==='lantern'?'#e6b66639':'#dad68a2d');
  glow.addColorStop(.36,'#21191258');glow.addColorStop(1,'#0c0806e8');
  c.fillStyle=glow;c.fillRect(0,0,480,288);
  if(source==='splinter'){
    c.save();
    c.globalCompositeOperation='screen';
    const light=c.createRadialGradient(at.x,y,1,at.x,y,27);
    light.addColorStop(0,'#c4eb9440');light.addColorStop(.4,'#a9d78523');light.addColorStop(1,'#8dc87000');
    c.fillStyle=light;c.fillRect(at.x-27,y-27,54,54);
    c.restore();
  }
}
function ellipse(c,x,y,rx,ry,color) {
  c.strokeStyle=color;c.lineWidth=.6;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.stroke();
}
export function drawSwimmer(c,room,player,time,moving=false,costumeAtlas=null,breath=3) {
  const {x,y,face}=player, phase=time*(moving?5:2);
  c.save();
  if (room==='reservoir') {
    const waterline=y+Math.sin(phase)*.6;
    for(let i=0;i<2;i++){
      const age=(time*.7+i/2)%1;
      ellipse(c,x,waterline,7+age*10,1.7+age*3,`rgba(178,203,188,${.42*(1-age)})`);
    }
    c.beginPath();c.rect(x-18,y-20,36,waterline-y+20);c.clip();
    paintCharacter(c,x,waterline+22,'#937957',face,phase,false,
      {airborne:true,time,moving,blend:moving?.6:0,costumeAtlas});
  } else {
    const sign=face==='left'?-1:1;
    c.translate(x,y-4+Math.sin(phase)*.6);
    c.save();c.rotate(sign*(1.07+(player.pitch??0)+.045*Math.sin(phase)));c.globalAlpha=.76;
    paintCharacter(c,0,17,'#837b64',sign===1?'right':'left',phase,false,
      {airborne:true,time,moving,blend:moving?.45:0,costumeAtlas});
    c.restore();c.globalAlpha=.76;
    // Breath is spent by commands, never by elapsed animation time. Keep the
    // last bubble legible in the still pose and at the top of the stroke.
    for(let i=0;i<Math.min(3,breath);i++){
      const bob=Math.sin(time*2+i*1.7),x=sign*(14+i%2*3)+bob,y=-7-i*5+1.3*bob;
      const r=breath===1?2.1:1.55-i*.23;
      ellipse(c,x,y,r,r,breath===1?'#ecbb6d':'#b1dada');
      ellipse(c,x+.25,y+.36,r*.62,r*.62,'#315053');
    }
  }
  c.restore();
}
function drawSubmergedDetails(c,time){
  c.save();
  // Short reflections overhead dissolve at the edges. The bubbles below them
  // drift upwards independently of the swimmer's own trail.
  c.lineCap='round';
  for(let i=0;i<3;i++){
    const phase=time*.55+i*2.3, x=285+i*6+Math.sin(phase)*2, y=78+i*3;
    c.beginPath();c.moveTo(x,y);
    c.bezierCurveTo(x+5,y-2,x+10,y+1.5*Math.cos(phase),x+16-i*2,y-1);
    c.strokeStyle='rgba(158,190,163,.30)';c.lineWidth=.65;c.stroke();
    const rise=(time*.18+i*.34)%1;
    const bx=300+Math.sin(i*2+rise*3)*5,by=101-18*rise;
    c.globalAlpha=Math.sin(Math.PI*rise);
    ellipse(c,bx,by,1.15+rise*.55,1.35+rise*.55,'rgba(173,199,176,.48)');
    c.globalAlpha=1;
  }
  // The flat suspended silt follows the angle of the floor rather than
  // forming an upright cloud in front of the player.
  for(let i=0;i<3;i++){
    const phase=time*.38+i*2.1;
    c.save();c.translate(256+i*8+Math.sin(phase)*2,224-i*2+Math.cos(phase));c.scale(1,.26);
    const haze=c.createRadialGradient(0,0,0,0,0,11+i);
    haze.addColorStop(0,'rgba(171,148,91,.32)');haze.addColorStop(1,'rgba(148,137,89,0)');
    c.fillStyle=haze;c.fillRect(-14,-14,28,28);c.restore();
  }
  c.fillStyle='rgba(161,152,104,.48)';
  for(let i=0;i<13;i++){
    const a=i*2.4+time*.36,r=3+i*.8;
    c.fillRect(265+Math.cos(a)*r,222+Math.sin(a)*r*.36,1.1,.75);
  }
  c.restore();
}
export function drawBottomVisibility(c,player,lit,bottomLight,lantern,time=0) {
  if(!lit){c.fillStyle='#040c0e';c.fillRect(0,0,480,288);return;}
  drawSubmergedDetails(c,time);
  const at=bottomLight||player;
  if(lantern&&bottomLight){
    // A sunk lamp casts a pool across the sediment. A narrow circular
    // beam at its feet hid both the diver and the opposite row of items.
    const x=at.x,y=at.y-8;
    c.save();
    c.translate(x,y);
    c.scale(1,.58);
    const spill=c.createRadialGradient(0,0,5,(240-x)*.72,(161-y)*1.2,294);
    spill.addColorStop(0,'#f5d28a58');
    spill.addColorStop(.16,'#c8964520');
    spill.addColorStop(.49,'#1d413310');
    spill.addColorStop(.65,'#09272c40');
    spill.addColorStop(.84,'#041a20a3');
    spill.addColorStop(1,'#030e13ec');
    c.fillStyle=spill;
    c.fillRect(-x,-y/.58,480,288/.58);
    c.restore();
    return;
  }
  const glow=c.createRadialGradient(at.x,at.y,10,at.x,at.y,136);
  glow.addColorStop(0,lantern?'#e2c98c55':'#ccbf6233');glow.addColorStop(.28,'#1d342d14');
  glow.addColorStop(.68,'#041a20a3');glow.addColorStop(1,'#030e13ec');
  c.fillStyle=glow;c.fillRect(0,0,480,288);
}

const clamp=t=>Math.max(0,Math.min(1,t));
function at(a,b,t){return a+(b-a)*clamp(t);}
const cellarCut=.23;
const rampCut=.5;
const deck={...RANCH_WINDMILL_LANDING_LAYOUT.windmill,footprint:{rx:1.8,ry:1}};
const jumpEdge=[165,92],splashPoint=[66,135];
const climbOut=.23,jumpTime=.53,rippleTime=.52,runSpeed=104;

function lemmingJump(before,after,start,end){
  if(after.visual.effects===false || after.turns<=before.turns || before.itemLoc?.lemming!=='cage'
    || after.itemLoc?.lemming!=='destroyed' || after.itemLoc?.dead_lemming!=='underwater'
    || before.itemLoc.dead_lemming==='underwater')return null;
  let x,y,floor,anchor;
  if(before.itemLoc.cage==='windmill'){
    const cage=before.visual.hotspots?.find(o=>o.id==='cottage:cage');
    const door=before.visual.hotspots?.find(o=>o.id==='cottage:cage-door')?.pointerShape;
    if(!cage)return null;
    x=door?.x??cage.x+7;y=door?.y??cage.y-8;floor=cage.y;anchor=cage.x;
  }else if(['inventory','worn'].includes(before.itemLoc.cage)){
    x=start.x+(start.face==='left'?-12:12)+5;y=start.y-14;floor=start.y;anchor=start.x;
  }else return null;
  const path=findPath(deck,[isBlocked(deck,x,floor)?anchor:x,floor],jumpEdge);
  if(!path.length)return null;
  const distances=[0];
  for(let i=1;i<path.length;i++)
    distances.push(distances[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  const launch=climbOut+distances.at(-1)/runSpeed;
  return {kind:'lemming_jump',duration:launch+jumpTime+rippleTime,from:'windmill',to:'windmill',
    start,end,source:{x,y},path,distances,launch};
}

function walkLeg(scene,from,to){
  const path=findPath(scene,from,to);
  if(!path.length)return null;
  const distances=[0];
  for(let i=1;i<path.length;i++)distances.push(distances[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  return {path,distances,length:distances.at(-1)};
}

function yardRamp(before,after,start,end){
  if(after.visual.effects===false)return null;
  const yard=RANCH_PERIMETER_LAYOUT.front_yard,porch=RANCH_DECK_LAYOUT.front_deck;
  const up=before.room==='front_yard';
  const first=up?walkLeg(yard,start,[115,108]):walkLeg(porch,start,[Math.max(start.x,384),148]);
  const last=up?walkLeg(porch,[316,136],end):walkLeg(yard,[133,113],end);
  if(!first||!last)return null;
  return {kind:'yard_ramp',duration:2.1,from:before.room,to:after.room,start,end,first,last,
    shrouded:before.itemLoc?.shroud==='worn'};
}

const ladderSeconds=.96,fallSeconds=2.25;

function closetMotion(before,after){
  if(after.visual.effects===false||after.turns<=before.turns)return null;
  const player=before.visual.player;
  const mouse=s=>s.visual.hotspots?.find(o=>o.itemId==='lemming');
  const cage=before.visual.hotspots?.find(o=>o.id==='cottage:cage-door')?.pointerShape;
  const source=mouse(before) || cage || {x:player.x+(player.face==='left'?-12:12)+5,y:player.y-14};
  const common={from:'closet',to:'closet',start:source,player};
  if(after.flags?.includes('ranch_snake_gone')&&!before.flags?.includes('ranch_snake_gone'))
    return {...common,kind:'closet_escape',duration:1.85};
  if(before.itemLoc?.lemming!=='closet'&&mouse(after)&&closetView(after).lit)
    return {...common,kind:'closet_release',duration:.62,end:mouse(after)};
  return null;
}
// Keep the narrow doorway visible. Only the pose moves, so skip and restore
// keep the same walkable position and cannot accidentally cross the exit.
export function closetSidestep(m,seconds){
  const {player,start}=m;
  if(player.x<211||player.x>258)return null;
  const to=start.x<239?258:211;
  const phase=clamp(Math.min(seconds/.33,(m.duration-seconds)/.27));
  const move=phase*phase*(3-2*phase);
  return {offsetX:(to-player.x)*move,offsetY:(Math.max(166,player.y)-player.y)*move,
    moving:phase<1,blend:Math.sin(phase*Math.PI),face:phase===1?'up':(to>player.x)===(seconds<.4)?'right':'left'};
}
export function closetAnimalPose(m,t){
  const {start,end}=m,seconds=t*m.duration;
  const mouse=(x,y,dir)=>({x,y,scale:1.08,alpha:1,facing:dir<0?-1:1,stride:Math.sin(seconds*38)});
  if(m.kind==='closet_release'){
    const fall=clamp(t/.53),run=clamp((t-.32)/.68);
    const landX=start.x+(end.x-start.x)*.25;
    const x=start.x+(landX-start.x)*fall+(end.x-landX)*run;
    const y=start.y+(end.y-start.y)*fall*fall-2*Math.sin(Math.PI*fall);
    return {mouse:mouse(x,y,end.x-start.x)};
  }
  const pass=clamp((seconds-.18)/.47),approach=clamp((seconds-.65)/.21);
  const x=start.x+(239-start.x)*pass-4*approach;
  const y=start.y+(155-start.y)*pass-21*approach;
  const dart=Math.sin(Math.PI*clamp((seconds-.70)/.28));
  const retreat=clamp((seconds-1.07)/.78);
  const snake={x:232+dart*3-27*retreat,y:129+dart*6+Math.sin(retreat*12)*1.3,
    tongue:1-retreat,right:seconds<1.06};
  return {mouse:seconds<.86?mouse(x,y,239-start.x):null,snake,
    carried:seconds>=.86?{x:snake.x+(snake.right?6:-6),y:snake.y-1}:null};
}
function drawClosetAnimals(c,m,t){
  const {mouse,snake,carried}=closetAnimalPose(m,t);
  if(mouse)drawCliffHerdMember(c,mouse);
  if(!snake)return;
  c.save();c.beginPath();c.rect(220,98,35,57);c.clip();
  if(carried)drawStillLemming(c,carried.x,carried.y,7);
  drawClosetSnake(c,snake.x,snake.y,17,snake);c.restore();
}

export function ranchMotion(before,after,command) {
  const from=before.room,to=after.room;
  const start=before.visual?.player, end=after.visual?.player;
  if(!start||!end)return null;
  if(before.chapter==='desert')return mountainLensMotion(before,after,command);
  if(before.chapter!=='ranch')return null;
  if(from==='assembly_room'&&to===from)return paperRollMotion(before,after);
  if(from==='closet'&&to===from)return closetMotion(before,after);
  const swim=reservoirSwim(before,after);
  if(swim)return swim;
  // These rooms also share a ramp. A skipped vault must not play a ramp walk.
  if(command==='jump over wall')return wallVaultMotion(before,after,command);
  if(command==='jump in water'&&(from==='south_reservoir'||from==='edge_reservoir'))
    return reservoirPlunge(before,after,command,walkLeg);
  const stairs=reservoirStairs(before,after,command,walkLeg);
  if(stairs)return stairs;
  const lens=northBankLensMotion(before,after,command)??yardLensMotion(before,after,command);
  if(lens)return lens;
  if((from==='front_yard' && to==='front_deck')||(from==='front_deck' && to==='front_yard'))
    return yardRamp(before,after,start,end);
  let kind,duration;
  const cage=to==='reservoir' && after.itemLoc?.cage==='underwater' &&
    ['inventory','windmill'].includes(before.itemLoc?.cage)
    ?{room:before.room,itemLoc:before.itemLoc,flags:before.flags,
      floor:before.visual?.hotspots?.find(o=>o.id==='cottage:cage')?.visualOptions?.art}:null;
  if(from==='under_windmill' && to==='reservoir' && before.counters?.windmill_strain===3 &&
    !before.flags?.includes('binoculars_broken') && after.flags?.includes('binoculars_broken')){
    const landing=RANCH_WINDMILL_LANDING_LAYOUT.windmill.sourceArrivals.under_windmill;
    const shrouded=before.itemLoc?.shroud==='worn';
    return {kind:'fall',from,to,start,end,duration:ladderSeconds+fallSeconds,
      ascent:{kind:'ladder',from,to:'windmill',start,end:landing,duration:ladderSeconds,shrouded},
      collapse:{kind:'fall',from:'windmill',to,start:landing,end,duration:fallSeconds,reaching:false,shrouded,cage}};
  }
  if(from==='windmill' && to==='reservoir'){kind='fall';duration=fallSeconds;}
  else if(from==='windmill' && to===from)return lemmingJump(before,after,start,end);
  else if((from==='hallway'&&to==='icehouse')||(from==='icehouse'&&to==='hallway')){kind='cellar_stairs';duration=2.2;}
  else if((from==='under_windmill'&&to==='windmill')||(from==='windmill'&&to==='under_windmill')){kind='ladder';duration=ladderSeconds;}
  else return null;
  return {kind,duration,from,to,start,end,...(cage?{cage}:{}),reaching:/^(?:take|get) /.test(command),
    shrouded:before.itemLoc?.shroud==='worn'};
}
function returnClimbFrame(m,t){
  const elapsed=clamp(t)*m.duration;
  return elapsed<m.ascent.duration?[m.ascent,elapsed/m.ascent.duration]:
    [m.collapse,(elapsed-m.ascent.duration)/m.collapse.duration];
}
export function ranchMotionRoom(m,t) {
  if(m.kind==='stairs')return reservoirStairPose(m,t).room;
  if(m.kind==='swim')return swimPose(m,t).room;
  if(m.kind==='plunge')return plungePose(m,t).room;
  if(m.kind==='wall_vault')return t<m.cut?m.from:m.to;
  if(m.ascent)return ranchMotionRoom(...returnClimbFrame(m,t));
  if(m.kind==='yard_ramp')return t<rampCut?m.from:m.to;
  if(m.kind==='cellar_stairs')return (m.from==='hallway'?t:1-t)<cellarCut?'hallway':'icehouse';
  if(m.kind==='ladder')return t<.9 ? 'under_windmill' : m.to;
  return m.kind==='fall' && t<.7 ? 'windmill' : m.to;
}
function drawYardRamp(c,m,t,costumeAtlas){
  const first=t<rampCut,leg=first?m.first:m.last;
  const f=first?t/rampCut:(t-rampCut)/(1-rampCut);
  const distance=clamp(f)*leg.length;
  let [x,y]=leg.path.at(-1);
  const i=leg.distances.findIndex(d=>d>distance);
  if(i>0){
    const a=leg.path[i-1],b=leg.path[i],fraction=(distance-leg.distances[i-1])/(leg.distances[i]-leg.distances[i-1]);
    x=at(a[0],b[0],fraction);y=at(a[1],b[1],fraction);
  }
  const walked=distance+(first?0:m.first.length),phase=(m.start.walk||0)+walked/46*Math.PI*2;
  paintCharacter(c,x,y,'#bca071',m.from==='front_yard'?'left':'right',phase,false,
    {moving:true,blend:1,time:t*m.duration,costumeAtlas});
  const fade=clamp(1-Math.abs(t-rampCut)/.06);
  if(fade){c.fillStyle=`rgba(35,31,24,${fade})`;c.fillRect(0,0,480,288);}
}
function drawCellarStairs(c,m,t,costumeAtlas){
  const down=m.from==='hallway',step=down?t:1-t;
  const hall=down?m.start:m.end,cellar=down?m.end:m.start;
  const hallMouth={x:103,y:179},bottom={x:341,y:151},top={x:422,y:104};
  let from,to,progress;
  if(step<cellarCut){from=hall;to=hallMouth;progress=step/cellarCut;}
  else if(step<.78){from=top;to=bottom;progress=(step-cellarCut)/(.78-cellarCut);}
  else{from=bottom;to=cellar;progress=(step-.78)/.22;}
  const x=at(from.x,to.x,progress),y=at(from.y,to.y,progress);
  paintCharacter(c,x,y,'#a58a66',down?'left':'right',t*23,false,{moving:true,blend:.85,time:t*m.duration,costumeAtlas});
  const fade=clamp(1-Math.abs(step-cellarCut)/.075);
  if(fade){c.fillStyle=`rgba(24,22,20,${fade})`;c.fillRect(0,0,480,288);}
}

function drawLemmingJump(c,m,time){
  if(time>=m.launch+jumpTime){
    const f=clamp((time-m.launch-jumpTime)/rippleTime);
    for(let i=0;i<2;i++){
      const ring=(f-i*.23)/(1-i*.23);
      if(ring>=0&&ring<1)ellipse(c,...splashPoint,1+8*ring,.5+2.5*ring,`rgba(222,224,196,${(1-ring)*.84})`);
    }
    return;
  }
  const image=propImage('./assets/tundra-props-v1.png');
  if(!image)return;
  let x,y,angle=0,scale=1,stride=0,right=false;
  if(time<climbOut){
    const f=clamp(time/climbOut);
    x=at(m.source.x,m.path[0][0],f);y=at(m.source.y,m.path[0][1],f*f);
  }else if(time<m.launch){
    const distance=(time-climbOut)*runSpeed;
    const i=m.distances.findIndex(d=>d>distance),a=m.path[i-1],b=m.path[i];
    const f=(distance-m.distances[i-1])/(m.distances[i]-m.distances[i-1]);
    x=at(a[0],b[0],f);y=at(a[1],b[1],f);right=b[0]>a[0];stride=Math.sin(time*29);
  }else{
    const f=clamp((time-m.launch)/jumpTime);
    x=at(jumpEdge[0],splashPoint[0],f);
    y=at(jumpEdge[1],splashPoint[1],f*f)-12*Math.sin(f*Math.PI);
    angle=at(.24,-.75,f);scale=at(1,.58,f);
  }
  const [sx,sy,sw,sh]=TUNDRA_LEMMING_FRAMES[0].source;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(right?-scale:scale,scale);
  const w=9.2-stride*.6,h=6.7+stride*.25;
  c.drawImage(image,sx,sy,sw,sh,-w/2,-h-Math.max(0,stride)*.7,w,h);c.restore();
}

export function drawRanchMotion(c,m,t,state,paint) {
  if(m.kind==='paper_roll')return drawPaperRoll(c,m,t);
  if(m.kind==='closet_release'||m.kind==='closet_escape')return drawClosetAnimals(c,m,t);
  if(m.ascent)return drawRanchMotion(c,...returnClimbFrame(m,t));
  const {start,end}=m;
  const costumeAtlas=m.shrouded?cemeteryShroudAtlas():null;
  c.save();
  if(m.kind==='stairs'){
    drawReservoirStairs(c,m,t,costumeAtlas,drawSwimmer);
  }else if(m.kind==='swim'){
    drawReservoirSwim(c,m,t,costumeAtlas,drawSwimmer);
  }else if(m.kind==='plunge'){
    drawPlunge(c,m,t,costumeAtlas,drawSwimmer);
  }else if(m.kind==='wall_vault'){
    drawWallVault(c,m,t,costumeAtlas);
  }else if(m.kind==='cellar_stairs'){
    drawCellarStairs(c,m,t,costumeAtlas);
  }else if(m.kind==='yard_ramp'){
    drawYardRamp(c,m,t,costumeAtlas);
  }else if(m.kind==='lemming_jump'){
    drawLemmingJump(c,m,t*m.duration);
  }else if(m.kind==='focus'){
    const image=propImage(m.plateURL);
    if(image){
      c.fillStyle='#0c1211';c.fillRect(0,0,480,288);
      c.beginPath();c.arc(185,140,91,0,2*Math.PI);c.moveTo(295+91,140);c.arc(295,140,91,0,2*Math.PI);c.clip();
      const finalZoom=m.zoom??2.2,zoom=m.still?finalZoom:finalZoom-(m.zoomTravel??.4)*(1-clamp(t/.32));
      c.translate(240,143);c.scale(zoom,zoom);
      const [cx,cy]=m.focusAt;
      c.drawImage(image,-cx,-cy,480,288);
      if(m.from==='tower_landing'){
        c.save();c.translate(-cx,-cy);drawLanding(c,state,m.still?0:t*m.duration);c.restore();
      }else if(m.from==='base_of_tower'){
        c.save();c.translate(-cx,-cy);drawFrame(c,m.still?0:t*m.duration);
        if(['box','padlock','ruby'].includes(m.target)){
          drawTowerBox(c,propImage,toolOnLid(state));
          if(state.itemLoc.ruby===TOWER_RUBY_BOX)drawRoadrunnerRuby(c,{x:190,y:161,groundY:161},propImage);
        }
        c.restore();
      }else if(m.from==='desert_blockhouse'){
        c.save();c.translate(-cx,-cy);
        drawBlockhouse(c,propImage,-1,m.still?0:t*m.duration,null,shepherdPresent(state));
        drawHighwayDetails(c,m.from);
        c.restore();
      }else if(m.target==='tower'||m.target==='lines'||m.target==='path'){
        c.save();c.translate(-cx,-cy);drawHighwayDetails(c,m.from,m.target);c.restore();
      }
      if(roomWindows[m.from]){
        c.save();c.translate(-cx,-cy);
        drawRanchWindow(c,m.from);
        if(m.from==='bathroom'&&state&&paint)drawBasinContents(c,state,paint);
        c.restore();
      }
      for(const url of m.overlays??[]){
        const overlay=propImage(url);
        if(overlay)c.drawImage(overlay,-cx,-cy,480,288);
      }
      if(m.from==='se_ranch'||m.from==='se_yard'){
        c.translate(-cx,-cy);
        if(m.from==='se_ranch')drawSoutheastScrub(c,propImage);
        if(m.gateClosed)drawSoutheastGate(c,m.from,1,propImage);
      }
    }
  }else if(m.kind==='ladder'){
    if(t<.9){
      const up=m.to==='windmill',height=up?t/.9:1-t/.9;
      paintCharacter(c,at(269,278,height),at(165,79,height),'#a58a66','up',height*19,false,
        {airborne:true,moving:true,blend:1,time:t,costumeAtlas});
    }else paintCharacter(c,end.x,end.y,'#bca071',end.face,0,false,{costumeAtlas});
  }else if(t<.7){
    const open=plate('ranch-windmill-landing-open'),planks=plate('ranch-windmill-landing-planks');
    const drop=clamp((t-.22)/.44), hingeAngle=Math.atan2(-19,130);
    if(open&&planks){
      c.drawImage(open,0,0,480,288);
      c.save();c.translate(159,83);c.rotate(hingeAngle);
      c.scale(1,Math.cos(drop*Math.PI*.47));c.rotate(-hingeAngle);c.translate(-159,-83);
      c.drawImage(planks,0,0,480,288);c.restore();
    }
    const reach=clamp(t/.23), fall=clamp((t-.31)/.36);
    const edge=m.reaching?Math.min(185,start.x):start.x;
    // The visible bank curves sharply left below the tower. Both trajectories
    // clear the concrete rim before cutting to the water-level splash.
    c.save();c.translate(at(at(start.x,edge,reach),42,fall),
      at(start.y,181,fall*fall)-7*Math.sin(fall*Math.PI));
    c.rotate(-fall*.96);
    paintCharacter(c,0,0,'#bca071','left',0,false,{airborne:true,action:m.reaching?'pickup':'idle',actionProgress:.5*reach,costumeAtlas});c.restore();
    if(m.cage){
      const from=m.cage.floor??{x:at(start.x,edge,reach)+10,y:start.y-12};
      const drop=clamp((t-(m.cage.floor ? .24 : .34))/.35);
      c.save();
      c.translate(at(from.x,26,drop),at(from.y,212,drop*drop)-10*Math.sin(drop*Math.PI));
      c.rotate(drop*3.7);
      drawCageObject(c,{kind:'cottage_cage',visualOptions:{art:{x:0,y:0,width:16,height:17},onWall:true}},
        m.cage,t,false,propImage);
      c.restore();
    }
    const slip=clamp((t-.25)/.40);
    c.save();c.translate(at(174,34,slip),at(112,179,slip*slip));c.rotate(-slip*2.6);
    drawStrap(c,0,0,slip);
    drawRanchProp(c,{kind:'binoculars',x:0,y:0,visualOptions:{falling:true}});c.restore();
  }else{
    const splash=clamp((t-.7)/.3);
    if(splash>.38)drawSwimmer(c,'reservoir',end,splash,false,costumeAtlas);
    for(let i=0;i<3;i++)ellipse(c,end.x,end.y,4+splash*(16+i*6),1+splash*(3+i),
      `rgba(222,225,204,${(1-splash)*.8})`);
    for(let i=0;i<12;i++){
      const dx=(i-5.5)*3,up=(9+(i*7)%17)*4*splash*(1-splash);
      c.fillStyle=`rgba(206,222,210,${1-splash})`;c.fillRect(end.x+dx*splash,end.y-up,1,1.7);
    }
  }
  c.restore();
}
