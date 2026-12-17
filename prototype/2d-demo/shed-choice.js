import {detentionEn,detentionCn} from './tower-west-story.js';
import {shedView} from './shed-clock.js';
import {ROADSIDE_SHED,thinManDescription} from './roadside-shed-story.js';
import {descentDeclined} from './tower-ladder.js';

export const SHED_ENDING='shed_terminal_river';
const bil=(en,cn)=>en+'\n\n'+cn;
const poem=bil('Distant and dead resuscitate,\nThey show me as the dial or move as the hands of me,\nI am the clock myself.\n-- Walt Whitman',
  '远去的、死去的都复苏了，\n他们如钟面显出我，又如我的指针转动，\n我自己就是时钟。\n——沃尔特·惠特曼');
const voice=man=>man?'The thin man':'One of the GIs';
const caller=man=>man?'瘦男人':'一个士兵';
const alerted='shed_voice_heard';
const heardAgain='shed_called_twice';

// A first glimpse and the two calls interrupt the ordinary move. Listening
// or looking again falls through to the timed room events.
export function interruptShedObservation(s,e,cmd){
  if(s.room!==ROADSIDE_SHED||s.dead||!['shed_view','shed_call'].includes(cmd.verb))return false;
  const man=cmd.noun==='man'||cmd.noun==='hear_man';
  if(man&&!shedView(s).man){
    e.print(s.hasFlag('shed_entrance_seen')?
      bil('The thin man you saw here before is gone now.','先前在这里见过的瘦男人已经不在了。'):
      cmd.noun==='hear_man'?bil("You can't hear that here.",'你在这里听不清那声音。'):
        bil("You can't see that here.",'你在这里看不到那个人。'));
    return true;
  }
  if(cmd.verb==='shed_view'){
    if(cmd.noun!=='man'||s.hasFlag('shed_clock_verse'))return false;
    s.setFlag('shed_clock_verse');
    e.print(poem);e.print(thinManDescription);
  }else if(!s.hasFlag(alerted)){
    s.setFlag(alerted);
    const group=man?'surrounding':'other';
    e.print(bil(voice(man)+' starts at the sound of your voice. "Who said that?" he cries. The '+group+' GIs snap to alert attention, peering into the gloom. Nobody moves for a long moment. Then, one by one, they begin to relax... all but the closest GI, who stares in the direction of the shed nervously.',
      caller(man)+'听到你的声音，吓了一跳。“谁在说话？”他喊道。'+(man?'周围':'其余')+'的士兵一下子警觉起来，朝昏暗处张望。好一阵子谁也没动。随后，他们一个接一个地放松了下来……只有离你最近的士兵还紧张地盯着棚子这边。'));
  }else{
    s.setFlag(SHED_ENDING);s.setFlag(heardAgain);
    if(man)s.setFlag('shed_called_man');
    s.dead=true;e.print(shedEndingIntro(s));return true;
  }
  e._autosave();
  return true;
}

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
  if(flag(heardAgain)){
    const man=flag('shed_called_man');
    return bil(voice(man)+' points in your direction at the sound of your voice. "The shed!" he cries.'+detentionEn,
      caller(man)+'一听见你的声音就指向这边。“棚子那里！”他喊道。'+detentionCn);
  }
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
