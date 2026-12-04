import {captureHiveBee,northBogTrapView} from './north-bog-flytrap.js';

// The hive's swarm stays inside. Only the bee dislodged by the player's
// hand pursues them. Travelling and standing still advance different beats.
export const HIVE_ENDING='hive_terminal_river';
const cliff='under_cliff',stingCount='hive_stings',location='hive_bee_room',circle='hive_bee_circling';
const flag=(s,id)=>s?.hasFlag?.(id)??s?.flags?.has?.(id)??s?.flags?.includes?.(id)??false;
const bil=(en,cn)=>en+'\n\n'+cn;
const sticky=bil('The honey sticks stubbornly to your hand.','蜂蜜牢牢黏在你手上。');
const sweetHand=bil("It's all over your hand.",'你的手上沾满了蜂蜜。');
export const honeyItem={cn:'蜂蜜',aliases:['honey','handful of honey','蜂蜜'],start:null,desc:sweetHand};
// Indices are saved. Keep existing entries in order when extending coverage.
// Pursuit along both cliff paths reaches the north bog trap. The cottage is indoors.
const outdoors=['under_cliff','chasms_brink','bluff','craters_edge','north_bog'];
export function hiveOpeningView(s){
  const stings=s?.counters?.[stingCount]||0;
  const ending=flag(s,HIVE_ENDING)?(flag(s,'hive_swarm')?'swarm':'sting'):null;
  const beeRoom=outdoors[(s?.counters?.[location]||0)-1];
  return {disturbed:stings>0,beeVisible:stings>0 && !ending && beeRoom===s.room && !northBogTrapView(s).beeCaught,stings,
    honeyHeld:s?.itemLoc?.honey==='inventory',honeyTaken:flag(s,'hive_honey_taken'),ending};
}
export function hiveOpeningChoices(s){
  if(s.room!==cliff||s.dead)return [];
  return [
    {id:'hive-peer',label:'往洞里看',command:'look in opening'},
    {id:'hive-reach',label:'伸手探进洞里',command:'reach into hive'},
    ...(hiveOpeningView(s).beeVisible?[{id:'hive-bee',label:'观察巨蜂',command:'examine bee'}]:[]),
  ];
}
export function hiveEndingIntro(s){
  return flag(s,'hive_swarm')
    ?bil('Giant bees pour out of the hive in an angry cloud! They cover your face and neck with hundreds of stings, any few of which would have been enough to kill you.',
      '成群的巨蜂愤怒地从巢中涌出！你的脸和脖子挨了几百下蜇刺，其中只消几下就足以致命。')
    :bil('With a triumphant buzz, the giant bee sinks its stinger deep into the back of your neck.\n\nYour muscles convulse for a while as the accumulated venom eats away at your central nervous system.',
      '巨蜂得意地嗡鸣着，把毒刺深深扎进你的后颈。\n\n积聚的蜂毒侵蚀着你的中枢神经，你的肌肉一阵阵抽搐。');
}
function die(s,e,swarm=false){
  if(swarm)s.setFlag('hive_swarm');
  s.setFlag(HIVE_ENDING);s.dead=true;e.print(hiveEndingIntro(s));
}
export function parseHiveOpening(s,text){
  if(!s)return null;
  const t=text.replace(/\bthe /g,'');
  let verb;
  if(s.room===cliff){
    if(/^(?:(?:reach (?:in|into)|put (?:your )?hand (?:in|into)) (?:opening|hole|beehive|hive)|伸手(?:探进|伸进|探入)(?:洞里|蜂巢|巢口))$/.test(t))verb='reach_hive';
    else if(/^(?:(?:look (?:inside|in|into)|search) (?:opening|hole|beehive|hive)|往洞里看|探看巢口)$/.test(t))verb='peer_hive';
    else if(/^(?:touch (?:hive|beehive)|摸蜂巢)$/.test(t))verb='touch_hive';
  }
  if(verb)return {type:'simple',verb,noun:'hive'};
  if(s.room===cliff && /^(?:take (?:hive|beehive)|拿起蜂巢)$/.test(t))return {type:'simple',verb:'lift_hive',noun:'hive'};
  if(s.room===cliff && /^(?:take honey|拿蜂蜜|取蜂蜜)$/.test(t))return {type:'simple',verb:'take',noun:'honey'};
  if(hiveOpeningView(s).beeVisible){
    if(['examine bees','look at bees','listen to bees','smell bees','take bees','看蜜蜂','观察蜂群','听蜂群','听蜂鸣'].includes(t))return {type:'simple',verb:'plural_bees',noun:'bees'};
    if(['examine bee','examine giant bee','观察巨蜂'].includes(t))return {type:'simple',verb:'inspect_single_bee',noun:'bee'};
    if(['listen to bee','listen to giant bee','听巨蜂'].includes(t))return {type:'simple',verb:'listen_single_bee',noun:'bee'};
  }
  if(s.itemLoc?.honey==='inventory'){
    if(['eat honey','吃蜂蜜','舔掉蜂蜜'].includes(t))return {type:'simple',verb:'eat',noun:'honey'};
    if(t==='take honey')return {type:'simple',verb:'take',noun:'honey'};
    if(t==='put honey in pocket')return {type:'simple',verb:'drop',noun:'honey'};
    if(/^(?:examine (?:handful of )?honey|查看蜂蜜|看蜂蜜)$/.test(t))return {type:'simple',verb:'examine',noun:'honey'};
    if(/^(?:(?:put|pour) honey (?:in|into|on) (?:pot|cauldron)|把蜂蜜倒进锅里)$/.test(t))
      return {type:'simple',verb:'drop',noun:'honey'};
  }
  return null;
}
export function freeHiveOpening(s,cmd){
  if(cmd?.verb==='plural_bees' && hiveOpeningView(s).beeVisible)return bil('You see only one bee here.','这里看得见的蜜蜂只有一只。');
  if(s.room!==cliff || cmd?.noun!=='honey' || s.has('honey'))return null;
  if(cmd.verb==='take')return bil("You can't see any honey here.",'这里看不见蜂蜜。');
  return null;
}

