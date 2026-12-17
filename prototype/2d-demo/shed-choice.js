import {detentionEn,detentionCn} from './tower-west-story.js';
import {shedView} from './shed-clock.js';
import {ROADSIDE_SHED} from './roadside-shed-story.js';
import {descentDeclined} from './tower-ladder.js';

export const SHED_ENDING='shed_terminal_river';
const bil=(en,cn)=>en+'\n\n'+cn;
export function shedQuestion(s,cmd){
  if(s.room!==ROADSIDE_SHED||s.dead)return null;
  const named=cmd.verb==='approach_shelter';
  if(!named&&(cmd.type!=='direction'||!['ne','s'].includes(cmd.dir)))return null;
  const south=cmd.dir==='s',drivers=shedView(s).drivers;
  const toward=south?'south':'towards the shelter';
  const location=drivers?'':' in the trenches';
  const object=south?'a pair of binoculars':'a rifle';
  const step=south?'往南走':'走向掩体';
  const person=drivers?'一个士兵':'壕沟里的一个士兵';
  const caution=south?'摆弄望远镜':'摩挲手里的步枪';
  return {south,named,running:!!cmd.running,text:bil(
    'You start to move '+toward+', but hesistate when you notice one of the GIs'+location+' fingering '+object+'. Do you want to continue anyway?',
    '你刚要'+step+'，却看见'+person+'正'+caution+'，不由得停下脚步。你还要继续吗？')};
}
export function shedEndingIntro(s){
  const flag=key=>s.hasFlag?.(key)??s.flags?.includes?.(key);
  const south=flag('shed_south'),running=flag('shed_running'),drivers=shedView(s).drivers;
  const move=running?'You run':'You march confidently';
  const guard=south?'The GI drops his binoculars and':'The GI with the rifle';
  const cover=drivers?'jeep':'trench';
  const step=running?'你从棚后跑了出去。':'你信心十足地从棚后走了出去。';
  const man=south?'那士兵丢下望远镜，':'那个端着步枪的士兵';
  const leap=drivers?'从吉普车上跳了下来。':'从壕沟里跳了出来。';
  return bil(move+' away from the safety of the shed. '+guard+' leaps out of his '+cover+'. "Wha... Who the hell is THAT?"'+detentionEn,
    step+man+leap+'“什……那家伙到底是谁？”'+detentionCn);
}

// Only an explicit reply can commit the ending. Pending decisions are not
// serialized. A restore is always safe, even from a save made at the edge.
export function answerShed(e,reply){
  const pending=e.shedQuestion,s=e.state;
  e.shedQuestion=null;
  if(!pending||s.room!==ROADSIDE_SHED||s.dead)return false;
  if(['no','否','不','留下'].includes(reply)){
    // Declining a direction is free. Refusing an approach by name spends
    // the observation turn, including its local clock and ambient events.
    if(pending.named)return e._runCommandTurn({type:'simple',verb:'shed_decline',noun:'shelter'});
    e.print(descentDeclined);
    return true;
  }
  if(!['yes','y','是','继续'].includes(reply))return false;
  if(pending.south)s.setFlag('shed_south');
  if(pending.running)s.setFlag('shed_running');
  s.setFlag(SHED_ENDING);
  s.dead=true;
  e.print(shedEndingIntro(s));
  return true;
}
