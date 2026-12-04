import {ROOMS as previous} from '../js/data/japan.js';
import {ITEMS} from './exploration-items.js';
import {moorDoorOpen} from './islet-shadow.js';

export const JAPAN_AIR='japan_thin_air', JAPAN_SANDPILE='japan_sandpile', AIR_ENDING='japan_air_terminal_river';
const landed='japan_air_landed',inPile='japan_standing_in_sandpile';
const bil=(en,cn)=>en+'\n\n'+cn;
const tooWide=bil("You'll never fit through the door with that open umbrella.",'伞撑着，你根本挤不进那扇门。');
const wingless=bil('Unassisted flight is not one of your talents.','你没有凭空飞行的本领。');
export const airEndingIntro=bil('The wind in your ears becomes a roar as you plunge faster towards the city below. You close your eyes for the last few hundred feet.',
  '你朝下方的城市越坠越快，耳边的风声变成了轰鸣。离地只剩几百英尺时，你闭上了眼睛。');
const landedText=bil("The umbrella snaps open and nearly flies to pieces in the fury of your descent. But a sympathetic breeze fills the cloth panels with air, and your death-plunge slows to a leisurely drift.\n\nThe city below draws closer. You glimpse a river, railroad tracks, streets busy with horses and bicycles, a playground...\n\nCRUNCH.",
  '雨伞啪地撑开，下坠的劲风几乎要把它撕碎。好在一阵风鼓起伞面，你的急坠慢了下来，成了悠悠的飘落。\n\n下方的城市越来越近。你瞥见河流、铁轨、车马和自行车穿梭的街道，还有一处游乐场……\n\n咔嚓。');
const playground=bil("A set of children's swings moves slowly back and forth in the humid breeze. Behind them stands a long building, its windows hung with flowers and birds folded from colored paper.\n\nMounds of dirt are heaped around a dark opening to the east. It appears to be a shelter of some kind.\n\nSeveral small children are happily chasing dragonflies north of the swing set. Turning south, you see a group of adults (schoolteachers, by the looks of them), wearily digging another shelter like the first.",
  '几架儿童秋千在潮湿的微风中轻轻摇晃。后面是一幢长屋，窗上挂着彩纸折成的花和鸟。\n\n东边一个黑黢黢的洞口四周堆着土，看起来像个避难所。\n\n秋千北边，几个孩子正开心地追逐蜻蜓。向南望去，一群看起来像老师的大人正在疲惫地挖掘另一个同样的避难所。');

export function moorJapanExit(s){
  return {to:JAPAN_AIR,when:state=>moorDoorOpen(state) && !(state.carrying('umbrella') && state.hasFlag('umbrella_open')),
    fail:state=>moorDoorOpen(state)?tooWide:bil('The white door is closed.','白门关着。'),
    text:bil('You pass the threshold of the white door...\n\n... and step into empty air.','你跨过白门的门槛……\n\n……一脚踩进空中。'),
    act(state){state.chapter='japan';state.setFlag('chapter_japan_entered');state.setFlag('wabe_to_japan_used');
      state.setFlag('japan_air_entered');state.setCnt('japan_air_entry_turn',state.turns);}};
}