function reach(s,e){
  const v=hiveOpeningView(s);
  if(v.honeyTaken){
    e.print(bil('You reach greedily into the hive, and feel something sticky at your fingertips. Without hesitation, you yank your arm out of the hive and find your hand covered with gigantic bees!',
      '你贪心地再次伸手入巢，指尖碰到黏物。你毫不犹豫地抽出胳膊，却发现手上爬满了巨蜂！'));
    die(s,e,true);return;
  }
  const en='You reach recklessly into the hive, and feel something sticky at your fingertips. ';
  const cn='你冒失地把手伸进蜂巢，指尖碰到了黏糊糊的东西。';
  if(!v.disturbed){
    s.setCnt(stingCount,1);s.setCnt(location,1);s.setFlag(circle);
    e.print(bil(en+'Then a sharp, burning pain sears your hand like fire!\n\nHowling with agony, you yank your arm out of the hive and shake a gigantic bee off your swelling hand.',
      cn+'突然手上一阵灼痛，像着了火！\n\n你痛呼着缩回胳膊，从肿胀的手上甩下一只巨蜂。'));
    return;
  }
  s.take('honey');s.setFlag('hive_honey_taken');s.addScore(3);
  e.print(bil(en+'Without hesitation, you yank your arm out of the hive and find your hand gleaming with a golden handful of honey.',
    cn+'你毫不迟疑地抽出胳膊，手上挂着一捧金灿灿的蜂蜜。'));
  e.print(bil('[Your score just went up by 3 points. The total is now '+s.score+' out of 100.]','[你得了 3 分，现在是 '+s.score+' / 100 分。]'));
}
export function handleHiveOpening(s,e,cmd){
  if(s.room===cliff && cmd.verb==='reach_hive')reach(s,e);
  else if(s.room===cliff && cmd.verb==='peer_hive')e.print(bil("Little can be seen from where you're standing.",'从你站的地方看不清里面。'));
  else if(s.room===cliff && cmd.verb==='lift_hive')e.print(bil('A crescendo of buzzing changes your mind.','嗡嗡声越来越响，你打消了这个念头。'));
  else if(s.room===cliff && cmd.verb==='touch_hive')e.print(bil("The gray surface feels dry and papery.\n\nThe beehive's buzz grows louder, then slowly subsides.",'灰色的巢壁摸起来干燥如纸。\n\n蜂鸣声渐响，又慢慢平息。'));
  else if(hiveOpeningView(s).beeVisible && cmd.verb==='inspect_single_bee')e.print(bil('The giant bee is about a foot long, including a three-inch stinger tipped with a drop of your own blood.','巨蜂足有一英尺长，三英寸长的毒刺尖上沾着一滴你的血。'));
  else if(hiveOpeningView(s).beeVisible && cmd.verb==='listen_single_bee')e.print(bil('The giant bee buzzes with indignance.','巨蜂愤愤地嗡鸣着。'));
  else if(cmd.noun==='honey' && s.has('honey')){
    if(cmd.verb==='examine')e.print(sweetHand);
    else if(cmd.verb==='take')e.print(bil("You're already holding the handful of honey.",'那捧蜂蜜已经在你的手上了。'));
    else if(['drop','put'].includes(cmd.verb))e.print(sticky);
    else if(cmd.verb==='eat'){s.destroy('honey');e.print(bil('You lick all the honey off your fingers. Yum.','你把指尖的蜂蜜舔得干干净净。真甜。'));}
    else return false;
  }else return false;
  return true;
}
const arriving=[
  bil('You hear a familiar buzz nearby.','附近响起熟悉的嗡嗡声。'),
  bil('Buzzing angrily, the giant bee hovers close by.','巨蜂愤怒地嗡鸣着，悬停在你身旁。'),
  bil('The giant bee maintains its orbit around your head.','巨蜂仍绕着你的脑袋打转。'),
  bil('With an angry buzz, the giant bee streaks into view.','伴着一声愤怒的嗡鸣，巨蜂猛地飞入视野。'),
];
const circling=[
  bil('The giant bee spit-polishes its stinger.','巨蜂用唾沫擦亮了它的毒刺。'),
  bil('You hear the bee circling above your head.','你听见巨蜂在头顶盘旋。'),
  bil('The bee zooms around your head, waiting for a chance to strike.','巨蜂在你头边飞来飞去，等着下手的机会。'),
  bil("The bee's three-inch stinger is poised for a strike.",'巨蜂挺起三英寸长的毒刺，蓄势待发。'),
];
function beeCue(s,e,sequence,counter){
  const index=s.cnt(counter)%sequence.length;
  e.print(sequence[index]);s.setCnt(counter,index+1);
}
export function advanceHiveBee(s,e){
  const v=hiveOpeningView(s);
  if(!v.disturbed || s.dead || northBogTrapView(s).beeCaught)return;
  const here=s.chapter==='wabe'?outdoors.indexOf(s.room)+1:0;
  if(!here){s.setFlag(circle);return;}
  if(here!==s.cnt(location)){
    s.setCnt(location,here);s.setFlag(circle);
    beeCue(s,e,arriving,'hive_bee_arrivals');
    captureHiveBee(s,e,{arrived:true});return;
  }
  if(captureHiveBee(s,e))return;
  if(s.hasFlag(circle)){
    s.clearFlag(circle);
    beeCue(s,e,circling,'hive_bee_circles');return;
  }
  if(v.stings===1){
    s.setCnt(stingCount,2);s.setFlag(circle);
    e.print(bil('The giant bee evades your flying hands, and plants a second sting right in the middle of your forehead. You scream with blinding agony.\n\n"One more like that, and you\'ve had it," grumbles a voice in your ear.',
      '巨蜂躲过你挥舞的双手，又一下蜇在你的额头正中。你疼得眼前一黑，惨叫出声。\n\n“再来这么一下，你就完了。”耳边一个声音嘟囔道。'));return;
  }
  s.setCnt(stingCount,3);die(s,e);
}
