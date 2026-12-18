import {detentionCn,detentionEn,haltEn,haltCn,lieutenantEn,lieutenantCn} from './tower-west-story.js';
import {interruptDesertRoad} from './desert-clock.js';
import {towerWatch} from './tower-watch.js';

const base='base_of_tower',mid='tower_landing',top='tower_platform';
const elevated=s=>s.room===mid||s.room===top;
const key='tower_exposure';
const bil=(en,cn)=>en+'\n\n'+cn;
export const TOWER_ENDING='tower_lights_terminal_river';
export const GUARD_ENDING='tower_guard_terminal_river';
export const descentQuestion=bil('You step towards the ladder, but hesitate when you hear the voices below. Are you sure you want to go down there right now?',
  '你走向梯子，听见下面有人说话，又停住了脚步。你真的要现在下去吗？');
export const descentDeclined=bil('"Smart move," sniggers a voice in your ear.','“明智之举。”耳边传来一声窃笑。');
export const guardIntro=bil(haltEn+' You hear boots stomping up the ladder. Before you can move, an MP is shoving a barrel into the small of your back.'+lieutenantEn,
  haltCn+'靴子踏着梯级，咚咚地爬了上来。你还没来得及动弹，一名宪兵已经把枪口抵在了你的后腰。'+lieutenantCn);

export function guardedDescent(s){
  return !s.dead&&s.room===top&&towerWatch(s)?.beat<6;
}

// The original interrupts the move before posting a turn. Only an explicit
// answer at the painted ladder can commit this branch. Cancelling is free.
export function descendPastGuard(e){
  const s=e.state;
  if(!guardedDescent(s))return false;
  startTowerClimb(s,e,'d',s.turns);
  e.moveTo(mid);
  s.dead=true;
  s.setFlag(GUARD_ENDING);
  e.print(guardIntro);
  return true;
}
export const towerEndingIntro=bil(
  'A faint rumble begins to drift across the desert. You peer between the girders to scan the horizon. Headlights. LOTS of them, converging on the tower from several directions at once, and just minutes away! '+
  'White with panic, you scramble down the ladder as fast as you can. But your vacation sneakers slip out from under you about ten rungs from the bottom; and you regain consciousness just as seventeen jeeps screech to a halt around the tower.'+detentionEn,
  '沙漠那头传来隐约的隆隆声。你从钢梁间向远处眺望。车灯。密密麻麻的车灯，正从四面八方朝高塔汇拢，再过几分钟就到了！\n'+
  '你吓得脸色煞白，拼命往下爬。还剩十来级时，脚上的旅游鞋突然打滑。等你恢复知觉，十七辆吉普车正尖啸着刹停在塔下。'+detentionCn);

export function restoreTowerExposure(s){
  // Older island saves only retained the places visited. Recover the two
  // exposed stops of the normal descent once, never infer repeat visits.
  if(s.counters[key]!=null||!Number.isSafeInteger(s.counters.desert_clock_arrival_turn))return;
  if(s.visited.has(mid)&&s.visited.has(base))s.setCnt(key,2);
}

function darkMoves(s,start){
  const arrival=s.counters.desert_clock_arrival_turn;
  if(!elevated(s)||!Number.isSafeInteger(arrival))return Infinity;
  return Math.max(0,arrival+4-start);
}

export function towerWaitMoves(s,start,moves){
  // The conversation and the departing motor each interrupt WAIT. Once
  // the motor has left, the patrol can arrive during that same command.
  const arrival=s.counters.desert_clock_arrival_turn;
  if(s.room==='shack'&&Number.isSafeInteger(arrival))return start<arrival+6?1:4;
  if(!elevated(s)||!Number.isSafeInteger(arrival))return moves;
  return start<arrival+6?1:Math.max(1,4-s.cnt(key));
}

export function finishTowerTurn(s,e,origin,start){
  if(s.dead||!elevated(s)||!Number.isSafeInteger(s.counters.desert_clock_arrival_turn))return false;
  // Only the last step of a two-turn ascent is above ground. Waiting on
  // either platform, however, leaves the player visible for every tick.
  const highStart=origin===base?s.turns-1:start;
  const spent=Math.max(0,s.turns-highStart-darkMoves(s,highStart));
  s.setCnt(key,s.cnt(key)+spent);
  if(s.cnt(key)<4)return false;
  s.turns--;
  s.setFlag(TOWER_ENDING);
  s.dead=true;
  e.print(towerEndingIntro);
  return true;
}

