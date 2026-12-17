import {meetSnake} from './roadrunner-standoff.js';
import {snakeGone,alarmCagedLemming,advanceClosetLemming} from './closet-lemming.js';
const closetId='closet';
const assembly='assembly_room';
const shut='closet_door_closed';
const front='front_deck_right_door_open';
const awake='ranch_snake_awake';
const bitten='ranch_snake_bitten';
const grace='ranch_snake_warning_turn';
const struck='ranch_snake_bite_turn';
const fromCloset='ranch_snake_returning_from_closet';
const closetNouns=['closet door','壁橱门'];
const frontNouns=['front door','前门'];
const doorNouns=['door','门'];
const animal=['snake','rattlesnake','蛇','响尾蛇'];
const closedText='The closet door is closed.\n\n壁橱门关着。';
const closedFront='The front door is closed.\n\n前门关着。';
const dark="It's too dark to see.\n\n四周太暗，看不清。";
const atDoor="The rattlesnake lurks just outside the open door. It looks as if it's about to strike!\n\n响尾蛇就在敞开的门外，眼看就要扑过来了！";
const alert="The rattlesnake rears its wedge-shaped head. It looks as if it's about to strike!\n\n响尾蛇昂起楔形的头，眼看就要扑过来了！";
const retreat='You beat a hasty retreat from the rattlesnake.\n\n你赶紧避开响尾蛇，退了出去。';
const snakeBehind='Luckily, the rattlesnake is on the other side of the closet door.\n\n幸好，响尾蛇在壁橱门另一边。';
function flag(s,key) {
  return s.hasFlag?.(key) ?? s.flags?.has?.(key) ?? s.flags?.includes?.(key) ?? false;
}
function illuminatesCloset(s,id) {
  const loc=s.itemLoc?.[id];
  return loc==='inventory'||loc===closetId;
}
export function closetView(s) {
  const doorOpen=!flag(s,shut),frontOpen=flag(s,front);
  const lit=doorOpen || illuminatesCloset(s,'splinter') || (flag(s,'lantern_on') && illuminatesCloset(s,'lantern'));
  let snake='absent';
  if(flag(s,bitten)) snake='bitten';
  else if(flag(s,awake)&&!flag(s,snakeGone)) {
    if(s.room===assembly) snake='warning';
    if(s.room===closetId && doorOpen) snake='atDoor';
  }
  return {doorOpen,frontOpen,lit,snake};
}

