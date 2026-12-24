// The trail is scenery, never an object, exit, waypoint, or extra turn.
export const trailSpent = 'broad_walk:runner-left';
export function leavingAfterTheft(before,after) {
  if(before.room!=='broad_walk'||before.room===after.room||before.visual?.trailSpent)return false;
  const taken=before.hasFlag?.('ruby_snatched')??before.flags?.has?.('ruby_snatched')??before.flags?.includes?.('ruby_snatched');
  return Boolean(taken);
}

const clamp = x=>Math.max(0,Math.min(1,x));
const smooth = x=>{const t=clamp(x);return t*t*(3-2*t);};
const mix = (a,b,t)=>a+(b-a)*t;

// A hop over the edging behind the statue, then a run along the near bank.
// Keep the bend, prints and the traveller's east exit on the same strip of sand.
const avenue=[[205,192],[227,195],[249,185],[271,196],[295,199],[322,193],[348,198],[373,197],[401,203],[442,199],[470,195]];
const pond=[[91,153],[129,163],[158,178],[196,187],[229,197],[266,202],[320,213],[374,214],[416,209],[462,210],[505,210]];
function onPath(path,x){
  const i=path.findIndex(([px])=>px>=x);
  if(i<=0)return path[i===0?0:path.length-1][1];
  const [x0,y0]=path[i-1],[x1,y1]=path[i];
  return mix(y0,y1,smooth((x-x0)/(x1-x0)));
}
export function runnerPose(type,t,ruby={x:205,y:192}){
  if(type==='pond_dash'){
    // The brief hesitation lets the red facet catch the light before it bolts.
    const x=151+62*smooth(t/.32)+291*smooth((t-.36)/.6);
    return {x,y:onPath(pond,x),ruby:true,stride:x,glint:smooth((t-.23)/.1)*(1-smooth((t-.39)/.08))};
  }
  const bite=.4;
  const reach=smooth((t-.05)/.335);
  const run=smooth((t-.445)/.535);
  const x=mix(81,ruby.x-13,reach)+(508-ruby.x+13)*run;
  const jump=clamp((x-400)/75);
  const y=mix(178,ruby.y,reach)+onPath(avenue,x)-192;
  const headDip=smooth((t-.31)/.08)*(1-smooth((t-.415)/.08));
  return {x,y:y-18*Math.sin(Math.PI*jump),ruby:t>=bite,stride:x,
    dip:headDip,glint:smooth((t-bite)/.07)*(1-smooth((t-.55)/.08)),
    visible:smooth((t-.05)/.07)*(1-smooth((x-450)/40))};
}

export function drawRunner(c,bird,prop){
  const {x,y,dip=0,glint,ruby}=bird;
  const step=Math.abs(Math.sin(bird.stride*.27));
  c.save();
  c.globalAlpha*=bird.visible??1;
  c.fillStyle='#37201462';c.beginPath();c.ellipse(x+2,y,9,1.7,0,0,Math.PI*2);c.fill();
  c.save();c.translate(x,y-step*1.4);c.rotate(dip*.49);
  prop('roadrunner',0,0,{ruby,step:Math.floor(bird.stride*.13)%2});
  if(glint>0)drawFacet(c,13,-9,glint);
  c.restore();
  c.restore();
}

export function drawFacet(c,x,y,intensity){
  c.save();c.translate(x,y);c.globalAlpha*=intensity;
  c.fillStyle='#ec3234';c.beginPath();c.arc(0,0,1.9,0,Math.PI*2);c.fill();
  c.fillStyle='#fff4c7';c.beginPath();
  c.moveTo(0,-4);c.lineTo(.55,-.5);c.lineTo(3,0);c.lineTo(.5,.5);
  c.lineTo(0,3);c.lineTo(-.5,.5);c.lineTo(-3,0);c.lineTo(-.5,-.5);
  c.closePath();c.fill();c.restore();
}

// Paired toes point forward and back. A fine sunlit lip makes a shallow
// impression in grit, rather than a painted symbol on top of the path.
export function trailPrints(room,snatched,bird){
  if(!snatched || !['broad_walk','round_pond','lancaster_walk'].includes(room))return [];
  const path=room==='round_pond'?pond:room==='broad_walk'?avenue:[[23,189],[96,193],[140,198],[173,201],[223,198],[258,190],[294,185],[322,187]];
  const end=Math.min(path.at(-1)[0],bird?bird.x-7:480);
  const prints=[];
  for(let i=0,x=path[0][0]+8;x<end;i++,x+=10+Math.sin(i*4)*1.5){
    const angle=Math.atan2(onPath(path,x+4)-onPath(path,x-4),8)+.12*Math.cos(i*7);
    prints.push({x,y:onPath(path,x)+(i%2?1.6:-1.6),angle:angle+(i%2?.13:-.13)});
  }
  return prints;
}
export function drawTrail(c,room,state,story){
  const prints=trailPrints(room,state.hasFlag('ruby_snatched'),story.runner);
  if(!prints.length)return;
  c.save();c.lineCap='round';
  for(const [i,{x,y,angle}] of prints.entries()){
    c.save();c.translate(x,y);c.rotate(angle);
    c.globalAlpha*=.70+Math.sin(i*8)*.15;
    for(const dy of [.58,0]){
      c.fillStyle=dy?'#ffe3a8':'#613a21';
      for(const [u,v] of [[-1.35,-1.1],[-1.1,1.5],[2.7,.45],[1.8,-1.7]]){
        c.beginPath();c.moveTo(u,v+dy);c.lineTo(-.35,dy-.43);c.lineTo(.4,dy+.47);c.lineTo(.6,dy-.15);c.fill();
      }
      c.beginPath();c.ellipse(0,dy,.72,.55,0,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  c.restore();
}