export function sandpileItems(s){
  return Object.keys(s.itemLoc||{}).filter(id=>s.itemLoc[id]===JAPAN_SANDPILE);
}
const propName=id=>id==='cage'?'birdcage':(ITEMS[id]?.aliases?.[0]||id);
function contents(s){
  const items=sandpileItems(s);
  // In the original, items are transferred off the player's stack onto the
  // sand. The parasol leads the observed descriptions after this landing.
  if(items.includes('umbrella'))items.splice(0,0,...items.splice(items.indexOf('umbrella'),1));
  const names=items.map(id=>{const name=propName(id);return (/^[aeiou]/i.test(name)?'an ':'a ')+name;});
  const en=names.length<2?names[0]:names.slice(0,-1).join(', ')+' and '+names.at(-1);
  return {en,cn:items.map(id=>ITEMS[id]?.cn||id).join('、')};
}
function pileLine(s,arriving){
  const {en,cn}=contents(s);
  if(arriving)return bil("Somewhat shaken, you rise to your feet in a child's sandpile."+(en?' In the pile you see '+en+'.':''),
    '你惊魂未定，从孩子们的沙堆里站了起来。'+(cn?'沙堆里有'+cn+'。':''));
  const inside=s.hasFlag(inPile);
  return bil((inside?'Aside from yourself, you see ':'You see ')+(en||'nothing unusual')+' in the sandpile.',
    (inside?'除了你自己，':'')+(cn?'沙堆里有'+cn+'。':'沙堆里没有什么特别的东西。'));
}
function airDescription(s){
  const fresh=s.turns===s.cnt('japan_air_entry_turn');
  return bil((fresh?"You're fourteen hundred feet above a small city, falling straight down at a velocity of seventy miles an hour."
    :"You're several hundred feet above a small city, falling straight down at a velocity of a hundred and thirty miles an hour.")
    +' A white door is dwindling away in the sky overhead.',
    (fresh?'你在一座小城上方一千四百英尺处，正以每小时七十英里的速度直直坠落。':'你在一座小城上方几百英尺处，正以每小时一百三十英里的速度直直坠落。')+'头顶天空中的白门越来越小。');
}
export const ROOMS={...previous,
  [JAPAN_AIR]:{name:'Thin Air',cn:'高空',desc:airDescription,exits:()=>({}),events:[]},
  playground:{...previous.playground,desc:s=>s.hasFlag(landed)?playground:previous.playground.desc(s),
    onEnter(s,e){previous.playground.onEnter(s,e);
      if(s.hasFlag('japan_air_just_landed')){s.clearFlag('japan_air_just_landed');e.print(pileLine(s,true));}
    }},
  shelter:{...previous.shelter,onEnter(s,e){s.clearFlag(inPile);previous.shelter.onEnter?.(s,e);}},
};

const pileNames=['sandpile','pile','sand','沙堆','沙子'];
export function parseJapanAir(s,raw){
  const t=raw.trim().toLowerCase();
  if(![JAPAN_AIR,'moor','playground'].includes(s.room))return null;
  if(s.room==='playground' && !s.hasFlag(landed))return null;
  const umbrella=t.match(/^(open|close|examine) (?:the )?umbrella$/);
  if(umbrella || ['撑伞','打开雨伞','撑开雨伞','收伞','收起雨伞','观察雨伞'].includes(t))
    return {type:'simple',verb:umbrella?.[1]||(/收/.test(t)?'close':/观察/.test(t)?'examine':'open'),noun:'umbrella'};
  if(s.room===JAPAN_AIR){
    if(/^(?:enter (?:the )?(?:white )?door|进入白门)$/.test(t))return {type:'simple',verb:'enter',noun:'white door'};
    return null;
  }
  if(s.room!=='playground')return null;
  if(/^(?:(?:open|enter|examine|look at) (?:the )?(?:white )?door|(?:查看|观察|打开|进入)白门)$/.test(t))
    return {type:'simple',verb:'japan_ground_door',noun:'white door'};
  if(/^(?:(?:ride|mount|board|climb on) (?:the )?(?:paper |giant )?bird|骑(?:上)?纸鸟)$/.test(t))
    return {type:'simple',verb:'ride',noun:'bird'};
  const see=t.match(/^(?:look in|look inside|examine|查看|观察)\s*(?:the )?(.+)$/);
  if(see && pileNames.includes(see[1]))return {type:'simple',verb:'inspect_sand',noun:'sandpile'};
  const take=t.match(/^(?:take |get |pick up |拿起|拿|取回)(?:the )?(.+?)(?: (?:out of|from) (?:the )?(?:sandpile|pile))?$/);
  if(!take)return null;
  const id=sandpileItems(s).find(id=>take[1]===id||ITEMS[id]?.aliases?.includes(take[1]));
  return id?{type:'simple',verb:'take',noun:id,japanSand:true}:null;
}

export function freeJapanAirAction(s,cmd){
  if(!cmd)return null;
  if(s.room==='playground' && s.hasFlag(landed)){
    if(cmd.dir==='out')return bil('[Which way do you want to go out?]','[你想往哪个方向出去？]');
    if(cmd.verb==='japan_ground_door')return bil("You can't see the door from here.",'从这里看不到白门。');
  }
  if(s.room===JAPAN_AIR){
    if(cmd.type==='direction'){
      if(cmd.dir==='d')return bil("You're going that way whether you like it or not.",'你愿意也好，不愿意也好，反正正往下掉。');
      if(cmd.dir==='out')return bil("You're already outside.",'你已经在外面了。');
      if(cmd.dir==='in')return bil("You can't go that way.",'你没法朝那儿走。');
      return wingless;
    }
    if(cmd.noun==='girl')return bil("You can't see any girl here.",'这里看不到女孩。');
    if(cmd.noun==='umbrella' && !s.has('umbrella'))return bil("You can't see any umbrella here.",'这里看不到雨伞。');
  }
  return null;
}

