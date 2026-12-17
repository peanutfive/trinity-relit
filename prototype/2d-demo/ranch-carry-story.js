import {isCageNoun} from './cottage-cage.js';
import {reservoirBottomLit} from './ranch-story.js';

// The live lemming and its drowned counterpart are distinct objects in the original.
const bil=(en,cn)=>en+'\n\n'+cn;
const dead='dead_lemming',live='lemming',cage='cage',open='cottage_cage_open';
const drowned=bil("It's dead. Drowned, as a matter of fact.",'它死了，是淹死的。');
export const deadLemmingItem={cn:'溺死的旅鼠',aliases:['dead lemming','drowned lemming','溺死的旅鼠','死旅鼠'],start:null,desc:drowned};
const missing=bil("You can't see any dead lemming here.",'这里看不到溺死的旅鼠。');
const closed=bil("You can't reach into the birdcage. It's closed.",'笼门关着，你的手伸不进去。');
const escaped=bil('The lemming scrambles out of the cage and scurries out of sight.','旅鼠蹿出鸟笼，一溜烟跑得没影了。');
const splash=bil("The lemming scrambles out of the cage and leaps over the landing's edge. A moment later, you hear a faint splash.",'旅鼠蹿出鸟笼，跳下了木台边缘。片刻之后，传来一声轻微的落水声。');
const waterside=new Set(['north_reservoir','south_reservoir','under_windmill','edge_reservoir','windmill','reservoir','underwater']);
const explored=new Set(['shallow_crater','nw_ranch','ne_ranch','front_yard',...waterside]);
const ranch=s=>explored.has(s.room);
const wet=room=>room==='underwater'||room==='reservoir';
const cageHere=s=>s.has(cage)||s.inRoom(cage);
const reachable=s=>s.has(dead)||s.inRoom(dead)||(s.itemAt(dead)===cage&&cageHere(s));
const isDeadCommand=cmd=>cmd?.noun===dead;

function release(s,e){
  const landing=s.room==='windmill';
  s.destroy(live);s.clearFlag('cage_has_lemming');s.clearFlag('tundra_lemming_in_grip');
  if(landing)s.placeItem(dead,'underwater');
  e.print(landing?splash:escaped);
}
function drown(s){
  s.destroy(live);s.clearFlag('cage_has_lemming');s.clearFlag('tundra_lemming_in_grip');
  s.placeItem(dead,cage);
}
export function restoreRanchCarry(s){
  if(s.itemAt(live)===cage && (wet(s.itemAt(cage))||(s.has(cage)&&wet(s.room))))drown(s);
}
export function advanceRanchCarry(s,e,startedRoom){
  if(s.dead || !ranch(s))return;
  restoreRanchCarry(s);
  if(s.itemAt(live)!==cage)return;
  if(s.hasFlag(open)&&cageHere(s)&&s.room===startedRoom)release(s,e);
}

const glassWater=new Set(['south_reservoir','edge_reservoir','reservoir','underwater']);
export function canLowerGlasses(s){
  return glassWater.has(s.room)&&(s.carrying('binoculars')||s.wearing('binoculars'));
}
function lowerGlasses(s,e,verb){
  if(s.wearing('binoculars'))e.print(bil('[taking off the pair of binoculars first]','[你先摘下了望远镜]'));
  if(verb==='drop'){
    s.drop('binoculars');
    e.print(bil('You drop the pair of binoculars.','你放下了望远镜。'));
    return;
  }
  s.moveItem('binoculars','underwater');
  if(s.room==='south_reservoir'){
    const toss=verb==='throw';
    e.print(bil('You '+(toss?'throw':'put')+' the pair of binoculars over the side of the reservoir. Splash!',
      '你把望远镜从池壁上方'+(toss?'扔进':'放进')+'水里。扑通！'));
  }else if(s.room==='underwater'){
    e.print(bil('The pair of binoculars slowly sinks to the bottom.','望远镜缓缓沉到了池底。'));
  }else e.print(bil('Splash! The pair of binoculars sinks into the murky water.','扑通！望远镜沉入浑浊的池水。'));
}
export function parseRanchCarry(s,input){
  const hasBody=s.itemAt(dead)!=null && s.itemAt(dead)!=='destroyed';
  if(!ranch(s)&&!hasBody)return null;
  const raw=input.trim().toLowerCase();
  if(canLowerGlasses(s)){
    const match=/^(put|throw) (?:the )?(?:pair of )?binoculars (?:in|into) (?:the )?(?:water|reservoir)$/.exec(raw)
      ||/^(?:把|将)?(?:双筒)?望远镜(放|扔|抛)(?:进|入)(?:水中|水里|池水|蓄水池|水库)$/.exec(raw);
    if(match)return {type:'simple',verb:'ranch_sink_glasses',noun:'binoculars',method:['put','放'].includes(match[1])?'put':'throw'};
    if(raw==='throw binoculars'||raw==='扔望远镜')return {type:'simple',verb:'ranch_throw_where',noun:'binoculars'};
  }
  if(waterside.has(s.room)){
    const target=raw.match(/^(put|throw|drop) (?:the )?(?:bird ?cage|cage) (?:in|into) (?:the )?(?:water|reservoir)$/);
    const cn=raw.match(/^(?:把|将)?(?:鸟笼|笼子)(扔|放|丢)(?:进|入)(?:水中|水里|水库)$/);
    if(target||cn)return {type:'simple',verb:'ranch_sink_cage',noun:cage,thrown:target?.[1]==='throw'||cn?.[1]==='扔'};
  }
  const animal='(?:the )?(?:(?:dead|drowned) )?lemming';
  const inside=raw.match(new RegExp('^put '+animal+' (?:in|into) (?:the )?(?:bird ?cage|cage)$'));
  if((inside||/^(?:把)?(?:溺死的旅鼠|死旅鼠|旅鼠)放(?:回|进|入)鸟笼$/.test(raw))&&hasBody)
    return {type:'compound',verb:'put',noun:dead,noun2:cage};
  const action=raw.match(new RegExp('^(take|get|examine|look at|x|drop) '+animal+'(?: (?:out of|from) (?:the )?(?:bird ?cage|cage))?$'));
  const cn=raw.match(/^(查看|观察|拿起|拿|取出|放下)(?:溺死的旅鼠|死旅鼠|旅鼠)$/);
  if(!action&&!cn)return null;
  const namedBody=/dead|drowned|溺死|死旅鼠/.test(raw);
  const noun=namedBody||hasBody?dead:live;
  const v=action?.[1]||cn[1];
  const verb=['examine','look at','x','查看','观察'].includes(v)?'examine':['drop','放下'].includes(v)?'drop':'take';
  return {type:'simple',verb,noun};
}

