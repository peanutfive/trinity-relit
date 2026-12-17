const hiddenClock="There aren't any clocks visible.\n\n这里看不到能报时的钟表。";
export const takingOffWatch='[taking off the wristwatch first]\n\n[先把手表摘下来。]';
const pocket="You'll have to take it out of your pocket first.\n\n你得先把它从口袋里拿出来。";
const watchNoun=noun=>/^(?:(?:my|the) )?(?:watch|wristwatch)$/.test(noun) || ['腕表','表','手表'].includes(noun);
function watchAction(cmd){
  if(!cmd || !watchNoun(cmd.noun))return null;
  if(cmd.verb==='put' && ['in','into'].includes(cmd.prep) && ['pocket','my pocket','口袋'].includes(cmd.noun2))return 'pocket';
  if(cmd.prep || cmd.noun2)return null;
  if(['time','examine','take','remove','wear','drop'].includes(cmd.verb))return cmd.verb;
  return null;
}

export function inaccessibleWatch(state){
  const location=state.itemLoc?.watch;
  if(location==='pocket')return {kind:'pocket',text:pocket};
  if(location!==state.room && !['worn','inventory'].includes(location))return {kind:'absent',text:hiddenClock};
  return null;
}

export function watchAtTime(seconds){
  const hours=Math.floor(seconds/3600);
  const mm=String(Math.floor(seconds/60)%60).padStart(2,'0'),ss=String(seconds%60).padStart(2,'0');
  const clock=(hours%12 || 12)+':'+mm+':'+ss;
  const display=clock+(hours<12?' am':' pm');
  return {kind:'time',seconds,display,
    text:"Your wristwatch says it's "+display+'.\n\n你的手表显示现在是'+(hours<12?'上午':'下午')+clock+'。'};
}

// Query TIME for free even when the watch is pocketed, absent or flashing.
// EXAMINE only becomes free when its named object is not visible at all.
export function freeWatchAction(state,cmd,reading){
  const action=watchAction(cmd);
  if(!action)return null;
  const view=reading(state);
  if(!view)return null;
  if(action==='time')return view.text;
  if(['drop','pocket'].includes(action)){
    if(view.kind==='absent')return "You're not holding that.\n\n你手里没拿着那样东西。";
    if(state.itemLoc.watch===state.room)return "You're not holding a wristwatch.\n\n你没拿着手表。";
    return null;
  }
  if(view.kind==='absent'){
    const name=cmd.noun.includes('wristwatch')?'wristwatch':'watch';
    return "You can't see any "+name+" here.\n\n这里看不到手表。";
  }
  return null;
}

export function handleWatchAction(state,engine,cmd,reading){
  const action=watchAction(cmd);
  if(!action)return false;
  const view=reading(state,state.turns-1);
  if(!view)return false;
  const loc=state.itemAt('watch');
  if(!state.has('watch') && !state.inRoom('watch'))return false;
  const takingOff=takingOffWatch;
  const pocketed='You take the wristwatch out of your pocket.\n\n你从口袋里取出手表。';
  if(action==='examine'){
    if(view.kind==='absent')return false;
    engine.print(view.text);
  }else if(action==='wear'){
    if(state.inRoom('watch'))engine.print("You're not holding the wristwatch.\n\n你没拿着手表。");
    else if(loc==='worn')engine.print("You're already wearing the wristwatch.\n\n你已经戴着手表了。");
    else{
      if(loc==='pocket')engine.print('[taking the wristwatch out of your pocket first]\n\n[先从口袋里取出手表。]');
      state.wear('watch');
      engine.print('You put on the wristwatch.\n\n你戴上手表。');
    }
  }else if(action==='drop' || action==='pocket'){
    if(loc==='pocket')engine.print(action==='drop'?pocket:'The wristwatch is already in your pocket.\n\n手表已经在口袋里了。');
    else{
      if(loc==='worn')engine.print(takingOff);
      if(action==='drop'){state.drop('watch');engine.print('You drop the wristwatch.\n\n你放下了手表。');}
      else{state.toPocket('watch');engine.print('You put the wristwatch in your pocket.\n\n你把手表收进口袋。');}
    }
  }else if(action==='take' || action==='remove'){
    if(loc==='worn' && action==='take')engine.print("You're already wearing the wristwatch.\n\n你已经戴着手表了。");
    else if(loc==='inventory')engine.print("You're already holding the wristwatch.\n\n你已经拿着手表了。");
    else if(state.carryCount()>=8)engine.print("You're holding too much already.\n\n你已经拿不下更多东西了。");
    else{
      state.take('watch');
      if(loc==='worn')engine.print('You take off the wristwatch.\n\n你摘下手表。');
      else if(loc==='pocket')engine.print(pocketed);
      else if(state.room==='kitchen')engine.print('You pick up the wristwatch.\n\n你拾起了手表。');
      else engine.print('You take the wristwatch.\n\n你拿起手表。');
    }
  }else return false;
  return true;
}
