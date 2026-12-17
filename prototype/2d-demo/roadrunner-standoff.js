import {carriedByRoadrunner,roadrunnerView} from './roadrunner-story.js';

const origins={nw_room:'w',se_room:'s',front_deck:'e'};
const faced='runner_faced_snake';
const first="The roadrunner trots into the room and freezes. Tension mounts as snake and bird study one another, their eyes bright with familiar hatred. Suddenly the roadrunner explodes into action! It dances around the snake, fluttering off the walls as it tries to grab the hissing reptile in its beak. But the room isn't big enough to support this style of attack; and after a few very close calls, the roadrunner abandons the fray and retreats with a squall of frustration.\n\n走鹃小跑进屋，忽然僵住了。它和蛇紧盯着对方，两双眼睛里都闪着宿敌相见时的恨意。突然，走鹃猛扑上去！它绕着蛇跳来跳去，扑扇着翅膀从墙边折回，想一口叼住那条嘶嘶作响的蛇。屋里太窄，施展不开。几次险些被咬中后，它终于不甘地尖叫一声，退了出去。";
const again='The roadrunner trots into the room, sees the rattlesnake again and retreats with a squall of frustration.\n\n走鹃小跑进屋，一见又是那条响尾蛇，便懊恼地尖叫一声，退了出去。';

// The bird visits briefly. It never occupies the encounter room as a loose
// object and never drops the player's cargo while retreating.
export function meetSnake(s,engine){
  const origin=engine._turnStartRoom;
  if(!origins[origin]||roadrunnerView(s).birdRoom!==origin)return;
  engine.print(s.hasFlag(faced)?again:first);
  s.setFlag(faced);
}
export function standoffMotion(before,state,scene){
  const dir=origins[before.room];
  if(!dir||state.room!=='assembly_room'||!state.hasFlag(faced)||state.hasFlag('ranch_snake_bitten')||state.hasFlag('ranch_snake_gone')||
     !roadrunnerView(before).visible||state.cnt('ranch_snake_warning_turn')!==state.turns)return null;
  const [x,y]=scene.exitAnchors[dir],repeat=before.flags.includes(faced);
  const entrance=[x,y];
  // Pass the traveller on the open side of each doorway. Points are foot
  // positions. The height of the two bounds is sampled separately.
  const approach={
    w:[[63,180],[145,159],[213,135]],
    s:[[212,232],[207,178],[213,135]],
    e:[[399,210],[334,170],[307,135]],
  }[dir];
  const turn=dir==='e'?-1:1;
  const [sx,sy]=scene.snakeAt;
  const offset=(dx,dy)=>[sx+dx*turn,sy+dy];
  const path=[entrance,...approach];
  const pause=path.at(-1);
  const legs=[];
  let duration=0;
  function add(to,seconds,height=0){
    const from=legs.at(-1)?.to??entrance;
    legs.push({from,to,start:duration,seconds,height});
    duration+=seconds;
  }
  add(path[1],.27);add(path[2],.53);add(repeat?path[2]:pause,.4);
  add(repeat?path[2]:pause,repeat?.16:.46);
  if(!repeat){
    add(offset(-20,6),.24);
    // The west and south approaches now land in front of the workbench.
    add(offset(20,turn>0?-11:-19),.38,22);
    add(offset(52,12),.29,8);
    add(offset(21,13),.26);
    add(offset(-19,19),.35,14);
    add(pause,.21);
    add(path[2],.32);
  }
  add(path[1],.44);add(entrance,.28);
  return {kind:'standoff',room:state.room,legs,duration,repeat,sx,sy,beakItem:carriedByRoadrunner(state)};
}

export function sampleStandoff(m,elapsed){
  const {duration}=m,t=Math.max(0,elapsed);
  if(m.skip||m.reducedMotion||t>=duration)return {bird:null,done:true,duration};
  const leg=m.legs.find(l=>t<l.start+l.seconds);
  const {from,to,height}=leg,u=(t-leg.start)/leg.seconds;
  const dx=to[0]-from[0],dy=to[1]-from[1];
  const rest=dx===0&&dy===0;
  const x=from[0]+u*dx,y=from[1]+u*dy;
  const right=rest?x<m.sx:dx>0;
  const lift=4*height*u*(1-u);
  const bird={x,y,lift,pose:rest?'gesture':lift>3?'basin_leap':'run',
    headTilt:rest?-.18*Math.sin(Math.PI*u):0,facing:right?'right':'left',stride:145*t,
    opacity:Math.min(1,t/.13,(duration-t)/.16),beakItem:m.beakItem,carrying:m.beakItem==='ruby'};
  const near=Math.hypot(x-m.sx,y-m.sy)<38;
  return {bird,duration,done:false,snake:{right:x>m.sx&&t<duration-.35,
    tongue:Math.max(0,Math.sin(17*t))*(near?1:.5)}};
}
