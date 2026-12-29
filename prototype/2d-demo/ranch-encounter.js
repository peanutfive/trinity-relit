import {roadrunnerView} from './roadrunner-story.js';
import {DESERT_ENDING,shepherdPresent,watchTravelBudget} from './desert-clock.js';
import {BLOCKHOUSE,DOG_ENDING} from './blockhouse-story.js';
import {southernDesertOrigin,SOUTHERN_DESERT,CROSSROADS_SOUTHERN_DESERT} from './south-desert-story.js';
import {JUNCTION_WESTERN_DESERT} from './junction-western-desert-story.js';
import {indoorFloorPoint} from './ranch-floor-items.js';
import {RANCH_CLOSET_LAYOUT} from './ranch-closet-layout.js';

// The safest retry is outside the room, before the bird or the snake reacts.
// Both the live engine and an exported save can be checked without running an event.
const has=(s,id)=>s.hasFlag?.(id)??s.flags.includes(id);
const bitten=s=>has(s,'ranch_snake_bitten');
const gone=s=>has(s,'ranch_snake_gone');
const inside=s=>s.room==='assembly_room'||s.room==='closet';

export function atEncounterEntrance(s){
  if(s.chapter==='desert')return !s.dead &&
    (s.room==='tower_desert_crossroads'||s.room===JUNCTION_WESTERN_DESERT) &&
    Number.isSafeInteger(s.counters?.desert_clock_arrival_turn) && roadrunnerView(s).visible;
  return s.chapter==='ranch' && !s.dead && !bitten(s) && !gone(s) &&
    (s.room==='nw_room'||s.room==='se_room'||
      (s.room==='front_deck' && has(s,'front_deck_right_door_open')));
}

export function canRewindEncounter(origin,s){
  if(!origin || !atEncounterEntrance(origin) || s.chapter!==origin.chapter ||
     origin.turns>=s.turns || origin.counters.desert_clock_arrival_turn!==s.counters.desert_clock_arrival_turn)return false;
  if(s.chapter==='desert'){
    if(!has(s,'runner_perched_on_shepherd'))return false;
    const spent=s.turns-origin.turns;
    const bird=roadrunnerView(s);
    // The same wall can be reached from the paved crossroads or across sand.
    // Do not offer the wall retry on unrelated visits to either nearby flat.
    const fastest=origin.room===JUNCTION_WESTERN_DESERT?20:10;
    const around=southernDesertOrigin(s)===BLOCKHOUSE;
    const across=s.counters.southern_flat_from_blockhouse===1;
    if(s.room===SOUTHERN_DESERT || s.room===CROSSROADS_SOUTHERN_DESERT){
      const waiting=bird.birdRoom===BLOCKHOUSE && s.counters.runner_leaves_dog>s.turns;
      const shortcut=s.room===SOUTHERN_DESERT;
      if(!(shortcut?around:across) || spent<fastest+(shortcut?1:10) || !bird.joined)return false;
      if(s.dead)return has(s,DESERT_ENDING);
      return bird.visible || waiting;
    }
    if(s.room!==BLOCKHOUSE || !shepherdPresent(s) || !bird.visible || (s.dead && !has(s,DOG_ENDING)))return false;
    // A startled dog interrupts the last beat on re-entry. A detour via
    // the corner costs at least one beat, via the southern flat at least ten.
    if(s.dead && has(s,'runner_returned_to_shepherd') &&
        ((around && spent>=fastest+1+19) || (across && spent>=fastest+10+19)))return true;
    const extra=spent-fastest;
    return extra===0 || extra===10 || (s.dead && (extra===-1 || extra===9));
  }
  // A bite remains fatal even if the snake later takes its prey or the
  // traveller flees to one of the adjoining rooms on their last turn.
  if(bitten(s))return inside(s) || (s.dead && ['front_deck','nw_room','se_room'].includes(s.room));
  return inside(s) && has(s,'ranch_snake_awake') && !gone(s);
}

function workbenchClue(s,player){
  const lifted=has(s,'assembly_paper_lifted');
  if(lifted && s.itemLoc.screwdriver==='assembly_room'){
    const clue=has(s,'assembly_screwdriver_scored')?'螺丝刀在地板上。':'那声轻响，是螺丝刀落在地板上的声音。';
    if(!Number.isFinite(player?.x)||!Number.isFinite(player?.y))return clue;
    const state=s.cnt?s:{room:s.room,cnt:key=>s.counters?.[key]??0};
    const floor=indoorFloorPoint(state,'screwdriver',RANCH_CLOSET_LAYOUT.assembly_room.looseAnchor);
    const dx=floor.x-player.x,dy=floor.y-player.y;
    if(Math.hypot(dx,dy)<=24)return clue+'低头看，就在你脚边。';
    const directions=['东','东南','南','西南','西','西北','北','东北'];
    const direction=directions[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];
    return clue+'从你站的地方往'+direction+'看。';
  }
  if(lifted || has(s,'assembly_screwdriver_scored'))return '两扇窗都贴着胶带。东边的前门通向平台。';
  return '窗缝全封住了。桌上那张纸，一角微微翘起。';
}

