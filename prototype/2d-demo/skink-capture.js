// Release 12 keeps the glowing splinter at the bottom of the crevice. The
// skink, lamp and player may leave independently. Only the lamp on the
// middle-room floor blocks the animal's route back from the west chamber.
import {lanternView} from './lantern-story.js';

export const SKINK_CREVICE='underground_crevice';
const west='underground_1',middle='underground_2';
const activated='underground_skink_flushed',caught='underground_skink_taken';
const circles='underground_skink_circling',gripped='underground_skink_grip_turn';
const pocketedAt='underground_skink_pocket_turn',lastUpdate='underground_skink_last_turn';
const flag=(s,id)=>s?.hasFlag?.(id) ?? s?.flags?.has?.(id) ?? s?.flags?.includes?.(id) ?? false;
const bil=(en,cn)=>en+'\n\n'+cn;
export const skinkDescription=bil("It's a scaly lizard, four inches long, with big eyes and a little pink mouth.",
  '这只蜥蜴满身鳞片，约有四英寸长，眼睛很大，嘴巴小小的，呈粉红色。');
const tooDeep=thing=>bil("You can't quite reach the "+thing+". The crevice is too deep.",
  '你够不到'+(thing==='skink'?'石龙子':'木片')+'。裂缝太深了。');
const atFeet=[
  bil('The skink scurries blindly around your feet.','石龙子没头没脑地绕着你的双脚打转。'),
  bil('The skink blinks its eyes helplessly.','石龙子无助地眨着眼睛。'),
  bil('The skink is running about underfoot.','石龙子在你脚下跑来跑去。'),
];
const inPocket=[
  bil('The skink squirms in your pocket.','石龙子在你的口袋里扭动。'),
  bil('The skink in your pocket scratches restlessly.','口袋里的石龙子不安地抓挠着。'),
  bil('You can feel the skink moving in your pocket.','你感觉到石龙子在口袋里活动。'),
];
function cue(s,e,lines,key){
  const index=s.cnt(key)%lines.length;
  e.print(lines[index]);s.setCnt(key,index+1);
}
const shake=bil('The skink squirms violently in your hand.','石龙子在你手里剧烈挣扎。');

export function skinkCaptureView(s){
  const at=s?.itemLoc||{};
  const lamp=lanternView(s||{});
  const active=flag(s,activated);
  const lanternInMiddle=lamp.lit && lamp.location===middle;
  let stage='inactive';
  if(active){
    if(at.skink===SKINK_CREVICE)stage='crevice';
    else if(at.skink===middle)stage='middle';
    else if(at.skink===west)stage=flag(s,circles)&&lanternInMiddle?'circling':'west';
    else if(at.skink==='inventory')stage='held';
    else if(at.skink==='pocket')stage='pocket';
    else stage='lost';
  }
  return {active,stage,splinterFixed:at.splinter===SKINK_CREVICE,lanternInMiddle,
    held:stage==='held',pocketed:stage==='pocket',canTake:stage==='circling' && s.room===west,scored:flag(s,caught)};
}

