import {inaccessibleWatch,watchAtTime,freeWatchAction,handleWatchAction} from './local-watch.js';
import {shedBeats,shedWait} from './shed-clock.js';

// The desert wristwatch resets on the original crossing from the island.
// A previous save that begins in the ranch has no reliable local clock origin.
const arrival = 'desert_clock_arrival_turn';
const lastFlare = 'desert_flare_seen';
const visibleCount = 'desert_flare_count';
const firstSecond = 4*3600 + 58*60 + 45;
const lastMove = 124; // 05:29:45 is the last time at which the player can act.
export const DESERT_ENDING = 'desert_time_terminal_river';
const bil = (en,cn) => en+'\n\n'+cn;
const local = s => s.chapter==='ranch'||s.chapter==='desert';
const anchored = s => local(s)&&Number.isSafeInteger(s.counters?.[arrival])&&s.counters[arrival]>=0;
const initialTurn = s => s.counters[arrival];
const indoors = new Set(['bedroom','bathroom','spare_room','nw_room','se_room','kitchen','assembly_room','icehouse','closet','hallway','shack']);
const skyHidden = new Set([...indoors,'underwater']);

export function beginDesertClock(s,origin){
  if(origin==='islet'&&s.chapter==='desert'&&s.room==='shack'&&!anchored(s))s.setCnt(arrival,s.turns);
}

// Travel advice is optional and cannot infer a deadline from legacy saves.
export function watchTravelBudget(s){
  if(!anchored(s)||s.itemLoc.watch!=='worn'||!Number.isSafeInteger(s.turns))return null;
  return Math.max(0,lastMove-(s.turns-initialTurn(s)));
}

export function desertClockView(s,completedTurns=s.turns){
  if(!anchored(s))return null;
  const elapsed=Math.max(0,Math.min(lastMove,completedTurns-initialTurn(s)));
  const seconds=firstSecond+elapsed*15;
  const blocked=inaccessibleWatch(s);
  return blocked?{...blocked,seconds}:watchAtTime(seconds);
}

// The arrival description precedes the two-minute broadcast. On that
// exact beat the sleeper is still there, even if the watch is elsewhere.
const recallTurn=117; // 05:28:00
export function shepherdPresent(s,turn=s?.turns){
  return !s || !anchored(s) || !Number.isSafeInteger(turn) || turn-initialTurn(s)<=recallTurn;
}
export function shepherdRecallDue(s){
  return anchored(s)&&s.turns-initialTurn(s)===recallTurn;
}

// A saved local clock can be shown even after the watch has moved.
// For old saves only the position is known; never show the London clock here.
function localWatchReading(s,completedTurns=s.turns){
  if(!local(s))return null;
  return desertClockView(s,completedTurns)||inaccessibleWatch(s)||
    {kind:'unknown',text:'[这个旧存档没有记录沙漠当地时间。]'};
}

export function freeDesertWatch(s,cmd){return freeWatchAction(s,cmd,localWatchReading);}
export function handleDesertWatch(s,e,cmd){return handleWatchAction(s,e,cmd,localWatchReading);}

const warnings=[
  [105, bil('A distant glare lights the desert! You watch as a rocket flare streaks upward, curves in a graceful arc and fades.','远处的光照亮了沙漠！你看见一枚照明弹划过天空，拖出一道优美的弧线，渐渐暗了下去。')],
  [117, bil('Another flare arcs across the sky, sputters prematurely and blinks out.','又一道亮光划过夜空，忽明忽暗地闪了片刻，提前熄灭了。')],
  [121, bil('A third flare arcs across the sky and disappears.','第三道亮光在空中划过一道弧线，消失了。')],
];

// The trajectory belongs to a fixed time, but the ordinal in the narration
// counts only what the traveller has personally seen outdoors.
const lateFirst=bil('A distant glare lights the desert! You watch as a rocket flare streaks upward, sputters prematurely and blinks out.',
  '远处的光照亮了沙漠！你看见一枚照明弹冲上夜空，忽明忽暗地闪了片刻，提前熄灭了。');
const finalFirst=bil('A distant glare lights the desert! You watch as a rocket flare streaks upward, arcs across the sky and disappears.',
  '远处的光照亮了沙漠！你看见一枚照明弹冲上夜空，划出一道弧线，消失了。');
const finalSecond=bil('A second flare arcs across the sky and disappears.','第二道亮光在空中划过一道弧线，消失了。');
const variants=[[warnings[0][1]],[lateFirst,warnings[1][1]],[finalFirst,finalSecond,warnings[2][1]]];

export function desertWaitMoves(state,startTurn,requestedMoves){
  if(!anchored(state) || skyHidden.has(state.room))return requestedMoves;
  const elapsed=startTurn-initialTurn(state);
  const next=warnings.find(([turn])=>turn>elapsed);
  return shedWait(state,startTurn,next?Math.min(requestedMoves,next[0]-elapsed):requestedMoves);
}

