import {trailFocus} from './mountain-optics.js';
import {DESERT_ARRIVAL_LAYOUT} from './desert-arrival-layout.js';
import {TOWER_ENDING} from './tower-ladder.js';
import {DESERT_ENDING} from './desert-clock.js';
import {westFramePlate} from './west-frame-art.js';
import {TOWER_RUBY_BOX} from './roadrunner-story.js';

// Follow each painted shoulder. The last value scales the height and
// crossbar of a post as the road approaches the foreground.
const southPosts=[.08,.11,.15,.21,.30,.45,.68,1].map(d=>[d*76,d*35,d]);
const westernPosts={
  desert_blockhouse:[[407,115,.16],[402,117,.23],[395,119,.33],[386,122,.46],
    [374,125,.65],[359,131,.92],[338,140,1.38]],
  tower_desert_crossroads:[[437,72,.13],[424,76,.19],[408,80,.28],[391,85,.39],
    [370,91,.56],[349,97,.79],[327,104,1.04],[302,112,1.29]],
  sw_of_tower:[[445,75,.12],[442,78,.16],[436,83,.23],[425,90,.36],
    [406,99,.56],[378,110,.78],[343,121,1.08],[301,134,1.45]],
  tower_southwest_road:[[451,78,.12],[443,81,.18],[431,85,.25],[416,91,.38],
    [395,99,.53],[365,109,.77],[327,122,1.08],[278,139,1.47]],
};
function drawPoles(c,room){
  c.save();
  if(!westernPosts[room])c.translate(room==='south_of_tower'?240:156.6,104);
  let prev;
  for(const [x,y,depth] of westernPosts[room]??southPosts){
    const top=y-depth*12;
    c.globalAlpha=Math.min(1,.25+.75*depth);
    if(prev){
      const [px,py,previousDepth]=prev;
      c.strokeStyle='#3c3435';
      c.lineWidth=.19+.26*depth;
      for(const offset of [-1.35,1.35]){
        c.beginPath();c.moveTo(px+offset*previousDepth,py);
        c.quadraticCurveTo((px+x)/2+offset*depth,(py+top)/2+Math.abs(x-px)*.17,x+offset*depth,top);
        c.stroke();
      }
    }
    c.save();c.translate(x,y);c.scale(depth,depth);
    c.fillStyle='#362e334d';c.beginPath();c.ellipse(-2.4,.2,4,.83,-.1,0,Math.PI*2);c.fill();
    c.fillStyle='#493c37';c.fillRect(-.72,-12.7,1.44,13);
    c.fillStyle='#8f725b';c.fillRect(.1,-12.7,.5,12.5);
    c.fillStyle='#d1a47788';c.fillRect(.43,-10.7,.14,4.3);c.fillRect(.28,-5.7,.16,3.8);
    c.fillStyle='#2a242580';c.fillRect(-.52,-9.2,.18,6.4);c.fillRect(-.7,-11.3,1.25,.36);
    for(const [offset,height] of [[-1,.28],[-.25,.52],[.38,.2],[.86,.39]]){
      c.fillStyle=offset>0?'#97816b':'#61504a';
      c.fillRect(offset-.42,-height,.85,height+.25);
    }
    c.fillStyle='#3d3736';c.fillRect(-2.2,-12,4.4,.73);
    for(const offset of [-1.35,1.35]){
      c.fillStyle='#514a43';c.fillRect(offset-.33,-12.75,.66,1);
      c.fillStyle='#c2b294';c.fillRect(offset-.19,-12.8,.45,.32);
    }
    c.restore();
    prev=[x,top,depth];
  }
  c.restore();
}

