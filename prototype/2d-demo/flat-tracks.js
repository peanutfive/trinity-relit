// Render-only traces of the traveller's actual steps, never a suggested route.
// Coordinates use the 480 x 288 ground plane; reset when the scene/save changes.
const flats=new Set(['tower_northern_desert','tower_eastern_desert',
  'tower_southwest_desert','tower_eastern_foothills','ranch_foothills',
  'north_of_tower','ne_of_tower','east_of_tower','highway_eastern_desert','highway_western_desert','junction_western_desert','crossroads_southern_desert','southern_foothills','southern_dirt_road']);
const vectors={n:[0,-1],ne:[Math.SQRT1_2,-Math.SQRT1_2],e:[1,0],
  se:[Math.SQRT1_2,Math.SQRT1_2],s:[0,1],sw:[-Math.SQRT1_2,Math.SQRT1_2],
  w:[-1,0],nw:[-Math.SQRT1_2,-Math.SQRT1_2]};
const stride=4.6,limit=20,lifetime=8.5;
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const clamp=n=>Math.max(0,Math.min(1,n));
const depth=y=>.68+.32*clamp((y-110)/178);
const grain=i=>Math.sin(i*17.31+4.7)*.5+.5;

function polygon(c,points){
  c.beginPath();
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath();c.fill();
}

function shoe(c,p,alpha){
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.scale(p.scale,p.scale*.67);
  c.globalAlpha*=alpha;
  // A shallow irregular depression and its lit sand lip, smaller than a boot.
  c.fillStyle='#493b42';
  polygon(c,[[-1.35,-.47],[-.75,-.61],[.85,-.48],[1.43,-.17],
    [1.32,.35],[.55,.57],[-.68,.45],[-1.37,.22]]);
  c.fillStyle='#c1a79b';
  polygon(c,[[-1.4,.3],[-.6,.53],[.55,.62],[1.28,.4],
    [.52,.81],[-.67,.68],[-1.46,.44]]);
  // Leave a faint break at the heel instead of an outlined shoe icon.
  c.fillStyle='#9e8887';c.fillRect(-.59,-.48,.21,.91);
  c.restore();
}

function refusedSand(c,player,dir,age){
  const v=vectors[dir];
  if(!v||!Number.isFinite(age)||age<0||age>1.15)return;
  const scale=depth(player.y),fade=clamp((1.15-age)/.46);
  c.save();const opacity=c.globalAlpha;
  for(let i=0;i<11;i++){
    const elapsed=age-i*.018;
    if(elapsed<0||elapsed>.79)continue;
    const u=elapsed/.79,spread=(grain(i+1)-.5)*(4+u*10);
    const distance=1.6+3.5*u;
    const x=player.x+(v[0]*distance-v[1]*spread)*scale;
    const floor=player.y+(v[1]*distance*.5+v[0]*spread*.48+1.3)*scale;
    const y=floor-Math.sin(u*Math.PI)*(1.2+grain(i+9)*1.1)*scale;
    const size=(.25+grain(i+5)*.44)*scale;
    c.globalAlpha=opacity*fade*(1-u)*.52;
    c.fillStyle=i%3===0?'#ceb09b':'#7a6571';
    polygon(c,[[x-size,y],[x-.15*size,y-size*.55],
      [x+size,y-.13*size],[x+size*.35,y+size*.44]]);
  }
  c.restore();
}

function refusedSlope(c,player,dir,age){
  if(!Number.isFinite(age)||age<0||age>1.38)return;
  const v=vectors[dir],scale=depth(player.y);
  c.save();const opacity=c.globalAlpha;
  for(let i=0;i<6;i++){
    const elapsed=age-i*.045;
    if(elapsed<0||elapsed>1.05)continue;
    const u=elapsed/1.05,roll=u*u*(3-2*u),jitter=grain(i+13)-.5;
    // Start just beyond the boot on the attempted slope, then slip downhill.
    const x=player.x+(v[0]*8+jitter*4-roll*(4+grain(i)*3))*scale;
    const floor=player.y+(v[1]*2-1+i*.25+roll*(4+grain(i+5)*2))*scale;
    const bounce=Math.abs(Math.sin(u*Math.PI*2.5))*(1-u)*1.4*scale;
    const y=floor-bounce,size=(.56+grain(i+7)*.55)*scale;
    c.globalAlpha=opacity*clamp((1.05-elapsed)/.33)*.66;
    c.fillStyle='#493f4b';
    polygon(c,[[x-size,y+.2*size],[x-size*.3,y-size*.8],
      [x+size*.75,y-size*.53],[x+size,y+size*.16]]);
    c.fillStyle='#b19a8f';
    polygon(c,[[x-size,y+.2*size],[x-size*.3,y-size*.8],
      [x+size*.75,y-size*.53],[x+.1*size,y-size*.1]]);
  }
  c.restore();
}

export function createFlatTracks(){
  let room=null,prints=[],carry=0,side=1,travelled=0,previous=null,clock=null,enabled=true;
  function reset(){
    room=null;prints=[];carry=0;side=1;travelled=0;previous=null;clock=null;
  }
  function step(roomId,from,to){
    if(!enabled||!flats.has(roomId)||!finitePoint(from)||!finitePoint(to))return;
    if(room!==roomId){reset();room=roomId;}
    const dx=to.x-from.x,dy=to.y-from.y,distance=Math.hypot(dx,dy);
    if(distance<.00001)return;
    // Scene arrivals, restored positions and discontinuous controllers cannot
    // stamp a trail across the gap, even if their caller forgot a reset.
    if(distance>24||(previous&&Math.hypot(from.x-previous.x,from.y-previous.y)>1.5)){
      carry=0;previous={x:to.x,y:to.y};return;
    }
    const ux=dx/distance,uy=dy/distance,angle=Math.atan2(dy,dx),start=travelled;
    travelled+=distance;
    const count=Math.floor((carry+distance+.00000001)/stride);
    for(let i=1;i<=count;i++){
      const at=Math.min(distance,i*stride-carry);
      const y=from.y+uy*at,scale=depth(y);
      prints.push({x:from.x+ux*at-uy*side*1.6*scale,
        y:y+ux*side*.85*scale+1.1*scale,angle,scale,born:clock,at:start+at});
      side=-side;
    }
    carry=Math.max(0,carry+distance-count*stride);
    prints=prints.slice(-limit);previous={x:to.x,y:to.y};
  }
  function draw(c,roomId,time,player,refusedDir,age,effects){
    if(!effects){reset();enabled=false;return;}
    enabled=true;
    if(!flats.has(roomId))return;
    const now=Number.isFinite(time)?time:clock??0;
    if(clock!==null&&now<clock){reset();room=roomId;}
    clock=now;
    if(room===roomId){
      for(const print of prints)if(print.born===null)print.born=now;
      prints=prints.filter(p=>now-p.born<lifetime&&travelled-p.at<stride*limit);
      c.save();
      for(const p of prints){
        const distanceFade=clamp(1-(travelled-p.at)/(stride*limit));
        const timeFade=clamp(1-(now-p.born)/lifetime);
        shoe(c,p,.43*distanceFade*timeFade);
      }
      c.restore();
    }
    if(!finitePoint(player)||!Object.hasOwn(vectors,refusedDir))return;
    if((roomId==='tower_eastern_foothills'||roomId==='ranch_foothills'||roomId==='southern_foothills')&&['ne','e','se'].includes(refusedDir))
      refusedSlope(c,player,refusedDir,age);
    else refusedSand(c,player,refusedDir,age);
  }
  return {reset,step,draw};
}