// Listening at the closed door is distinct from looking at it. In darkness
// the player can still touch it, and the snake remains on the far side.
const doorSenses=[
  {id:'closet-listen',label:'贴门听',command:'listen to door'},
  {id:'closet-touch',label:'摸索门板',command:'touch door'},
  {id:'closet-knock',label:'敲敲门',command:'knock on door'},
];
export function closetChoices(s,input) {
  if(s.room!==closetId || !flag(s,shut) || s.dead || flag(s,bitten))return [];
  if(closetView(s).lit){
    if(input==='look')return [
      {id:'closet-south',label:'向南看',command:'look south'},
      {id:'closet-floor',label:'看地板',command:'examine floor'},
      {id:'closet-ceiling',label:'看天花板',command:'examine ceiling'},
    ];
    if(['look south','examine door','examine closet door'].includes(input))return [
      {id:'closet-under',label:'看门缝',command:'look under door'},
      {id:'closet-through',label:'往门外看',command:'look through door'},
      doorSenses[0],
    ];
    if(input==='examine floor')return [
      {id:'closet-feel-floor',label:'摸摸地板',command:'touch floor'},
      ...(s.inRoom('splinter')?[{id:'closet-wood',label:'细看木片',command:'examine splinter'}]:[]),
    ];
    if(input==='examine splinter'&&s.carrying('splinter'))
      return [{id:'closet-pocket',label:'试着收进口袋',command:'put splinter in pocket'}];
  }
  if(input==='listen to door')return [
    ...(flag(s,awake)?[{id:'closet-snake',label:'听蛇的动静',command:'listen to snake'}]:[]),
    {id:'closet-quiet',label:'静听四周',command:'listen'},
  ];
  if(!['close closet door','close door','examine closet door','examine door','look','s','out','listen',
    'listen to snake','knock on door','touch door'].includes(input))return [];
  return doorSenses.filter(choice=>choice.command!==input);
}
export function parseClosedCloset(s,text) {
  if(s.room!==closetId || !flag(s,shut) || flag(s,bitten))return null;
  const action=(noun)=>({type:'simple',verb:'closet_sense',noun});
  const key=text.replace(/\bthe /g,'').replace(/\bcloset door$/,'door');
  switch(key) {
    case 'listen':case '听':case '静听':return action('quiet');
    case 'listen to door':case '听门':case '贴门听':return action('listen');
    case 'knock on door':case '敲门':return action('knock');
    case 'touch door':case 'feel door':case '摸门':return action('feel');
    case 'listen to snake':case 'listen to rattlesnake':case '听蛇':case '听响尾蛇':
      return flag(s,awake)||flag(s,snakeGone)?action('snake'):null;
    case 'listen to roadrunner':case '听走鹃':return action('bird');
    case 'look through door':case '透过门看':return action('through');
    case 'look around':case '环顾四周':return {type:'meta',cmd:'look'};
    case 'look up':case '抬头看':return action('up');
    case 'look down':case '低头看':return {type:'simple',verb:'bedroom_observe',noun:'floor',observation:'inspect'};
    case 'look south':case '向南看':return action('south');
    case 'look north':case '向北看':case 'look west':case '向西看':case 'look east':case '向东看':return action('elsewhere');
    case 'look under door':case '看门缝':case '看门底':return action('under');
    case 'look behind door':case '看门后':return action('through');
    case 'examine ceiling':case 'look at ceiling':case '看天花板':return action('ceiling');
    case 'examine darkness':case '观察黑暗':return action('darkness');
    case 'examine wall':case 'examine walls':case '查看墙壁':return action('walls');
    case 'look at south wall':case 'examine south wall':case '查看南墙':return action('southWall');
    case 'put splinter in pocket':case '把木片放进口袋':return action('pocket');
    case 'take splinter from pocket':case '从口袋取出木片':return action('unpack');
    default:return null;
  }
}

const senseTexts={
  quiet:"You don't hear anything unusual.\n\n你没听见什么异响。",
  listen:'At the moment, the closet door is silent.\n\n此刻，壁橱门那边一片寂静。',
  knock:"There's no answer.\n\n没有回应。",
  feel:"Fiddling with the closet door wouldn't do anything useful.\n\n在壁橱门上摸索也没什么用。",
  through:closedText,
  up:"You don't see anything unusual.\n\n你没看到什么异常。",
  under:"You don't see anything unusual under the closet door.\n\n壁橱门下的缝隙里没什么异样。",
  ceiling:"You don't see anything unusual about the ceiling.\n\n天花板上没什么异样。",
  darkness:'"Fool," sniggers a voice in your ear.\n\n“傻瓜。”一个声音在耳边窃笑。',
  pocket:'The splinter is too big to fit in your pocket.\n\n木片太大了，塞不进口袋。',
  unpack:"The splinter isn't in your pocket.\n\n木片不在口袋里。",
  south:'You see the closet door that way.\n\n你往那边看，能看到壁橱门。',
  elsewhere:"You don't see anything unusual in that direction.\n\n那个方向没什么异样。",
};
const holdingWood="You're already holding the splinter.\n\n木片已经在你手里了。";
const senseEvents=Object.entries(senseTexts).map(([noun,reply])=>({
  id:'closet_sense_'+noun,match:{verb:['closet_sense'],noun:[noun]},
  text(s){
    if((noun==='south'||noun==='elsewhere')&&!closetView(s).lit)return dark;
    if(noun==='unpack'&&s.carrying('splinter'))return holdingWood;
    return reply;
  },
}));
const wood=['splinter','木片','碎片'];
const woodEvents=[
  {id:'closet_examine_wood',match:{verb:['examine'],noun:wood},when:s=>illuminatesCloset(s,'splinter'),
    text:'The splinter is about a foot long. Its edges flicker with the eerie phosphorescence of decay.\n\n木片约一英尺长，边缘闪烁着腐朽的诡异磷光。'},
  {id:'closet_drop_wood',match:{verb:['drop'],noun:wood},when:s=>s.carrying('splinter'),
    act:s=>s.drop('splinter'),text:'You drop the splinter.\n\n你放下了木片。'},
  {id:'closet_holding_wood',match:{verb:['take'],noun:wood},when:s=>s.carrying('splinter'),text:holdingWood},
  {id:'closet_take_wood',match:{verb:['take'],noun:wood},when:s=>s.inRoom('splinter')&&s.carryCount()<8,
    act:s=>s.take('splinter'),text:'Taken.\n\n你拿起了木片。'},
];