// Light the painted cabins and steel without drawing a second tower.
function lightSteel(c,room){
  const [x,y]=views[room].tower;
  c.save();
  c.translate(x,y);
  const scale=views[room].steelScale;
  c.scale(scale,Math.abs(scale));
  const beam=c.createLinearGradient(-85,37,0,-22);
  beam.addColorStop(0,'#ffe3af00');beam.addColorStop(.6,'#ffe3af12');beam.addColorStop(1,'#ffedc562');
  c.fillStyle=beam;
  c.beginPath();c.moveTo(-92,36);c.lineTo(-88,37);c.lineTo(2,-18);c.lineTo(-4,-30);c.closePath();c.fill();
  const glow=c.createRadialGradient(-4,-26,0,-4,-26,15);
  glow.addColorStop(0,'#fffce7f5');glow.addColorStop(.19,'#ffe6a49c');glow.addColorStop(1,'#ffdaad00');
  c.fillStyle=glow;c.fillRect(-19,-41,30,30);
  c.strokeStyle='#fff5cbad';c.lineWidth=.48;
  c.beginPath();c.moveTo(-6,-25);c.lineTo(-8,-10);c.moveTo(-7,-23);c.lineTo(4,-23);c.stroke();
  c.restore();
}

// The posts on the near shoulder stop at the dirt trail. Let the last
// span sag to the ground there and keep its clamp visible through the lens.
function drawJunctionLines(c){
  const tops=[[9,80],[16,85],[24,92],[35,99],[47,106],[64,116],[94,136]];
  c.save();
  c.lineCap='round';
  for(let i=1;i<tops.length;i++){
    const [a,b]=tops[i-1],[x,y]=tops[i],gap=x-a;
    c.beginPath();c.moveTo(a,b);c.quadraticCurveTo((a+x)/2,(b+y)/2+gap*.27,x,y);
    c.strokeStyle='#382929df';c.lineWidth=.16+gap*.017;c.stroke();
  }
  c.beginPath();c.moveTo(95,136);c.bezierCurveTo(97,151,106,158,120,161);
  c.lineWidth=.65;c.stroke();
  c.strokeStyle='#493731';c.lineWidth=.48;
  for(const y of [135.25,136.45]){
    c.beginPath();c.moveTo(91.7,y);c.quadraticCurveTo(94,y+1,96.2,y-.1);c.stroke();
  }
  c.fillStyle='#51443c';c.fillRect(95,135,1.08,2.1);
  c.fillStyle='#dfb47c';c.fillRect(95,135,.78,.32);
  c.strokeStyle='#f7c997a8';c.lineWidth=.16;
  c.beginPath();c.moveTo(92,135);c.lineTo(94,135.3);c.stroke();
  c.restore();
}

// Fixed surface detail never consumes the random draw that selects an exit.
const grains=Array.from({length:94},(_,i)=>{
  const x=i*41%103-51,edge=i%3!==0;
  const width=5-x*.021+Math.sin(x*.14)*1.35;
  const y=Math.sin(i*21.2)*(edge?width+1.4:width*.7);
  return {x,y,edge,size:.28+Math.abs(Math.sin(i*13.5))*.84};
});
function paintGravel(c,rocky){
  for(let i=-8;i<=8;i++){
    const y=1.6*Math.sin(i*4.3);
    const x=i*5.6,w=5.3-i*.24+Math.cos(i*.82);
    c.save();c.translate(x,y);c.scale(14,w*1.45);
    const wash=c.createRadialGradient(0,0,.18,0,0,1);
    wash.addColorStop(0,rocky?'#ebc39d3d':'#dbb48938');wash.addColorStop(1,'#edc99d00');
    c.globalAlpha=1-(i/9)**2;c.fillStyle=wash;c.fillRect(-1,-1,2,2);
    c.restore();
  }
  for(const {x,y,edge,size} of grains){
    c.globalAlpha=(edge ? .48 : .21)*(1-Math.abs(x)/52);
    c.fillStyle='#573e39';c.fillRect(x,y,size*1.56,size*.7);
    c.fillStyle='#ffdfaf';c.fillRect(x+size*.42,y-size*.34,size,size*.37);
  }
}

const paths=new Map();
function drawWornPath(c,room){
  const rocky=room==='junction_western_desert';
  const surface=rocky?'rock':'sand';
  c.save();
  if(typeof OffscreenCanvas==='function'){
    if(!paths.has(surface)){
      const tile=new OffscreenCanvas(480,112),brush=tile.getContext('2d');
      brush.scale(4,4);brush.translate(60,14);paintGravel(brush,rocky);
      paths.set(surface,tile);
    }
    c.drawImage(paths.get(surface),-60,-14,120,28);
  }else paintGravel(c,rocky);
  c.restore();
}

