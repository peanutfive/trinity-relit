import {handPose} from './garden-acting.js';

// Boarding is staged at the actual wheels. The simulation keeps the walking
// position for getting out again, including attempts from either side.
const smooth=n=>{const t=Math.max(0,Math.min(n,1));return t*t*(3-2*t);};
const mix=(a,b,p)=>a+(b-a)*p;
export function boardPose(player,pram,t,leaving=false){
  const u=leaving?1-t:t;
  const side=player.x>pram.x?1:-1;
  const approach=smooth(u/.29);
  const climb=smooth((u-.34)/.33);
  const sink=smooth((u-.67)/.12);
  const rebound=(1-smooth((u-.77)/.23))*Math.sin(Math.max(0,u-.77)*Math.PI*11);
  const x=mix(mix(player.x,pram.x+side*14,approach),pram.x-3,climb);
  const y=mix(mix(player.y,pram.y+2,approach),pram.y-13,climb)+8*sink-5*Math.sin(climb*Math.PI)+rebound;
  const face=u>.58?'right':side===1?'left':'right';
  return {x,y,face,walk:approach*9,moving:u<.29,
    crouch:u>.29&&u<.47,behind:u>.47,rock:(climb-sink)*side*.042+rebound*.056};
}

// Testing a closed umbrella against an empty carriage is a reversible gesture.
// It never submits "open umbrella", moves the cart or consumes a turn.
export function tryHandle(player,pram,age){
  if(!pram||age<0||age>=1.4)return null;
  const side=pram.x<player.x?-1:1;
  const touch=smooth(age/.48)-smooth((age-.74)/.55);
  const wobble=Math.sin(Math.max(0,age-.46)*17)*(1-smooth((age-.46)/.8));
  const hero=handPose({...player,face:side===1?'right':'left',pose:'idle'},
    {x:player.x+side*(4+4*touch),y:player.y-15-7*touch});
  const {x,y}=hero.hand;
  const tilt=Math.atan2(x-(pram.x+side*16),pram.y-19-y);
  return {x,y,hero,openness:0,gripAnchor:true,rotation:mix(-side*.38,tilt,touch)+wobble*.12,
    rock:wobble*.038*side,alpha:smooth(age/.16)*(1-smooth((age-1.17)/.23))};
}