// These refusals are parser/visibility responses in the original. A boundary
// label or an unrecognized direction must never spend the player's escape turn.
export function closetFreeResponse(s,cmd) {
  if(!cmd || (s.room!==assembly && s.room!==closetId)) return null;
  if(s.hasFlag(snakeGone)&&animal.includes(cmd.noun))return "The rattlesnake isn't here anymore.\n\n响尾蛇已经游走了。";
  const {doorOpen,frontOpen,lit}=closetView(s);
  if(cmd.type==='direction') {
    if(s.room===closetId) {
      if(cmd.dir==='s'||cmd.dir==='out') return doorOpen?null:closedText;
      if(cmd.dir==='in') return "You're in the closet as far as you can go.\n\n壁橱里已经没有更深处可去了。";
      return "There's no exit that way.\n\n那边没有出口。";
    }
    if(cmd.dir==='in') return '[Which way do you want to go in?]\n\n[你想往哪个方向进去？]';
    if(cmd.dir==='out') return '[Which way do you want to go out?]\n\n[你想往哪个方向出去？]';
    if(cmd.dir==='e') return frontOpen?null:closedFront;
    if(cmd.dir==='n') return doorOpen?null:closedText;
    if(cmd.dir!=='w' && cmd.dir!=='s') return "There's no exit that way.\n\n那边没有出口。";
  }
  if(s.room===closetId) {
    if(cmd.verb==='closet_lemming'&&['drop','return'].includes(cmd.action)&&!s.has('lemming'))
      return "You're not holding a lemming.\n\n你手里没有旅鼠。";
    if(!lit&&(cmd.verb==='look_in_cage'||cmd.verb==='closet_lemming'&&cmd.action==='examine'))return dark;
    if(!lit && cmd.verb==='bedroom_observe' && cmd.noun==='floor' && cmd.observation!=='touch')return dark;
    if(!lit && cmd.verb==='take' && wood.includes(cmd.noun))return dark;
    if(cmd.verb==='closet_sense'){
      if(cmd.noun==='bird')return lit?"You can't hear any roadrunner here.\n\n这里听不到走鹃的动静。":dark;
      if(!lit && ['up','under','through','ceiling','walls','southWall','darkness','pocket','unpack'].includes(cmd.noun))return dark;
      if(cmd.noun==='walls')return "[You don't need to refer to the wall to complete this story.]\n\n[通关不需要指认这面墙。]";
      if(cmd.noun==='southWall')return "You can't see any south wall here.\n\n这里看不到南墙。";
      if(cmd.noun==='pocket'&&!s.carrying('splinter'))return "You're not holding a splinter.\n\n你手里没有木片。";
    }
    if(!lit && (cmd.cmd==='look'||cmd.verb==='examine'||cmd.verb==='read')) return dark;
    if(frontNouns.includes(cmd.noun)) return "You can't see any front door here.\n\n这里看不到前门。";
    if(!doorOpen && animal.includes(cmd.noun)) return snakeBehind;
  }
  if(s.hasFlag(bitten) && animal.includes(cmd.noun)) return "The rattlesnake isn't here anymore.\n\n响尾蛇已经游走了。";
  return null;
}