// Scuffed gravel turns away from the asphalt and passes above the sage.
// The opposite shoulder picks it up in the next view.
const shoulders={
  south_of_tower:[[18,170,-.05,1.48],[94,162,-.14,1.6],[164,158,.07,1.2]],
  sw_of_tower:[[302,173,-.09,1.25],[368,165,-.06,1.38],[451,164,.02,1.65]],
};

// Loose scree on the lower fan. Delayed stones follow the same slope but
// lose height on each bounce. Render-only, including when a page is skipped.
export function screePose(age,index){
  const elapsed=age-index*.048;
  if(elapsed<0 || elapsed>=1.25 || !Number.isFinite(elapsed))return null;
  const u=Math.min(1,elapsed/.91),phase=u*3%1;
  const bounce=4*phase*(1-phase)*(1-u)*4;
  const distance=u*u*(3-2*u);
  const x=324+(index%3)*4-(27+index*1.4)*distance;
  const ground=158+index*2.2+(33-index*.85)*distance;
  return {x,ground,y:ground-bounce,alpha:Math.min(1,(1.25-elapsed)/.34)};
}

export function drawLooseScree(c,age){
  c.save();
  for(let i=0;i<7;i++){
    const p=screePose(age,i);
    if(!p)continue;
    const {x,y,ground,alpha}=p;
    c.globalAlpha=alpha;
    const size=i%3===1?2.15:1.25;
    c.fillStyle='#49323680';c.fillRect(x-size,ground,size*2,.65);
    const ridge=x+size*.45*Math.cos(i+(ground-158)*.52);
    c.fillStyle='#503a40';c.beginPath();
    c.moveTo(x-size,y-.25);c.lineTo(ridge-size*.36,y-size*1.38);
    c.lineTo(ridge+size*.46,y-size);c.lineTo(x+size,y);c.closePath();c.fill();
    c.fillStyle='#edb381';c.beginPath();
    c.moveTo(x-size,y-.25);c.lineTo(ridge-size*.36,y-size*1.38);
    c.lineTo(ridge+size*.46,y-size);c.closePath();c.fill();
    if(ground-y<.75){
      const dust=c.createRadialGradient(x,ground,0,x,ground,5);
      dust.addColorStop(0,'#eab58678');dust.addColorStop(1,'#f3c5a000');
      c.fillStyle=dust;c.fillRect(x-5,ground-5,10,10);
    }
  }
  c.restore();
}