export function desertFlareStage(s){return s.counters?.[lastFlare]||0;}

// A story page can contain one sentence in either language after pagination.
const flareSentences=variants.map(group=>group.flatMap(notice=>notice.split(/(?<=[.!?。！？])\s*/u).filter(Boolean)));
export function desertFlarePageStage(text){
  if(typeof text!=='string')return 0;
  // Prefer the specific flight over the opening sentence shared by all three.
  let stage=0,longest=0;
  for(const [i,lines] of flareSentences.entries())for(const line of lines){
    if(line.length>longest&&text.includes(line)){stage=i+1;longest=line.length;}
  }
  return stage;
}

function showFlares(s,e,startTurn,endTurn){
  if(skyHidden.has(s.room))return;
  for(const [i,[elapsed]] of warnings.entries()){
    const trigger=initialTurn(s)+elapsed;
    if(trigger>startTurn&&trigger<=endTurn&&desertFlareStage(s)<=i){
      // Saves made before the count was recorded used the stage as the ordinal.
      const seen=Math.min(i,s.counters?.[visibleCount]??desertFlareStage(s));
      s.setCnt(lastFlare,i+1);
      s.setCnt(visibleCount,seen+1);
      e.print(variants[i][seen]);
    }
  }
}

const finalLight=' You jam your hands over your eyes in the awful glare; never see the fireball closing in at many times the speed of sound; and never feel the stellar heat that annihilates much of the state of New Mexico.';
const finalLightCn='可怕的强光刺得你双手捂住眼睛。你没有看到以数倍音速逼近的火球，也没有感受到那吞噬了新墨西哥州大半土地的恒星般的炽热。';

export function desertEndingIntro(s){
  let en='All at once the desert around you disappears in a flash of startling brilliance!';
  let cn='突然，一道耀眼的闪光吞没了你周围的沙漠！';
  if(s.room==='shack'){en='All at once the sphere disappears in a flash of startling brilliance!';cn='突然，那个球体消失在一道耀眼的闪光中！';}
  else if(['base_of_tower','tower_landing','tower_platform'].includes(s.room)){en='All at once the tower disappears in a flash of startling brilliance!';cn='突然，高塔消失在一道耀眼的闪光中！';}
  else if(s.room==='underwater'){en='All at once the water around you is filled with light of startling intensity!';cn='突然，四周的水里满是强得惊人的光！';}
  else if(s.room==='hallway'){en='All at once the hallway is filled with light of startling intensity!';cn='突然，强得惊人的光照满了走廊！';}
  else if(s.room==='closet'||s.room==='icehouse'){en='All at once the cracks in the north wall are filled with light of startling intensity!';cn='突然，强得惊人的光从北墙的裂缝里透了进来！';}
  else if(indoors.has(s.room)){en='All at once the windows are filled with light of startling intensity!';cn='突然，窗户里满是强得惊人的光！';}
  return bil(en+finalLight,cn+finalLightCn);
}

function endAtDeadline(s,e){
  s.turns=initialTurn(s)+lastMove;
  s.setFlag(DESERT_ENDING);
  s.dead=true;
  e.print(desertEndingIntro(s));
}

function roadsideEvents(s,e,start,end){
  // A long journey can pass several broadcasts. Interleave the sky with the
  // foreground at each warning instead of replaying all the flares last.
  let cursor=start;
  for(const [elapsed] of warnings){
    const at=initialTurn(s)+elapsed;
    if(at<=cursor||at>end)continue;
    shedBeats(s,e,cursor,at);
    showFlares(s,e,cursor,at);
    cursor=at;
  }
  shedBeats(s,e,cursor,end);
}

export function interruptDesertRoad(s,e,totalMoves,startTurn){
  if(!anchored(s)||s.dead||totalMoves<=1)return false;
  const deadline=initialTurn(s)+lastMove+1;
  const end=startTurn+totalMoves;
  // The final step occurs in the destination if the road ends at the deadline.
  roadsideEvents(s,e,startTurn,Math.min(end-1,deadline-1));
  if(end<=deadline)return false;
  endAtDeadline(s,e);
  return true;
}

export function finishDesertClock(s,e,startTurn,from=s.room){
  if(!anchored(s))return false;
  if(s.dead)return s.hasFlag(DESERT_ENDING);
  if(from!==s.room)showFlares(s,e,startTurn,s.turns-1);
  roadsideEvents(s,e,from===s.room?startTurn:s.turns-1,s.turns);
  if(s.turns<=initialTurn(s)+lastMove)return false;
  endAtDeadline(s,e);
  return true;
}