// WAIT ends at the first visible disturbance. The engine has precharged the
// first move by the time it asks for the remaining event window.
export function skinkWaitMoves(s){
  const v=skinkCaptureView(s);
  if(v.held || (s.room===west && ['west','crevice','circling'].includes(v.stage)))return 1;
  if(v.pocketed)return Math.max(1,Math.min(4,s.cnt('underground_skink_next_rustle')-s.turns+1));
  if(s.room===middle && v.stage==='middle')return Math.max(1,Math.min(2,s.cnt('underground_skink_next_scratch')-s.turns+1));
  return null;
}
const commands=[
  ['fit_splinter','splinter',['put splinter in crevice','put splinter into crevice','insert splinter in crevice','把木片塞进裂缝']],
  ['inspect_fixed_splinter','splinter',['examine splinter','观察木片']],
  ['recover_splinter','splinter',['take splinter','take splinter from crevice','取回木片']],
  ['inspect_lit_crevice','crevice',['examine crevice','look in crevice','look inside crevice','search crevice','查看裂缝','往缝里看']],
  ['take_skink','skink',['take skink','take skink out of pocket','take skink from pocket','catch skink','捉住石龙子','抓石龙子','抓蜥蜴','拿起石龙子','拿出石龙子']],
  ['inspect_skink','skink',['examine skink','观察石龙子','查看石龙子','看蜥蜴']],
  ['listen_skink','skink',['listen to skink','听石龙子']],
  ['pocket_skink','skink',['put skink in pocket','put skink into pocket','把石龙子放进口袋']],
  ['drop_skink','skink',['drop skink','扔下石龙子','放下石龙子']],
];
export function parseSkinkCapture(s,raw){
  const t=raw.trim().toLowerCase().replace(/\b(?:the|my) /g,'').replace(/\blizard\b/g,'skink')
    .replace(/^(?:get|pick up) (skink|splinter)$/, 'take $1').replace(/^(?:x|look at) (skink|crevice|splinter)$/,'examine $1');
  const entry=commands.find(([, ,forms])=>forms.includes(t));
  if(!entry)return null;
  const [verb,noun]=entry;
  const view=skinkCaptureView(s);
  if(verb==='fit_splinter'){
    if(s.room!==west || !flag(s,'underground_skink_in_crevice'))return null;
  }else if(!view.active || (noun!=='skink' && s.room!==west))return null;
  return {type:'simple',verb,noun};
}

export function freeSkinkCapture(s,cmd){
  if(!cmd)return null;
  const v=skinkCaptureView(s);
  if(cmd.verb==='fit_splinter' && s.itemLoc?.splinter!=='inventory')
    return bil("You're not holding a splinter.",'你手里没有拿着木片。');
  if(!v.active || cmd.noun!=='skink')return null;
  if(['pocket_skink','drop_skink'].includes(cmd.verb) && !v.held && !v.pocketed && v.canTake)
    return bil("You're not holding a skink.",'你手里没拿着石龙子。');
  if(!v.held && !v.pocketed && !(s.room===west && ['west','circling','crevice'].includes(v.stage))
       && !(v.stage==='middle' && s.room===middle)){
    if(cmd.verb==='listen_skink')return bil("You can't hear any skink here.",'这里听不到石龙子。');
    return bil("You can't see any skink here.",'这里看不到石龙子。');
  }
  return null;
}

// Worn equipment contributes one mass unit. Pocket contents do not add to
// the original carrying total. The witnessed overloaded trip can have room
// for another object by count yet exceed the limit by mass.
const masses={watch:1,credit_card:0,coin:0,small_coin:0,silver_coin:0,paper_bird:1,gnomon:4,bag:2,
  ruby:1,emerald:1,ball:5,umbrella:7,axe:7,splinter:3,lump:10,shroud:4,bandage:2,boots:3,icicle:5,
  garlic:2,lemming:3,honey:1,skink:1,key_barrow:1,cage:6,coconut:4,spade:7,paperback:2,slip:1,
  binoculars:4,key_padlock:1,screwdriver:3,walkie_talkie:5,lantern:4,knife:2};
function loadRefusal(s){
  let weight=1;
  for(const [id,loc] of Object.entries(s.itemLoc)){
    if(id==='skink')continue;
    if(loc==='worn')weight++;
    else if(loc==='inventory')weight+=masses[id]||0;
  }
  if(weight>25)return bil('Your load is too heavy.','你带的东西太重了。');
  if(s.carryCount()>=8)return bil("You're holding too much already.",'你手上已经拿了太多东西。');
  return null;
}