export function drawHighwayDetails(c,room,target){
  if(!target||target==='path'){
    const strips=shoulders[room]??(views[room]?.path?[[204,195,room==='junction_western_desert' ? .32 : -.34,1]]:[]);
    for(const [x,y,angle,width] of strips){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(width,1);
      drawWornPath(c,room);c.restore();
    }
  }
  if(room==='nw_of_tower'&&(!target||target==='lines'))drawJunctionLines(c);
  if(views[room]?.poles&&(!target||target==='lines'))drawPoles(c,room);
  if(target&&target!=='tower')return;
  if(room==='base_of_tower'||!views[room]?.tower)return;
  if(views[room].steelScale)return lightSteel(c,room);
  c.save();
  if(room==='south_of_tower'){c.translate(240,103.6);c.scale(1.86,1.97);}
  else if(room==='tower_south_highway'){c.translate(156.6,103.4);c.scale(1,1.23);}
  else if(room==='tower_far_south_highway')c.translate(240,99.5);
  else if(views[room].truss){
    const [x,foot,sx,sy]=views[room].truss;
    c.translate(x,foot);c.scale(sx,sy);
  }
  else c.translate(24.6,102.2);
  if(room!=='desert_blockhouse'){
    const beam=c.createLinearGradient(-19,0,0,-5);
    beam.addColorStop(0,'#ced8ed00');beam.addColorStop(.56,'#e4e7f530');beam.addColorStop(1,'#fff8dc8a');
    c.fillStyle=beam;
    c.beginPath();c.moveTo(-21,.1);c.lineTo(-21,-.45);c.lineTo(.52,-6.55);c.lineTo(.42,-3.25);c.closePath();c.fill();
  }
  c.strokeStyle='#564f60';c.lineWidth=.12;
  for(let i=0;i<4;i++){
    const y=-i*1.4,b=1.15-.16*i,t=b-.16;
    c.beginPath();c.moveTo(-b,y);c.lineTo(b,y);c.lineTo(-t,y-1.4);c.moveTo(-b,y);c.lineTo(t,y-1.4);c.stroke();
  }
  c.beginPath();c.moveTo(-1.15,0);c.lineTo(-.51,-5.6);c.lineTo(.51,-5.6);c.lineTo(1.15,0);c.stroke();
  if(views[room].truss){
    // At this distance the painted silhouette is only six pixels tall.
    // Separate the receding legs, ladder, guy wires and gallery in the lens.
    c.strokeStyle='#49435990';c.lineWidth=.065;
    c.beginPath();
    for(const sign of [-1,1]){
      c.moveTo(.35*sign,-5.6);c.lineTo(.7*sign,-.1);
      c.moveTo(.52*sign,-4.9);c.lineTo(3.75*sign,.14);
      c.moveTo(.72*sign,-3.1);c.lineTo(2.4*sign,.12);
    }
    for(let i=0;i<15;i++){
      const y=-.24-i*.35;
      c.moveTo(.31,y);c.lineTo(.63,y);
    }
    c.moveTo(.31,0);c.lineTo(.31,-5.6);c.stroke();
    c.fillStyle='#443f50';c.fillRect(-1.06,-5.6,2.12,.13);
    c.beginPath();c.moveTo(-1,-6.32);c.lineTo(0,-6.59);c.lineTo(1,-6.32);c.fill();
    c.fillStyle='#62596999';c.fillRect(-1.35,-.07,2.7,.12);
  }
  c.fillStyle='#524859';c.fillRect(-.9,-6.32,1.8,.78);
  c.fillStyle='#fff4dd';c.fillRect(-.9,-6.27,.52,.64);c.fillRect(-.96,-5.6,1.1,.14);
  c.strokeStyle='#efdece';c.beginPath();c.moveTo(-.51,-5.5);c.lineTo(-.96,-1.6);c.stroke();
  const glow=c.createRadialGradient(-.67,-5.8,.1,-.67,-5.8,2.52);
  glow.addColorStop(0,'#fff4ddbf');glow.addColorStop(1,'#ffe8cd00');
  c.fillStyle=glow;c.fillRect(-3.2,-8.4,5.1,5.3);
  c.restore();
}

const views = {
  desert_blockhouse:{blockhouse:[121,125],searchlight:[161,75],road:[257,174],lines:[338,132],poles:true,
    tower:[405,109],truss:[405,114.8,1.53,1.65],towerZoom:9,mountains:[284,106]},
  highway_western_desert:{tower:[354.5,98],truss:[354.5,103,1.36,1.48],towerZoom:8.5,
    mountains:[428,99],path:[204,195]},
  junction_western_desert:{tower:[283.5,101.5],truss:[283.5,107.7,2,1.78],towerZoom:8,
    mountains:[410,101],path:[204,195]},
  tower_crossroads_highway:{tower:[291.1,102],truss:[291.1,108.6,2.38,1.84],towerZoom:7.2,
    mountains:[407,101],road:[273,201]},
  tower_desert_crossroads:{tower:[428,64],truss:[428,68,1.15,1.17],towerZoom:9,mountains:[322,69],
    'dirt road':[146,119],'southwest road':[132,179],'southeast road':[319,171],lines:[302,102],poles:true},
  tower_southern_desert:{tower:[424,67.5],mountains:[335,69],'dirt road':[332,181],towerZoom:9,truss:[424,72,1.03,1.47]},
  tower_southwest_desert:{tower:[326.65,79.85],mountains:[415,84],towerZoom:9,truss:[326.65,84.2,1.32,1.32]},
  sw_of_tower:{tower:[422,62],mountains:[355,67],trail:[216,131],road:[167,181],lines:[301,121],towerZoom:8,steelScale:.16,poles:true},
  tower_southwest_road:{tower:[430,68],mountains:[386,70],road:[188,187],lines:[278,129],towerZoom:8,steelScale:.15,poles:true},
  west_of_tower:{tower:[440,66],mountains:[67,65],trail:[176,231],towerZoom:6.7,steelScale:.22},
  nw_of_tower:{tower:[385,65],mountains:[299,70],trail:[149,193],road:[142,148],lines:[94,140],towerZoom:7.1,steelScale:.19},
  tower_nw_road:{tower:[370.5,79],mountains:[424,82],road:[173,168],lines:[237,125],towerZoom:8,steelScale:.13},
  north_of_tower:{tower:[265,89],mountains:[40,92],towerZoom:4.1,steelScale:-.47},
  ne_of_tower:{tower:[370,109],mountains:[44,132],towerZoom:2.05,steelScale:1},
  east_of_tower:{tower:[71.6,110],mountains:[440,105],towerZoom:11,truss:[71.6,113.2,1,1]},
  tower_eastern_desert:{tower:[164.5,84],mountains:[428,80],towerZoom:11,truss:[164.5,87,1,1]},
  tower_landing:{ropes:[96,93],searchlight:[173,85]},
  base_of_tower:{tower:[90,77],ropes:[58,67],lines:[109,198],ladder:[118,91],
    box:[185,164],padlock:[182.7,165.6],ruby:[190,159.7]},
  southern_foothills: {mountains:[369,64],foothills:[390,143],tower:[24,141],truss:[24,144,1,1]},
  ranch_foothills: {mountains:[202,77], foothills:[267,97]},
  tower_eastern_foothills: {mountains:[412,60], foothills:[399,129]},
  highway_eastern_desert: {mountains:[433,99],tower:[79,99],truss:[79,103,1,1.2]},
  southern_dirt_road: {mountains:[437,98],road:[84,143],tower:[25,99]},
  south_of_tower:{tower:[240,97],mountains:[392,98],road:[281,229],lines:[310,130],poles:true},
  tower_south_highway:{tower:[156.6,99],mountains:[389,98],road:[146,230],lines:[227,130],poles:true},
  tower_far_south_highway:{tower:[240,96],mountains:[391,94],road:[135,133],trail:[342,174],'south road':[274,220],lines:[318,132]},
};