function warn(s,eng,inside) {
  s.setCnt(grace,s.turns);
  if(inside) {eng.print(atDoor);alarmCagedLemming(s,eng);return;}
  const initial=!s.hasFlag(awake);
  s.setFlag(awake);
  if(initial) {
    eng.print('You turn to face an urgent noise behind you. Your heart skips a beat. Two tiny eyes, bright with hunger, black with menace, are glaring at you from only a few feet away.\n\n背后骤然响起一阵响动。你转过身，心跳漏了一拍。几英尺外，一双小眼睛正盯着你，黑亮的眼里满是饥饿与敌意。');
    eng.print("You hear the noise again. It's like a pebble in an empty can.\n\n那声音又来了，像一颗小石子在空罐里摇响。");
  }
  meetSnake(s,eng);
  eng.print(initial?alert:"The rattlesnake flicks its tongue in and out. It looks as if it's about to strike!\n\n响尾蛇不断吞吐着舌头，眼看就要扑过来了！");
  alarmCagedLemming(s,eng);
}

function bite(s,eng) {
  s.setFlag(bitten);
  s.setCnt(struck,s.turns);
  eng.print('The rattlesnake strikes your ankle like lightning, recoils in an instant and slithers out of sight.\n\n响尾蛇闪电般咬中你的脚踝，随即缩身，游出了视线。');
  eng.print("Sobbing with pain and shock, you peer at the tender wound. It's already beginning to swell.\n\n你又疼又惊，抽泣着低头看伤口。那里已经开始肿起来了。");
}
function finishBite(s,eng) {
  if(!s.hasFlag(bitten) || s.cnt(struck)>=s.turns) return false;
  const outside=s.room==='front_deck';
  eng.die('The throbbing fire in your ankle overcomes you. Moaning with despair, you sink helplessly to the '+(outside?'ground':'floor')+'.\n\n脚踝一阵阵灼痛，你再也支撑不住，绝望地呻吟着倒在了地上。');
  return true;
}
// The only places a player can arrive in their single intervening turn after
// the bite are the two encounter rooms and these three adjacent rooms.
export function afterClosetBite(room,id) {
  return {...room,onTurn(s,eng) {
    if(s.room!==id) return;
    if(!finishBite(s,eng)) room.onTurn?.(s,eng);
  }};
}
function encounterTurn(s,eng) {
  if(finishBite(s,eng) || s.hasFlag(bitten) || s.hasFlag(snakeGone)) return;
  if(!s.hasFlag(awake)) {
    if(s.room===assembly) warn(s,eng,false);
    return;
  }
  const danger=s.room===assembly||!s.hasFlag(shut);
  if(danger && s.cnt(grace)!==s.turns) {
    if(s.itemAt('lemming')==='cage'&&s.hasFlag('cottage_cage_open')&&(s.has('cage')||s.inRoom('cage')))
      eng.print('The lemming cowers in the cage, trembling violently.\n\n旅鼠蜷缩在笼里，剧烈地颤抖着。');
    bite(s,eng);
  }
  advanceClosetLemming(s,eng,closetView(s).lit);
}

function mutateDoor(s,e,open) {
  if(open===!s.hasFlag(shut)) return e.print(open?"It's already open.\n\n门已经开着了。":"It's already closed.\n\n门已经关着了。");
  if(open) {
    s.clearFlag(shut);
    e.print('You open the closet door.\n\n你打开了壁橱门。');
    if(s.room===closetId && s.hasFlag(awake) && !s.hasFlag(bitten)) warn(s,e,true);
  } else {
    s.setFlag(shut);
    e.print('You close the closet door.\n\n你关上了壁橱门。');
    if(s.room===closetId && !closetView(s).lit) e.print("It's completely dark.\n\n四周一片漆黑。");
  }
}