function take(s,e,v){
  if(v.held){e.print(bil("You're already holding the skink.",'你手里已经拿着石龙子。'));return;}
  if(v.stage==='crevice'){e.print(tooDeep('skink'));return;}
  if(!v.canTake && !v.pocketed)return;
  const refusal=loadRefusal(s);
  if(refusal){e.print(refusal);return;}
  s.take('skink');s.clearFlag(circles);s.setCnt(gripped,s.turns);
  if(v.pocketed)e.print(bil('You take the skink out of your pocket.','你从口袋里拿出石龙子。'));
  else if(v.scored)e.print(bil('You take the skink.','你拿起了石龙子。'));
  else e.print(bil('You pick up the skink.','你捉起了石龙子。'));
  if(!v.scored){
    s.setFlag(caught);s.addScore(3);
    e.print(bil('[Your score just went up by 3 points. The total is now '+s.score+' out of 100.]',
      '[你得了 3 分，现在是 '+s.score+' / 100 分。]'));
  }
}

export function handleSkinkCapture(s,e,cmd){
  if(!cmd)return false;
  const v=skinkCaptureView(s);
  if(cmd.verb==='fit_splinter' && s.room===west && s.carrying('splinter') && flag(s,'underground_skink_in_crevice')){
    s.moveItem('splinter',SKINK_CREVICE);s.moveItem('skink',SKINK_CREVICE);s.setFlag(activated);
    e.print(bil("It doesn't look as if the splinter is going to fit. But you twist it harder against the narrow opening, harder...\n\nThunk. The soft wood falls to the bottom of the crevice, filling it with pale light.",
      '木片看起来塞不进去。但你抵着窄口使劲扭，再使劲……\n\n咚。软木掉到了缝底，淡淡的光填满了裂缝。'));return true;
  }
  if(!v.active)return false;
  if(s.room===west && cmd.verb==='inspect_lit_crevice')
    e.print(v.stage==='crevice'?bil('You see a skink and a splinter (providing light) in the crevice.','你看见裂缝里有一只石龙子和一块发光的木片。')
      :bil('You see a splinter (providing light) in the crevice.','你看见一道微光，原来是裂缝里的木片。'));
  else if(s.room===west && cmd.verb==='recover_splinter')e.print(tooDeep('splinter'));
  else if(s.room===west && cmd.verb==='inspect_fixed_splinter')
    e.print(bil('The splinter is about a foot long. Its edges flicker with the eerie phosphorescence of decay.','木片大约有一英尺长，边缘闪烁着朽木特有的幽幽磷光。'));
  else if(cmd.verb==='take_skink')take(s,e,v);
  else if(cmd.verb==='inspect_skink')e.print(v.pocketed?bil("You'll have to take it out of your pocket first.",'你得先把它从口袋里拿出来。'):skinkDescription);
  else if(cmd.verb==='listen_skink')e.print(bil('At the moment, the skink is silent.','此刻，石龙子悄无声息。'));
  else if(cmd.verb==='pocket_skink' && v.held){
    s.toPocket('skink');s.setCnt(pocketedAt,s.turns);s.setCnt('underground_skink_next_rustle',s.turns+1);
    if(s.counters.underground_skink_rustle_seed===undefined)
      s.setCnt('underground_skink_rustle_seed',Math.floor(Math.random()*65536));
    e.print(bil('You put the skink in your pocket. The skink squirms uncomfortably for a moment, then lies still.',
      '你把石龙子放进口袋。它不安地扭动片刻，安静下来。'));
  }else if(cmd.verb==='pocket_skink' && v.pocketed)e.print(bil('The skink is already in your pocket.','石龙子已经在你口袋里了。'));
  else if(cmd.verb==='drop_skink' && v.pocketed)e.print(bil("You'll have to take it out of your pocket first.",'你得先把它从口袋里拿出来。'));
  else if(cmd.verb==='drop_skink' && v.held){
    s.drop('skink');e.print(bil('You drop the skink.','你放下了石龙子。'));
    if(s.room===west && v.lanternInMiddle)s.setFlag(circles);
    if(![west,middle].includes(s.room)){
      s.destroy('skink');e.print(bil('The skink scurries out of sight.','石龙子飞快地跑出了视野。'));
    }
  }else return false;
  return true;
}

