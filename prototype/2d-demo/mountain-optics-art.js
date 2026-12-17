import {trailFocus} from './mountain-optics.js';
import {DESERT_ARRIVAL_LAYOUT} from './desert-arrival-layout.js';

// Shared plate coordinates keep the lit side of the tower in place when
// the traveller raises the binoculars. The light cuts through dusty air.
export function drawDistantSearchlight(c,room){
  if(!views[room]?.tower)return;
  c.save();
  if(room==='tower_south_highway'){c.translate(156.6,103.4);c.scale(1,1.23);}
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
  southern_foothills: {mountains:[369,64], foothills:[390,143]},
  ranch_foothills: {mountains:[202,77], foothills:[267,97]},
  tower_eastern_foothills: {mountains:[412,60], foothills:[399,129]},
  highway_eastern_desert: {mountains:[433,99]},
  southern_dirt_road: {mountains:[437,98],road:[84,143],tower:[25,99]},
  tower_south_highway:{tower:[156.6,99],mountains:[389,98],road:[146,230]},
  tower_far_south_highway:{tower:[240,96],mountains:[391,94],road:[135,133],trail:[342,174],'south road':[274,220],lines:[318,132]},
};

export function mountainLensMotion(before,after,command) {
  const view = views[before.room];
  if (!view || before.room !== after.room || !(after.turns > before.turns)) return null;
  const target = /^look at (mountains|foothills|road|tower|trail|south road|lines) through binoculars$/.exec(command)?.[1];
  if (!view[target] || !['inventory','worn'].includes(after.itemLoc?.binoculars)) return null;
  const focus = trailFocus(before.room,target);
  if (after.counters?.binoculars_shore_target !== focus) return null;
  const retained = before.counters?.binoculars_shore_target === focus &&
    !before.flags?.includes('binoculars_focused_on_roadrunner');
  return {
    kind:'focus', from:before.room, to:after.room, start:before.visual.player, end:after.visual.player,
    target, plateURL:DESERT_ARRIVAL_LAYOUT[before.room].image,
    focusAt:view[target], zoom:({mountains:4.6,foothills:3.8,road:3.2,tower:7.6,trail:3.4,'south road':3.1,lines:5.8})[target],
    duration:2.25, still:retained || after.visual.effects === false,
  };
}