function doorEvents(id) {
  const noun=id===closetId?[...closetNouns,...doorNouns]:closetNouns;
  return [
    {id:id+'_inspect_closet_door',match:{verb:['examine'],noun},text:s=>s.hasFlag(shut)
      ?'It looks as if the closet door is closed.\n\n壁橱门关着。':'It looks as if the closet door is open.\n\n壁橱门开着。'},
    ...['open','close'].map(verb=>({id:id+'_'+verb+'_closet_door',match:{verb:[verb],noun},act:(s,e)=>mutateDoor(s,e,verb==='open'),text:''})),
    {id:id+'_inspect_rattlesnake',match:{verb:['examine'],noun:animal},when:s=>s.hasFlag(awake)&&!s.hasFlag(bitten),
      text:'All you can see are those tiny black eyes, glaring.\n\n你只能看见那双乌黑的小眼睛，正死死地盯着你。'},
  ];
}
function block(s,id,target,door,fail) {
  const result={to:id,when:()=>false,fail};
  if(s.hasFlag(door+'_crossed')) result.rememberedTo=target;
  return result;
}
function leaveOuter(target) {
  return {to:target,act(st,eng){
    if(st.hasFlag(awake)&&!st.hasFlag(bitten)) eng.print(retreat);
    if(target===closetId) st.setFlag(shut+'_crossed');
  }};
}

const windows=['window','windows','窗','窗户','窗子'];
const windowEvents=[
  {id:'assembly_examine_window',match:{verb:['examine'],noun:windows},
    text:'The windows are closed and sealed with tape.\n\n两扇窗都关着，边缘用胶带封住了。'},
  {id:'assembly_look_through_window',match:{verb:['look'],noun:['through window','through the window','through windows','through the windows']},
    text:"Little can be seen from where you're standing.\n\n从你站的地方往外看，看不清什么。"},
  {id:'assembly_open_window',match:{verb:['open'],noun:windows},
    text:'The tape on the windows prevents this.\n\n窗上的胶带封得严实，窗户打不开。'},
  {id:'assembly_examine_tape',match:{verb:['examine'],noun:['tape','胶带','封条']},
    text:"You don't see anything unusual about the tape.\n\n这胶带看起来没什么特别。"},
];

export function closetRooms(outer,inner) {
  return {
    [assembly]:{...outer,
      exits(s) {
        return {...outer.exits(s),
          n:s.hasFlag(shut)?block(s,assembly,closetId,shut,closedText):leaveOuter(closetId),
          e:s.hasFlag(front)?leaveOuter('front_deck'):block(s,assembly,'front_deck',front,closedFront),
          w:leaveOuter('nw_room'),s:leaveOuter('se_room')};
      },
      onEnter(s,e) {
        if(s.hasFlag(bitten)||s.hasFlag(snakeGone)) return;
        if(s.hasFlag(fromCloset)) {s.clearFlag(fromCloset); return;}
        warn(s,e,false);
      },
      onTurn(s,e){if(s.room!==assembly) return;encounterTurn(s,e);},
      events:[...doorEvents(assembly),...windowEvents,...outer.events],
    },
    [closetId]:{...inner,
      desc(s){return closetView(s).lit ? inner.desc(s) : dark;},
      exits(s) {
        const back=s.hasFlag(shut)?block(s,closetId,assembly,shut,closedText):{to:assembly,act(st){
          if(st.hasFlag(awake)&&!st.hasFlag(bitten)) st.setFlag(fromCloset);
        }};
        return {...inner.exits(s),s:back,out:back};
      },
      onEnter(s,e){if(s.hasFlag(awake)&&!s.hasFlag(bitten)&&!s.hasFlag(shut)) warn(s,e,true);},
      onWait(s){if(s.hasFlag(shut) && !s.hasFlag(bitten)&&!s.inRoom('lemming')&&!s.has('lemming')) s.turns+=3;},
      onTurn(s,e){if(s.room!==closetId) return;encounterTurn(s,e);},
      events:[...doorEvents(closetId),...senseEvents,...woodEvents],
    },
  };
}