export function handleJapanAirAction(s,e,cmd){
  if(!cmd)return false;
  if(s.room==='playground' && s.hasFlag(landed)){
    if(cmd.verb==='ride' && ['bird','paper_bird','paper bird'].includes(cmd.noun) && !s.hasFlag('scored_paper_to_girl')){
      e.print(bil("You can't ride that.",'你没法骑它。'));return true;
    }
    if(cmd.verb==='inspect_sand'){e.print(pileLine(s,false));return true;}
    if(cmd.japanSand && s.itemAt(cmd.noun)===JAPAN_SANDPILE){
      if(s.carryCount()>=8)e.print(bil("You're holding too much already.",'你手上已经拿了太多东西。'));
      else{s.take(cmd.noun);e.print(bil('You take the '+propName(cmd.noun)+' out of the sandpile.','你从沙堆里拿起'+ITEMS[cmd.noun].cn+'。'));}
      return true;
    }
  }
  if(s.room===JAPAN_AIR && cmd.verb==='enter' && ['white door','door'].includes(cmd.noun)){e.print(wingless);return true;}
  if(s.room===JAPAN_AIR && cmd.verb==='examine' && ['white door','door'].includes(cmd.noun)){
    e.print(bil("Little can be seen from where you're falling.",'从你下坠的位置看不清多少东西。'));return true;
  }
  if(cmd.noun!=='umbrella'||!['open','close','examine'].includes(cmd.verb) ||
     !(s.room===JAPAN_AIR||s.room==='moor'||(s.room==='playground' && s.hasFlag(landed))))return false;
  if(cmd.verb==='examine'){
    if(!s.has('umbrella') && s.itemAt('umbrella')!==JAPAN_SANDPILE && !s.inRoom('umbrella'))return false;
    const open=s.hasFlag('umbrella_open');
    e.print(open
      ?bil('The open umbrella\'s handle is carved in the shape of a parrot\'s head, and the slogan "All prams lead to the Kensington Gardens" is printed around the outside.',
        '撑开的雨伞有个鹦鹉头形状的手柄，伞面外缘印着一句标语：“所有婴儿车都通往肯辛顿花园。”')
      :bil("The closed umbrella's handle is carved in the shape of a parrot's head.",'收拢的雨伞有个鹦鹉头形状的手柄。'));
    return true;
  }
  if(!s.carrying('umbrella')){
    if(s.itemAt('umbrella')!==JAPAN_SANDPILE && !s.inRoom('umbrella'))return false;
    e.print(bil("You're not holding the umbrella.",'你手里没有拿着雨伞。'));return true;
  }
  const open=cmd.verb==='open';
  if(open===s.hasFlag('umbrella_open')){
    e.print(open?bil("It's already open.",'伞已经撑开了。'):bil("It's already closed.",'伞已经收起了。'));return true;
  }
  if(open)s.setFlag('umbrella_open');else s.clearFlag('umbrella_open');
  if(open && s.room===JAPAN_AIR){
    e.print(landedText);
    const dropped=Object.entries(s.itemLoc).filter(([id,loc])=>loc==='inventory' && id!=='honey');
    dropped.forEach(([id],index)=>{s.setCnt('japan_sand_slot_'+id,index);s.moveItem(id,JAPAN_SANDPILE);});
    s.setFlag(landed);s.setFlag(inPile);s.setFlag('japan_air_just_landed');e.moveTo('playground');
  }else e.print(open?bil('You open the umbrella.','你撑开雨伞。'):bil('You close the umbrella.','你收起雨伞。'));
  return true;
}

export function advanceJapanAir(s,e,startedRoom){
  if(startedRoom!==JAPAN_AIR || s.room!==JAPAN_AIR || s.dead)return;
  s.dead=true;s.setFlag(AIR_ENDING);e.print(airEndingIntro);
}
