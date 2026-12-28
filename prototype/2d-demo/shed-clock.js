// Local desert time is shared with the road and the sky. A save from
// before the clock existed must not start a fresh sequence at the shed.
const room='tower_roadside_shed';
const origin=s=>s.counters?.desert_clock_arrival_turn;
const bil=(en,cn)=>en+'\n\n'+cn;
const entered='shed_entrance_seen';
const departed='shed_jeep_departed';
const changed='shed_last_change';
const flag=(s,key)=>s.hasFlag?.(key)??s.flags?.includes?.(key);
const beats=[
  bil("A thin man steps into view, standing just inside the shelter's entrance.",'一个瘦削的男人走了出来，站在掩体入口内侧。'),
  bil('Pushing back his porkpie hat, the thin man peers up at the overcast sky.','瘦男人把平顶帽往后一推，仰望阴沉的天空。'),
  bil('You notice the thin man glancing at his watch.','你注意到瘦男人瞥了一眼手表。'),
  bil('The thin man draws thoughtfully on his pipe.','瘦男人若有所思地吸了口烟斗。'),
  bil('With a nervous sigh, the thin man disappears into the shelter.','瘦男人不安地叹了口气，转身消失在掩体里。'),
];
const returns=bil("The thin man reappears inside the shelter's entrance.",'瘦男人又出现在掩体入口内侧。');
const broadcast=new Map([
  [105,bil('A loudspeaker crackles to life. "Minus five minutes. Personnel, prepare to assume safe positions."','扩音器里响起一阵噼啪声。“还有五分钟。全体人员，准备就位。”')],
  [117,bil('A loudspeaker crackles to life. "Minus two minutes. All personnel whose duties do not specifically require otherwise will now assume a prone position, with face and eyes directed AWAY from Zero."','扩音器里响起一阵噼啪声。“还有两分钟。除职责另有明确要求的人员外，所有人现在卧倒，脸和眼睛背向零点。”')],
]);
export const fiveMinuteWarning=broadcast.get(105),twoMinuteWarning=broadcast.get(117);
const driversLeave=bil('The GIs hurry out of their jeeps and take cover in some trenches nearby.','士兵们匆忙跳下吉普车，在附近的壕沟里隐蔽起来。');
const jeepTrip=bil('A pear-shaped man appears at the shelter\'s entrance. He strides up to one of the jeeps and taps the young driver on the shoulder. "General Groves, soldier. Take me back to Base Camp."','掩体门口出现了一个身形像梨的男人。他大步走到一辆吉普车旁，拍了拍年轻司机的肩膀。“我是格罗夫斯将军，士兵。送我回大本营。”');
const passes=bil('Ill-disguised relief passes over the GI\'s face as the pear man clambers into the back seat. You duck behind the shed as the jeep roars past, and watch as it disappears (rather hastily) down the south road.','那人爬上后座，司机脸上流露出掩饰不住的轻松。吉普车轰鸣着驶过，你往棚后一缩，目送它沿南面的公路飞快地消失了。');
const elapsed=(s,turn)=>Number.isSafeInteger(origin(s))?turn-origin(s):null;
function phase(move){
  return move===null||move<2||move>118?-1:(move-2)%16;
}
export function shedView(s,turn=s.turns){
  const n=elapsed(s,turn),pose=phase(n);
  return {man:pose>=0&&pose<4,pose,drivers:n===null||n<117,departed:!!flag(s,departed)};
}

// The road clock can report several earlier actions before describing the
// destination. Match each page in order, including repeated entrance cycles.
export function passingShedTurn(before,s,pages,index){
  if(before?.room!==room || s.room===room || !Number.isSafeInteger(origin(s)) ||
    origin(before)!==origin(s) || s.turns-before.turns>30)return null;
  let cursor=0;
  for(let turn=before.turns+1;turn<s.turns;turn++){
    const pose=phase(elapsed(s,turn));
    if(!beats[pose])continue;
    const variants=(pose===0?[beats[0],returns]:[beats[pose]]).flatMap(text=>text.split('\n\n'));
    const i=pages.findIndex((page,n)=>n>=cursor && variants.includes(page));
    if(i===index)return turn;
    if(i>=0)cursor=i+1;
  }
  return null;
}

export function shedDisplayTurn(s,pages,index){
  // An inspection can be followed by a separate page on which someone
  // leaves. Keep the subject in view until that page is actually read.
  if(s.counters?.[changed]===s.turns&&pages.slice(index+1).some(page=>
    /disappears into the shelter|消失在掩体里|hurry out of their jeeps|匆忙跳下吉普车/.test(page)))return s.turns-1;
  return s.turns;
}
export function shelterDescription(s){
  // Arrival text precedes incidental actions. A restored game has already
  // reported this turn's entrances and departures, so show the result.
  const view=shedView(s,s.counters?.[changed]===s.turns?s.turns:s.turns-1);
  const presence=view.drivers?
    "Several jeeps, manned by nervous GIs, are parked around the shelter's open entrance.":
    "Several jeeps are parked around the shelter's open entrance.";
  const parked=view.drivers?'敞开的入口旁停着几辆吉普车，车上的士兵神情紧张。':'敞开的入口旁停着几辆吉普车。';
  const man=view.man?" A thin man is standing just inside the bunker's entrance.":'';
  return bil("You're hiding behind a small storage shed. Peeking around the corner, you see a large earth-covered shelter immediately to the northeast. "+presence+" Muted voices and crackling radios can be heard inside the shelter."+man,
    '你藏身在一间小储物棚后。从棚角望出去，东北方近处有一座覆着泥土的大掩体。'+parked+'里面隐约传来低低的人声和无线电的噼啪声。'+(view.man?'一个瘦削的男人站在掩体入口内侧。':''));
}
export function enterShed(s,e){
  const n=elapsed(s,s.turns);
  if(n===null)return;
  if(shedView(s,s.turns-1).man)s.setFlag(entered);
  if(n<66&&!s.hasFlag(departed)){
    s.setFlag(departed);
    e.print(jeepTrip);e.print(passes);
  }
}
export function shedWait(s,turn,moves){
  if(s.room!==room||!Number.isSafeInteger(origin(s)))return moves;
  for(let i=1;i<moves;i++){
    const n=elapsed(s,turn+i),pose=phase(n);
    if((pose>=0&&pose<beats.length)||broadcast.has(n))return i;
  }
  return moves;
}

export function shedBeats(s,e,start,end){
  if(s.room!==room||!Number.isSafeInteger(origin(s)))return;
  for(let turn=start+1;turn<=end;turn++){
    const n=elapsed(s,turn),pose=phase(n);
    if(pose===0||pose===4||n===117)s.setCnt(changed,turn);
    if(beats[pose]){
      e.print(pose===0&&s.hasFlag(entered)?returns:beats[pose]);
      s.setFlag(entered);
    }
    if(broadcast.has(n))e.print(broadcast.get(n));
    if(n===117)e.print(driversLeave);
  }
}
