import {roadrunnerView} from './roadrunner-story.js';

// At the foot of the tower WAIT runs until the next interruption. The
// bird's two-turn rhythm starts with arrival, not an absolute clock parity.
const key='tower_bird_steps';
const here=s=>s.room==='base_of_tower'&&roadrunnerView(s).visible;
const cues=[
  ['emits a brief squawk.','短促地叫了一声。'],
  ['watches every move you make.','盯着你的一举一动。'],
  ['scoots between your legs.','从你双腿之间蹿了过去。'],
  ['is eyeing you with interest.','正饶有兴味地打量着你。'],
  ['scampers around your feet.','在你脚边跑来跑去。'],
  ['scratches impatiently on the ground.','不耐烦地刨着地面。'],
  ['looks up at you inquisitively.','好奇地抬头望着你。'],
];
export function trackTowerBird(s,from,start){
  if(!here(s))return;
  if(from!==s.room)s.setCnt(key,0);
  else if(s.turns>start)s.setCnt(key,(s.cnt(key)+s.turns-start)%(2*cues.length));
}
export function birdWaitLimit(s,moves){
  return here(s)?Math.min(moves,2-s.cnt(key)%2):moves;
}
export function birdWaitReply(s,elapsed){
  if(!here(s))return null;
  const steps=s.cnt(key);
  if(steps%2+elapsed<2)return 'Time passes.\n\n时间流逝。';
  const [en,cn]=cues[Math.floor(steps/2)%cues.length];
  return 'Time passes. The roadrunner '+en+'\n\n时间流逝。走鹃'+cn;
}
export function towerHandoffReply(s,text){
  if(!here(s)||s.cnt(key)%2===0)return text;
  const [en,cn]=cues[Math.floor(s.cnt(key)/2)%cues.length];
  const [action,translation]=text.split('\n\n');
  return action+' The roadrunner '+en+'\n\n'+translation+'走鹃'+cn;
}

// The bird's feet and beak cargo stay attached during the short call.
export function birdWaitPose(line,elapsed){
  if(!line||elapsed<0||elapsed>1.2)return null;
  const index=cues.findIndex(([en,cn])=>line.includes(en)||line.includes(cn));
  if(index<0)return null;
  const pulse=(at,span)=>Math.max(0,Math.cos(Math.min(1,Math.abs(elapsed-at)/span)*Math.PI/2));
  const tilt=pulse(.47,.42);
  if(index===0)return {pose:'gesture',headTilt:-.27*tilt,gape:pulse(.45,.15)};
  if(index===5)return {pose:'offer',bend:tilt};
  return {pose:'gesture',headTilt:(index===1?.15:-.21)*tilt};
}