export function startTowerClimb(s,e,dir,start){
  if(dir==='u'&&s.room===base){
    e.print(bil('You grasp the rungs of the ladder and pull yourself upward.','你抓住梯级，用力往上攀。'));
    if(interruptDesertRoad(s,e,2,start))return true;
    s.turns++;
  }else if(dir==='u'&&s.room===mid){
    e.print(bil('You tighten your grip on the ladder.','你握紧了梯子。'));
  }else if(dir==='d'&&s.room===top&&!s.visited.has(mid)){
    e.print(bil('You clutch the topmost rung of the ladder with sweating palms. Fighting back vertigo, you begin to feel your way downward. At last your foot touches a flat surface.',
      '你用汗湿的手掌抓紧最上面一级，强忍着眩晕，一点点摸索着往下爬。脚下终于踩到了平地。'));
  }else if(dir==='d'&&s.room===mid&&!s.visited.has(base)){
    e.print(bil('You step back onto the ladder and inch yourself downward.','你重新踏上梯子，一寸寸往下挪。'));
  }
  return false;
}

const replies={
  up:bil('The ladder leads up into the tower.','梯子一直通向塔上。'),
  down:bil('The ladder leads down to the ground.','梯子一直通到地面。'),
  ground:bil('The ground is about fifty feet below.','地面在脚下约五十英尺处。'),
  edge:bil("The width of the platform makes it hard to see what's directly below.",'平台太宽，很难看清正下方。'),
  overhead:bil("Little can be seen from where you're standing.",'从你站的地方望上去，看不清什么。'),
  sky:bil("You don't see anything unusual.",'你没看出什么异样。'),
  top:bil("You're already at the top of the ladder.",'你已经在梯子顶端了。'),
  bottom:bil("You're already at the bottom of the ladder.",'你已经在梯子底下了。'),
  touch:bil("Fiddling with the ladder wouldn't do anything useful.",'摆弄梯子也没什么用。'),
};

export function parseTowerLadder(s,input){
  if(!elevated(s)&&s.room!==base)return null;
  const text=input.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ');
  const view=id=>({type:'simple',verb:'tower_view',reply:replies[id]});
  if(/^(?:climb (?:up )?(?:tower|ladder)|爬梯子?|上梯子?|爬塔)$/.test(text))
    return s.room===top?view('top'):{type:'direction',dir:'u'};
  if(/^(?:climb down ladder|下梯子?|爬下梯子?)$/.test(text))
    return s.room===base?view('bottom'):{type:'direction',dir:'d'};
  if(s.room===top&&text==='in')return {type:'direction',dir:'e'};
  if(['examine ladder','查看梯子','检查梯子'].includes(text))return view(s.room===top?'down':'up');
  if(['touch ladder','摸梯子'].includes(text))return view('touch');
  if(s.room===base&&['examine tower','查看高塔','look up','向上看'].includes(text))return {type:'meta',cmd:'look'};
  if(!elevated(s))return null;
  if(['look down','向下看','往下看'].includes(text))return view(s.room===top?'edge':'ground');
  if(['look up','向上看','往上看'].includes(text))return view(s.room===top?'sky':'overhead');
  return null;
}

export function freeTowerDirection(s,command){
  if(command.type!=='direction')return null;
  const dir=command.dir;
  if(s.room===base&&dir==='d')return bil("You can't go that way.",'那边走不通。');
  if(!elevated(s)||dir==='d'||(s.room===mid&&dir==='u')||(s.room===top&&dir==='e'))return null;
  if(dir==='u')return replies.top;
  if(dir==='in')return bil('[Which way do you want to go in?]','[你想从哪边进去？]');
  if(dir==='out')return s.room===top?bil("You're already outside.",'你已经在外面了。')
    :bil('[Which way do you want to go out?]','[你想从哪边出去？]');
  return s.room===mid?bil("You'd tumble over the edge of the landing if you went that way.",'往那边走会从梯台边缘摔下去。')
    :bil("You'd tumble over the edge of the platform if you went that way.",'往那边走会从平台边缘摔下去。');
}

export function ladderChoices(s,input){
  if(s.room===base&&!s.dead&&input==='look at tower through binoculars'&&(s.carrying('binoculars')||s.wearing('binoculars')))
    return [{id:'tower-lens-ladder',label:'移向梯子',command:'look at ladder through binoculars'}];
  if(s.dead||input!=='look'||(!elevated(s)&&s.room!==base))return [];
  const choices=[{id:'tower-ladder',label:'细看梯子',command:'examine ladder'}];
  if(elevated(s))choices.push({id:'tower-below',label:'俯身往下看',command:'look down'});
  return choices;
}
