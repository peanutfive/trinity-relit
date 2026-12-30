// The turn owns the pose. Elapsed game time may interpolate the current
// action, but waiting in real time must never trigger another dip.
const sweep=new WeakMap();
const clamp=n=>Math.max(0,Math.min(n,1));
const soft=n=>clamp(n)**2*(3-2*clamp(n));
const phase=s=>(s.counters?.promontory_boy_cycle??1)%3;
const ready=(s,key)=>s.hasFlag?.(key)??s.flags?.includes(key);
export function beginWandBeat(before,s,clock){
  if(s.room!=='promontory'||s.turns===before.turns)return;
  const caught=ready(s,'giant_bubble_wrapped')&&!ready(before,'giant_bubble_wrapped');
  sweep.set(s,{turn:s.turns,start:clock,caught});
}

export function wandBeat(s,clock){
  const beat=sweep.get(s);
  const elapsed=clock&&beat?.turn===s.turns?Math.max(0,clock-beat.start):Infinity;
  const caught=beat?.caught&&elapsed<2.45;
  if(caught){
    const lift=soft((elapsed-.32)/.68),blow=soft((elapsed-1)/.34);
    const pose=4.7+1.4*lift+1.5*blow;
    return {pose,caught,elapsed,lift,blow,drift:clamp((elapsed-1.32)/1.13)};
  }
  if(ready(s,'giant_bubble_wrapped'))return {pose:0};
  switch(phase(s)){
    case 1:return {pose:3.2+Math.min(1.5,elapsed*1.85)};
    case 2:return {pose:5.5+Math.min(2.52,elapsed*2.7)};
    default:return {pose:8.02+Math.min(3.86,elapsed*2.45)};
  }
}

// The ring scoops the traveller from the water. Carry them to the
// child's mouth, blow the film outwards, then settle at their actual feet.
export function flightFoot(beat,player,flipped){
  const {lift,blow,drift:t,elapsed}=beat;
  const spin=clamp(elapsed/.37)*2*Math.PI;
  const pickupX=132+9*Math.sin(spin),pickupY=173+2*Math.sin(2*spin);
  const reach=soft(lift);
  const x=pickupX+(201-pickupX)*reach+31*blow;
  const y=pickupY+(99-pickupY)*reach-21*Math.sin(Math.PI*reach)-3*blow;
  const start=flipped?480-x:x;
  return {x:start+(player.x-start)*soft(t)+(flipped?-1:1)*13*Math.sin(t*Math.PI*2),
    y:y+(player.y-y)*t*t-6*Math.sin(Math.PI*t),
    film:soft(blow*1.8),immersion:clamp(1-lift*5)};
}

export function stirDish(c,x,y,clock){
  c.save();c.lineWidth=.6;
  for(let i=0;i<3;i++){
    const angle=clock*4.8+2.1*i;
    c.strokeStyle=i===1?'#b8eeee':'#ffefce';
    c.beginPath();c.ellipse(x,y-12,12+i*2,3+i*.3,0,angle,angle+1.75);c.stroke();
  }
  c.restore();
}
