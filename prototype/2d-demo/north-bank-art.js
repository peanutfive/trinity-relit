import {bankFocus} from './reservoir-observation.js';
import {propImage} from './art.js';

const bank='./assets/ranch-reservoir-north_reservoir-v1.png';
const mill='./assets/ranch-reservoir-under_windmill-v1.png';
const brokenMill='./assets/ranch-reservoir-under_windmill-damaged-v1.png';
const damaged=s=>s.hasFlag?.('binoculars_broken') ?? s.flags?.includes?.('binoculars_broken');

// Trace the individual timbers from the full 480 × 288 mill plate. The open
// bays between them must show the north bank, including at the far right leg.
const timbers=[
  [[262,71],[268,71],[252,159],[243,162]],
  [[294,70],[301,68],[321,159],[313,165]],
  [[286,71],[291,72],[295,125],[288,125]],
  [[269,72],[273,72],[262,120],[256,122]],
  [[256,117],[266,114],[305,114],[309,122],[270,119],[252,126]],
  [[270,129],[301,128],[302,133],[269,136]],
  [[277,71],[280,71],[261,164],[259,164]],
  [[286,71],[289,70],[274,165],[272,165]],
  [[280,39],[285,39],[287,70],[279,70]],
];
const platforms={
  whole:[[261,68],[272,65],[305,67],[302,75],[261,74]],
  broken:[[240,82],[251,75],[273,68],[303,66],[301,74],[281,76],
    [272,79],[262,82],[256,85],[259,80],[249,86],[253,81],[244,86]],
};

// Canvas combines clipped contours by winding number. Normalise the traces
// once so a ladder rung overlapping a brace never cuts a hole through it.
for(const points of [...timbers,...Object.values(platforms)]){
  const area=points.reduce((sum,[x,y],i)=>{
    const [nx,ny]=points[(i+1)%points.length];
    return sum+x*ny-nx*y;
  },0);
  if(area<0)points.reverse();
}

function polygon(c,points){
  c.moveTo(...points[0]);
  for(const point of points.slice(1))c.lineTo(...point);
  c.closePath();
}

const bankSites={
  north_reservoir:{x:452,y:163,scale:.4},
  south_reservoir:{x:409,y:123,scale:.34},
};

export function drawNorthBankWindmill(c,state,room=state.room){
  const site=bankSites[room];
  if(!site)return;
  const broken=damaged(state);
  const image=propImage(broken?brokenMill:mill);
  if(!image)return;
  c.save();
  c.fillStyle='rgba(72,43,34,.2)';
  c.beginPath();c.ellipse(site.x+3,site.y-2,site.scale*37.5,site.scale*5,-.12,0,2*Math.PI);c.fill();
  c.translate(site.x,site.y);c.scale(site.scale,site.scale);c.translate(-282,-164);
  c.beginPath();
  // Keep the tiny slits between the original vanes. All contours use the
  // same winding so clipped overlapping wooden joints remain solid.
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    c.moveTo(282,39);
    c.arc(282,39,32,a+.025,a+Math.PI/8-.023);
    c.closePath();
  }
  for(const timber of timbers)polygon(c,timber);
  for(let i=0;i<11;i++){
    const y=80+i*8,x=277-i*1.5;
    c.rect(x,y,11,1.5);
  }
  polygon(c,broken?platforms.broken:platforms.whole);
  c.clip();
  c.drawImage(image,0,0,480,288);
  c.restore();
}

const sights={
  reservoir:{
    reservoir:{focusAt:[168,125],zoom:2.6,plateURL:'./assets/ranch-reservoir-reservoir-v1.png'},
  },
  edge_reservoir:{
    reservoir:{focusAt:[154,69],zoom:2.6,plateURL:'./assets/ranch-reservoir-edge_reservoir-v1.png'},
  },
  south_reservoir:{
    reservoir:{focusAt:[153,53],zoom:2.2,plateURL:'./assets/ranch-reservoir-south_reservoir-v1.png'},
    windmill:{focusAt:[279,89],zoom:2.2},
  },
  north_reservoir:{
    reservoir:{focusAt:[234,168],zoom:2.8,plateURL:bank},
    windmill:{focusAt:[280,82],zoom:2.2},
  },
  under_windmill:{
    reservoir:{focusAt:[99,134],zoom:2.8},
    ladder:{focusAt:[273,120],zoom:3.5},
    windmill:{focusAt:[282,49],zoom:2.5},
  },
};

export function northBankLensMotion(before,after,command){
  if(before.room!==after.room||!(after.turns>before.turns))return null;
  const target=/^look at (reservoir|windmill|ladder) through binoculars$/.exec(command)?.[1];
  const sight=sights[before.room]?.[target];
  if(!sight||!['inventory','worn'].includes(after.itemLoc?.binoculars))return null;
  const focus=bankFocus[target];
  if(after.counters?.binoculars_shore_target!==focus)return null;
  const retained=before.counters?.binoculars_shore_target===focus&&!before.flags?.includes('binoculars_focused_on_roadrunner');
  return {kind:'focus',from:before.room,to:after.room,start:before.visual.player,end:after.visual.player,
    duration:2.25,still:retained||after.visual.effects===false,target,
    plateURL:sight.plateURL??(damaged(after)?brokenMill:mill),focusAt:sight.focusAt,zoom:sight.zoom};
}