const westDetails={
  framework:{focusAt:[200,79],zoom:1.29,zoomTravel:.08},
  barrel:{focusAt:[239,107],zoom:1.68},
};

export function mountainLensMotion(before,after,command) {
  const view = views[before.room];
  // Both clocks print the final observation before ending the visit,
  // but the turn counter still shows the last playable instant.
  const lastView=!before.dead&&after.dead&&((before.room==='tower_landing'&&after.flags?.includes(TOWER_ENDING))
    ||after.flags?.includes(DESERT_ENDING));
  if (!view || before.room !== after.room || !(after.turns > before.turns||lastView)) return null;
  const target = /^look at (.+) through binoculars$/.exec(command)?.[1];
  const detail=before.room==='west_of_tower'&&Object.hasOwn(westDetails,target)?westDetails[target]:null;
  if ((!detail&&!Array.isArray(view[target]))||!['inventory','worn'].includes(after.itemLoc?.binoculars))return null;
  if(target==='ruby'&&after.itemLoc.ruby!==TOWER_RUBY_BOX)return null;
  const focus = trailFocus(before.room,target);
  if (after.counters?.binoculars_shore_target !== focus) return null;
  const retained = before.counters?.binoculars_shore_target === focus &&
    !before.flags?.includes('binoculars_focused_on_roadrunner');
  return {
    kind:'focus', from:before.room, to:after.room, start:before.visual.player, end:after.visual.player,
    target, plateURL:detail?westFramePlate:DESERT_ARRIVAL_LAYOUT[before.room].image,
    zoomTravel:detail?.zoomTravel??.4,
    focusAt:detail?.focusAt??view[target], zoom:detail?detail.zoom:before.room==='base_of_tower'
      ?({tower:3.1,ropes:4.2,lines:4.4,ladder:3.8,box:7,padlock:23,ruby:16})[target]
      :({mountains:4.6,foothills:3.8,road:3.2,'dirt road':3.2,tower:view.towerZoom??7.6,trail:3.4,path:3.5,
        'south road':3.1,'southeast road':3.1,'southwest road':3.1,lines:5.8,ropes:3.2,
        blockhouse:2.1,searchlight:before.room==='desert_blockhouse'?4.4:2.7})[target],
    duration:2.25, still:retained || after.visual.effects === false,
  };
}