export function darkCageTurn(s,cmd){
  if(cmd.verb==='ranch_sink_glasses')return s.room==='underwater'&&!reservoirBottomLit(s);
  return s.room==='underwater' && !reservoirBottomLit(s) && (isCageNoun(cmd.noun) || cmd.noun===dead)
    && ['open','close','drop','take','put','ranch_sink_cage'].includes(cmd.verb);
}

export function freeRanchCarry(s,cmd){
  if(!cmd)return null;
  if(cmd.verb==='ranch_throw_where')return bil('[What do you want to throw the binoculars at?]','[你想把望远镜扔向哪里？]');
  if(s.room==='underwater'&&!reservoirBottomLit(s)){
    const cagePart=isCageNoun(cmd.noun);
    const byTouch=cagePart?s.has(cage):cmd.noun===dead?s.has(dead)||(s.has(cage)&&s.itemAt(dead)===cage):s.has(cmd.noun);
    if(cmd.cmd==='look'||['look_in_cage','examine','search'].includes(cmd.verb)||
        (!byTouch&&['take','open','close','drop','put','ranch_sink_cage'].includes(cmd.verb)))
      return bil("It's too dark and murky to see.",'水里又黑又浑，什么也看不清。');
  }
  if(cmd.verb==='ranch_sink_cage'&&!s.carrying(cage))
    return cageHere(s)?bil("You're not holding the birdcage.",'你手里没有鸟笼。'):bil("You can't see any cage here.",'这里看不到鸟笼。');
  if(isDeadCommand(cmd)&&['take','examine','drop','put'].includes(cmd.verb)&&!reachable(s))return missing;
  if(ranch(s)&&cmd.noun===live&&['take','examine'].includes(cmd.verb)&&s.itemAt(live)!==s.room&&!s.has(live)&&!(s.itemAt(live)===cage&&cageHere(s)))
    return bil("You can't see any lemming here.",'这里看不到旅鼠。');
  return null;
}
export function handleRanchCarry(s,e,cmd){
  if(!cmd)return false;
  if(s.room==='bathroom'&&cmd.verb==='drop'&&['bandage','binoculars'].includes(cmd.noun)&&s.carrying(cmd.noun)){
    s.drop(cmd.noun);
    e.print(cmd.noun==='bandage'?bil('You drop the bandage.','你放下了绷带。'):
      bil('You drop the pair of binoculars.','你放下了望远镜。'));
    return true;
  }
  if(cmd.verb==='ranch_sink_glasses'&&canLowerGlasses(s)){
    lowerGlasses(s,e,cmd.method);
    return true;
  }
  if(cmd.verb==='drop'&&cmd.noun==='binoculars'&&canLowerGlasses(s)&&!wet(s.room)){
    lowerGlasses(s,e,'drop');
    return true;
  }
  // Only handle a loose pair. Pocket, cupboard and worn-item actions
  // retain their own rules and inventory checks.
  if(['kitchen','icehouse','front_yard','se_room','sw_yard','se_yard','bedroom',
      'front_deck','back_yard','nw_ranch','ne_ranch','ne_yard','south_reservoir','edge_reservoir'].includes(s.room)&&cmd.type==='simple'&&
      ['binoculars','pair of binoculars','望远镜','双筒望远镜'].includes(cmd.noun)){
    if(cmd.verb==='drop'&&s.carrying('binoculars')){
      s.drop('binoculars');
      e.print(bil('You drop the pair of binoculars.','你放下了望远镜。'));
      return true;
    }
    if(cmd.verb==='take'&&s.inRoom('binoculars')&&s.carryCount()<8){
      s.take('binoculars');
      e.print(bil(s.room==='bedroom'||s.hasFlag('runner_followed_to_glasses')?'Taken.':'You take the pair of binoculars.','你拿起了望远镜。'));
      return true;
    }
  }
  if(cmd.verb==='ranch_sink_cage'&&waterside.has(s.room)&&s.carrying(cage)){
    const edge=['edge_reservoir','windmill','reservoir'].includes(s.room);
    const en=s.room==='underwater'?'The birdcage slowly sinks to the bottom.':edge?'Splash! The birdcage sinks into the murky water.':
      'You '+(cmd.thrown?'throw':'put')+' the birdcage over the side of the reservoir. Splash!';
    e.print(bil(en,s.room==='underwater'?'鸟笼缓缓沉向池底。':edge?'扑通！鸟笼沉入浑浊的水中。':'你把鸟笼'+(cmd.thrown?'扔':'放')+'过池壁。扑通！'));
    s.placeItem(cage,'underwater');
    if(s.itemAt(live)===cage)drown(s);
    return true;
  }
  if(wet(s.room)&&cmd.verb==='drop'&&isCageNoun(cmd.noun)&&s.carrying(cage)){
    s.placeItem(cage,'underwater');restoreRanchCarry(s);
    e.print(s.room==='reservoir'?bil('The birdcage disappears beneath the dark water.','鸟笼沉入幽暗的水中。'):
      bil('The birdcage sinks to the bottom.','鸟笼沉向池底。'));return true;
  }
  if(ranch(s)&&s.itemAt(live)===cage&&cageHere(s)){
    if(cmd.verb==='open'&&isCageNoun(cmd.noun)&&!s.hasFlag(open)){
      s.setFlag(open);e.print(bil('You open the birdcage.','你打开鸟笼。'));release(s,e);return true;
    }
    if(cmd.noun===live&&cmd.verb==='take'&&!s.hasFlag(open)){e.print(closed);return true;}
    if(cmd.noun===live&&cmd.verb==='examine'){
      e.print(bil('The lemming looks something like a hamster, with long brown fur and beady eyes that glare at you defiantly.','这只旅鼠有些像仓鼠，长着棕色的长毛，一双小圆眼倔强地瞪着你。'));return true;
    }
  }
  if(!isDeadCommand(cmd)||!reachable(s))return false;
  const inCage=s.itemAt(dead)===cage;
  if(cmd.verb==='examine'){e.print(drowned);return true;}
  if(cmd.verb==='put'&&cmd.noun2===cage&&inCage&&cageHere(s)){
    e.print(bil('The dead lemming is already in the birdcage.','溺死的旅鼠已经在笼子里了。'));return true;
  }
  if(cmd.verb==='put'&&cmd.noun2===cage && s.has(dead)&&cageHere(s)){
    if(!s.hasFlag(open))e.print(bil("You'd have to open the birdcage to do that.",'你得先打开鸟笼。'));
    else{s.moveItem(dead,cage);e.print(bil('You put the dead lemming into the birdcage.','你把溺死的旅鼠放进鸟笼。'));}
    return true;
  }
  if(cmd.verb==='take'&&inCage){
    if(!s.hasFlag(open))e.print(closed);
    else if(s.carryCount()>=8)e.print(bil("You're holding too much already.",'你手里已经拿了太多东西。'));
    else{s.take(dead);e.print(bil('You take the dead lemming out of the birdcage.','你从鸟笼里取出溺死的旅鼠。'));}
    return true;
  }
  if(cmd.verb==='take'&&s.inRoom(dead)){
    if(s.carryCount()>=8)e.print(bil("You're holding too much already.",'你手里已经拿了太多东西。'));
    else{s.take(dead);e.print(bil('You pick up the dead lemming.','你捡起溺死的旅鼠。'));}
    return true;
  }
  if(cmd.verb==='drop'&&s.has(dead)&&s.room==='reservoir'){
    s.placeItem(dead,'underwater');e.print(bil('The dead lemming disappears beneath the dark water.','溺死的旅鼠沉入幽暗的水中。'));return true;
  }
  return false;
}
