import {trailFocus} from './mountain-optics.js';
import {DESERT_ARRIVAL_LAYOUT} from './desert-arrival-layout.js';
import {TOWER_ENDING} from './tower-ladder.js';
import {TOWER_RUBY_BOX} from './roadrunner-story.js';

// On the last two stretches the posts recede towards the same vanishing
// point as the tarmac. Keep the silhouettes and cables in the lens too.
function drawPoles(c,room){
  const [vx,vy]=room==='south_of_tower'?[240,104]:[156.6,104];
  c.save();
  c.translate(vx,vy);
  let prev;
  for(const depth of [.08,.11,.15,.21,.30,.45,.68,1]){
    const x=depth*76, y=depth*35, top=y-depth*12;
    c.globalAlpha=.25+.75*depth;
    if(prev){
      const [px,py]=prev;
      c.strokeStyle='#3c3435';
      c.lineWidth=.19+.26*depth;
      for(const offset of [-1.35,1.35]){
        c.beginPath();c.moveTo(px+offset*px/76,py);
        c.quadraticCurveTo((px+x)/2+offset*depth,(py+top)/2+(x-px)*.17,x+offset*depth,top);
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
    prev=[x,top];
  }
  c.restore();
}

export function drawHighwayDetails(c,room,target){
  if(views[room]?.poles&&(!target||target==='lines'))drawPoles(c,room);
  if(target&&target!=='tower')return;
  if(room==='base_of_tower'||!views[room]?.tower)return;
  c.save();
  if(room==='south_of_tower'){c.translate(240,103.6);c.scale(1.86,1.97);}
  else if(room==='tower_south_highway'){c.translate(156.6,103.4);c.scale(1,1.23);}
  else if(room==='tower_far_south_highway')c.translate(240,99.5);
  else c.translate(24.6,102.2);
  const beam=c.createLinearGradient(-19,0,0,-5);
  beam.addColorStop(0,'#ced8ed00');beam.addColorStop(.56,'#e4e7f530');beam.addColorStop(1,'#fff8dc8a');
  c.fillStyle=beam;
  c.beginPath();c.moveTo(-21,.1);c.lineTo(-21,-.45);c.lineTo(.52,-6.55);c.lineTo(.42,-3.25);c.closePath();c.fill();
  c.strokeStyle='#564f60';c.lineWidth=.12;
  for(let i=0;i<4;i++){
    const y=-i*1.4,b=1.15-.16*i,t=b-.16;
    c.beginPath();c.moveTo(-b,y);c.lineTo(b,y);c.lineTo(-t,y-1.4);c.moveTo(-b,y);c.lineTo(t,y-1.4);c.stroke();
  }
  c.beginPath();c.moveTo(-1.15,0);c.lineTo(-.51,-5.6);c.lineTo(.51,-5.6);c.lineTo(1.15,0);c.stroke();
  c.fillStyle='#524859';c.fillRect(-.9,-6.32,1.8,.78);
  c.fillStyle='#fff4dd';c.fillRect(-.9,-6.27,.52,.64);c.fillRect(-.96,-5.6,1.1,.14);
  c.strokeStyle='#efdece';c.beginPath();c.moveTo(-.51,-5.5);c.lineTo(-.96,-1.6);c.stroke();
  const glow=c.createRadialGradient(-.67,-5.8,.1,-.67,-5.8,2.52);
  glow.addColorStop(0,'#fff4ddbf');glow.addColorStop(1,'#ffe8cd00');
  c.fillStyle=glow;c.fillRect(-3.2,-8.4,5.1,5.3);
  c.restore();
}

const views = {
  tower_landing:{ropes:[96,93],searchlight:[173,85]},
  base_of_tower:{tower:[90,77],ropes:[58,67],lines:[109,198],ladder:[118,91],
    box:[185,164],padlock:[182.7,165.6],ruby:[190,159.7]},
  southern_foothills: {mountains:[369,64], foothills:[390,143]},
  ranch_foothills: {mountains:[202,77], foothills:[267,97]},
  tower_eastern_foothills: {mountains:[412,60], foothills:[399,129]},
  highway_eastern_desert: {mountains:[433,99]},
  southern_dirt_road: {mountains:[437,98],road:[84,143],tower:[25,99]},
  south_of_tower:{tower:[240,97],mountains:[392,98],road:[281,229],lines:[310,130],poles:true},
  tower_south_highway:{tower:[156.6,99],mountains:[389,98],road:[146,230],lines:[227,130],poles:true},
  tower_far_south_highway:{tower:[240,96],mountains:[391,94],road:[135,133],trail:[342,174],'south road':[274,220],lines:[318,132]},
};

export function mountainLensMotion(before,after,command) {
  const view = views[before.room];
  // The last observation is printed before the terminal interrupt. The
  // tower timer then rolls back that move in the visible turn counter.
  const lastView=before.room==='tower_landing'&&!before.dead&&after.dead&&after.flags?.includes(TOWER_ENDING);
  if (!view || before.room !== after.room || !(after.turns > before.turns||lastView)) return null;
  const target = /^look at (.+) through binoculars$/.exec(command)?.[1];
  if (!Object.hasOwn(view,target)||target==='poles'||!['inventory','worn'].includes(after.itemLoc?.binoculars))return null;
  if(target==='ruby'&&after.itemLoc.ruby!==TOWER_RUBY_BOX)return null;
  const focus = trailFocus(before.room,target);
  if (after.counters?.binoculars_shore_target !== focus) return null;
  const retained = before.counters?.binoculars_shore_target === focus &&
    !before.flags?.includes('binoculars_focused_on_roadrunner');
  return {
    kind:'focus', from:before.room, to:after.room, start:before.visual.player, end:after.visual.player,
    target, plateURL:DESERT_ARRIVAL_LAYOUT[before.room].image,
    focusAt:view[target], zoom:before.room==='base_of_tower'
      ?({tower:3.1,ropes:4.2,lines:4.4,ladder:3.8,box:7,padlock:23,ruby:16})[target]
      :({mountains:4.6,foothills:3.8,road:3.2,tower:7.6,trail:3.4,'south road':3.1,lines:5.8,ropes:3.2,searchlight:2.7})[target],
    duration:2.25, still:retained || after.visual.effects === false,
  };
}
