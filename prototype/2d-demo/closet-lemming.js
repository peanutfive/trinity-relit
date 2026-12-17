// Only a live animal physically present can react to the snake. The sequence
// belongs to the animal, so visits through different doors share its place.
const live='lemming',cage='cage',grip='tundra_lemming_in_grip',inside='cage_has_lemming';
const open='cottage_cage_open',fear='closet_lemming_alarm';
export const snakeGone='ranch_snake_gone';
const bil=(en,cn)=>en+'\n\n'+cn;
const reactions=[
  bil('The lemming sees the rattlesnake and begins to tremble.','旅鼠一看见响尾蛇，就开始发抖。'),
  bil('The lemming covers its face with its paws and trembles.','旅鼠用爪子捂住脸，瑟瑟发抖。'),
  bil('The lemming emits a squeak of terror.','旅鼠惊恐地吱了一声。'),
  bil('The lemming shivers with fear.','旅鼠吓得直哆嗦。'),
];
const boxed=s=>s.itemAt(live)===cage&&(s.has(cage)||s.inRoom(cage));
function tremble(s,e){
  const n=s.cnt(fear);
  e.print(reactions[n===0?0:1+(n-1)%3]);
  s.setCnt(fear,n+1);
}
export function alarmCagedLemming(s,e){
  if(boxed(s)&&!s.hasFlag(open))tremble(s,e);
}

export function parseClosetLemming(s,input){
  if(!['closet','assembly_room'].includes(s.room)||!(boxed(s)||s.inRoom(live)||s.has(live)))return null;
  const verb={
    'examine lemming':'examine','look at lemming':'examine','观察旅鼠':'examine','查看旅鼠':'examine',
    'take lemming':'take','get lemming':'take','拿起旅鼠':'take','拿旅鼠':'take',
    'listen to lemming':'listen','听旅鼠':'listen','put lemming in cage':'return','把旅鼠放进鸟笼':'return',
    'drop lemming':'drop','放下旅鼠':'drop',
  }[input.replace(/\bthe /g,'').replace(/birdcage$/,'cage')];
  if(verb)return {type:'simple',verb:'closet_lemming',noun:live,action:verb};
  return null;
}
export function handleClosetLemming(s,e,cmd){
  if(cmd.verb!=='closet_lemming')return false;
  const say=(en,cn)=>e.print(bil(en,cn));
  switch(cmd.action){
    case 'listen':say('The lemming chatters nervously.','旅鼠紧张地吱吱叫着。');break;
    case 'examine':say('The lemming looks something like a hamster, with long brown fur and beady eyes that glare at you defiantly.','这只旅鼠有些像仓鼠，长着棕色的长毛，一双小圆眼倔强地瞪着你。');break;
    case 'take':
      if(boxed(s)&&!s.hasFlag(open)){say("You can't reach into the birdcage. It's closed.",'笼门关着，你的手伸不进去。');break;}
      if(s.has(live)){say("You're already holding the lemming.",'旅鼠已经在你手里了。');break;}
      if(s.carryCount()>=8){say("You're holding too much already.",'你拿不下更多东西了。');break;}
      s.clearFlag(inside);s.take(live);s.setFlag(grip);
      say('You pick up the lemming. The lemming squirms violently in your hand.','你捧起旅鼠。它在你手里拼命挣扎。');
      break;
    case 'return':
      if(!s.has(live)||!(s.has(cage)||s.inRoom(cage)))return false;
      if(!s.hasFlag(open)){say("You'd have to open the birdcage to do that.",'你得先打开鸟笼。');break;}
      s.placeItem(live,cage);s.setFlag(inside);s.clearFlag(grip);
      say('The lemming sinks its teeth into your thumb when it sees the cage. But you jam it inside anyway. The lemming scampers uneasily around the cage.','一看见鸟笼，旅鼠就咬住你的拇指。你还是把它塞进了笼里。旅鼠在笼里不安地来回乱窜。');
      break;
    case 'drop':
      if(!s.has(live))return false;
      s.drop(live);s.clearFlag(grip);say('You put down the lemming.','你放下了旅鼠。');break;
    default:return false;
  }
  return true;
}
function resolveSnake(s,e,justLanded){
  if(s.hasFlag(snakeGone))return;
  s.destroy(live);s.clearFlag(grip);s.clearFlag(inside);
  s.setFlag(snakeGone);s.clearFlag('ranch_snake_awake');
  s.clearFlag('ranch_snake_returning_from_closet');
  e.print(bil((justLanded?'Then it':'The lemming')+' scrambles through the open closet door, straight into the fangs of the rattlesnake.','旅鼠冲出敞开的壁橱门，一头撞上了响尾蛇的毒牙。'));
  e.print(bil('The lemming twitches for a while as the venom takes effect. Then the snake drags its prize across the floor, shakes its tail once for effect and slithers out of sight.','毒液起了作用，旅鼠抽搐了几下。响尾蛇拖着猎物游过地板，炫耀似的摇了一下尾巴，消失不见了。'));
  s.addScore(3);
  e.print(bil('[Your score just went up by 3 points. The total is now '+s.score+' out of 100.]','[你得了3分，现在共'+s.score+'分，满分100分。]'));
}
export function advanceClosetLemming(s,e,lit){
  if(s.dead||s.hasFlag(snakeGone))return;
  const released=boxed(s)&&s.hasFlag(open)&&e._lemmingBeforeMove!=='hand';
  const slipped=s.has(live)&&e._lemmingBeforeMove==='hand';
  if(s.room==='assembly_room'){
    if(released){
      s.clearFlag(inside);s.destroy(live);
      e.print(bil('The lemming scrambles out of the cage and scurries out of sight.','旅鼠蹿出鸟笼，一溜烟跑没了影。'));
    }
    return;
  }
  if(released||slipped){
    s.clearFlag(inside);s.clearFlag(grip);s.placeItem(live,'closet');
    s.setCnt('closet_drop_lemming',s.turns);
    e.print(slipped?bil('With a desperate lurch, the lemming wiggles from your grasp and plops to the floor.','旅鼠猛地一挣，扑通一声从你手里掉到地板上。'):
      lit?bil('The lemming scrambles out of the cage and plops to the floor.','旅鼠蹿出笼子，扑通一声落在地板上。'):
      bil('You hear the lemming scramble out of the cage and plop to the floor.','你听见旅鼠蹿出笼子，扑通一声落在地板上。'));
  }
  if(!s.inRoom(live)||!s.hasFlag('ranch_snake_awake'))return;
  if(!s.hasFlag('closet_door_closed'))return resolveSnake(s,e,released||slipped);
  if(slipped||e._lemmingBeforeMove==='hand')return;
  if(!lit)e.print(bil('Something is scratching around in the darkness.','黑暗中，有什么东西在窸窸窣窣地抓挠。'));
  else if(released||s.turns===s.cnt('closet_drop_lemming')+1)tremble(s,e);
}