export function encounterClue(s,player){
  if(s.room===BLOCKHOUSE && shepherdPresent(s) && roadrunnerView(s).visible){
    const budget=watchTravelBudget(s);
    const time=budget===null?'':budget===0?'已经来不及了。':
      '贴墙只要15秒，正北赶路要两分半。'+(budget<21?'绕过去就来不及折返了。':'');
    return '墙根下的呼吸声变了。走鹃还在啄，哪怕只多看一眼，狗也可能醒来。沿灯光往东北走能回十字路口，贴着左边的墙角往西北可以绕开它。'+time;
  }
  if(s.chapter!=='ranch')return;
  if(bitten(s))return '脚踝已经肿了起来。刚才那阵响声，是它扑过来前最后的警告。';
  if(!inside(s))return;
  const boxed=s.itemLoc.lemming==='cage' && ['inventory',s.room].includes(s.itemLoc.cage);
  if(gone(s))return s.room==='closet'?'门外安静了。沿门口的亮光回去。':workbenchClue(s,player);
  if(s.room==='assembly_room')return '它已经昂起了头，没时间停下来翻找。北墙的壁橱能从里面关上，来时的路还在身后。';
  if(!has(s,'closet_door_closed'))return '它停在门外。门扇贴着右手边的墙，门把就在手边。';
  if(s.itemLoc.lemming==='closet')return '抓挠声紧贴着地板，一路移到了门边。门外的响声也跟了过来。';
  if(boxed)return '门外的响声隔着木板。笼里的旅鼠还在抓挠，爪子就抵在小门的闩上。';
  return '蛇还在门外。隔着门板听一听，想想什么能让它移开目光。';
}

export function cageLatchInHand(s,held){
  return s.room==='closet' && held==='cage' && s.itemLoc.cage==='inventory' &&
    s.itemLoc.lemming==='cage' && has(s,'closet_door_closed') && !has(s,'cottage_cage_open') && !bitten(s);
}

export function snakeFeedback(s,held,target){
  if(target?.kind!=='ranch_snake'||held!=='cage')return;
  if(s.itemLoc.lemming!=='cage')return '蛇的目光越过鸟笼，盯着你的脚踝。';
  return has(s,'cottage_cage_open')?'旅鼠缩在笼角，一动不动。':'笼闩扣着。旅鼠怕得直抖。';
}

// Keep observations, costs and the translated engine log intact. Only
// combine short consecutive parts of the same scene in Chinese display mode.
export function encounterPages(lines,s,effects){
  if(!inside(s))return lines;
  const out=[];
  for(let i=0;i<lines.length;i++){
    const line=lines[i],next=lines[i+1];
    if(line==='你打开了壁橱门。' && next?.startsWith('响尾蛇就在敞开') && gone(s) &&
       lines.some(t=>t.startsWith('旅鼠冲出敞开'))){
      out.push('门一开，地板上的抓挠声就停了。');
      i++;
    }else if(line.startsWith('响尾蛇闪电般') && lines.some(t=>t.startsWith('旅鼠冲出敞开'))){
      out.push('响尾蛇闪电般咬中你的脚踝，缩回了门外。');
    }else if(line.startsWith('曾使用这间房的人') && lines.some(t=>/^(背后骤然|响尾蛇)/.test(t))){
      out.push('地板一尘不染，窗缝都贴了胶带。北墙上有扇壁橱门。');
    }else if(line.startsWith('背后骤然') && next?.startsWith('那声音又来了')){
      out.push('身后沙沙作响，像一颗小石子在空罐里摇晃。一双黑亮的小眼睛盯住了你。');
      i++;
    }else if(line.startsWith('走鹃小跑进屋，忽然') && next?.startsWith('几次险些')){
      out.push(effects?'屋里太窄，走鹃没能把蛇赶走。':line+next);
      i++;
    }else if(s.room==='closet' && line.startsWith('你赶紧避开响尾蛇') && next?.startsWith('这个小壁橱')){
      out.push('你闪身躲进北墙的壁橱。这里窄得仅够转身，身后的门还敞着。');
      i++;
    }else out.push(line);
  }
  const pages=[];
  for(const line of out){
    const last=pages.at(-1);
    const sameBeat=last && (
      (/^毒液起了作用/.test(line) && last.startsWith('旅鼠冲出')) ||
      (/^旅鼠冲出/.test(line) && last==='你打开了壁橱门。') ||
      (/^(身后沙沙|屋里太窄)/.test(line) && /^(地板一尘|身后沙沙)/.test(last)) ||
      (/^响尾蛇就在敞开/.test(line) && last.startsWith('你闪身')) ||
      (/^旅鼠/.test(line) && /响尾蛇/.test(last)) ||
      (/^你又疼又惊/.test(line) && last.startsWith('响尾蛇闪电般')) ||
      (/^四周一片漆黑/.test(line) && last==='你关上了壁橱门。') ||
      (/^(你听见旅鼠蹿出|旅鼠蹿出)/.test(line) && last==='你打开了鸟笼。') ||
      (/^黑暗中，有什么/.test(line) && last.includes('旅鼠')) ||
      (/^\[你得了3分/.test(line) && last.includes('响尾蛇')));
    if(sameBeat && last.length+line.length<=105)pages[pages.length-1]+=line;
    else pages.push(line);
  }
  return pages;
}