function flee(s,e){
  s.clearFlag(circles);
  if(s.room===west && s.chapter==='underground'){
    s.moveItem('skink',SKINK_CREVICE);
    e.print(bil('With a sudden lurch, the skink wiggles out of your grasp and scurries into the lighted crevice.',
      '石龙子猛地一扭，从你手中挣脱，窜回发亮的裂缝。'));
  }else if(s.room===middle && s.chapter==='underground'){
    s.moveItem('skink',west);
    e.print(bil('With a sudden lurch, the skink wiggles out of your grasp and scurries away to the west.',
      '石龙子猛地一扭，从你手中挣脱，向西逃去。'));
  }else{
    s.destroy('skink');
    e.print(bil('With a sudden lurch, the skink wiggles out of your grasp and scurries out of sight.',
      '石龙子猛地一扭，从你手中挣脱，很快便跑得无影无踪。'));
  }
}

export function advanceSkinkCapture(s,e){
  const v=skinkCaptureView(s);
  if(!v.active || s.dead || s.counters[lastUpdate]===s.turns)return;
  s.setCnt(lastUpdate,s.turns);
  if(v.held){
    if(s.cnt(gripped)===s.turns)e.print(shake);
    else flee(s,e);
    return;
  }
  if(v.pocketed){
    if(s.turns>s.cnt(pocketedAt) && s.turns>=s.cnt('underground_skink_next_rustle')){
      cue(s,e,inPocket,'underground_skink_pocket_cue');
      // The original leaves a quiet move, then has a one-in-two chance each
      // move. Store the next cue so saving and reloading cannot reroll it.
      let seed=s.cnt('underground_skink_rustle_seed'),delay=1;
      do{
        seed=(25173*seed+13849)%65536;
        delay++;
      }while(seed<32768);
      s.setCnt('underground_skink_rustle_seed',seed);
      s.setCnt('underground_skink_next_rustle',s.turns+delay);
    }
    return;
  }
  if(s.chapter!=='underground')return;
  if(s.room===middle && v.stage==='middle'){
    const lamp=lanternView(s);
    if(lamp.lit && [middle,'inventory','worn'].includes(lamp.location)){
      s.moveItem('skink',west);
      e.print(bil('The skink blinks helplessly in the beam of the lantern, and scrambles away down the west tunnel.',
        '石龙子被灯光照得直眨眼，慌忙向西侧隧道逃去。'));
    }else if(s.turns>=s.cnt('underground_skink_next_scratch')){
      cue(s,e,[
        bil('Something is scratching around in the darkness.','黑暗里有什么东西在窸窸窣窣地抓挠。'),
        bil('You can hear something scrambling around your feet.','你听见有什么东西在脚边乱窜。'),
        bil('You hear a scrambling noise underfoot.','脚下传来一阵细碎的爬动声。'),
      ],'underground_skink_dark_cue');
      s.setCnt('underground_skink_next_scratch',s.turns+2);
    }
    return;
  }
  if(s.room!==west || !['west','circling','crevice'].includes(v.stage))return;
  if(v.stage==='circling'){cue(s,e,atFeet,'underground_skink_feet_cue');return;}
  s.clearFlag(circles);
  const fromCrevice=v.stage==='crevice';
  const intro=fromCrevice?'The skink scrambles out of the lighted crevice, slips between your legs and ':'The skink ';
  const introCn=fromCrevice?'石龙子从发亮的缝里爬出来，从你两腿之间钻过，':'石龙子';
  e.print(bil(intro+'scurries away into the east tunnel.',introCn+'向东侧隧道逃去。'));
  if(v.lanternInMiddle){
    s.moveItem('skink',west);s.setFlag(circles);
    e.print(bil('A moment later it reappears, blinking helplessly from the glow of the lantern.\n\nWith no place to hide, the flummoxed skink runs in circles at your feet.',
      '片刻之后，它又出现了，被灯光照得直眨眼。\n\n无处藏身的石龙子乱了阵脚，在你脚边打起转来。'));
  }else s.moveItem('skink',middle);
}
