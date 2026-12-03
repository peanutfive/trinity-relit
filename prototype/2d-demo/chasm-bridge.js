// The oak belongs to the Wabe. Walking to the mesa and using its white door
// are separate actions. The Pacific chapter's historical "mesa" keeps its ID.
import {completeProjectedReturn,projectedDoorSector,projectedDoorView,vertexShadowView} from './islet-shadow.js';
import {projectedShadowText} from './projected-doors.js';
import {arborLight} from './arbor-light-state.js';
import {initializePacificWatch} from './pacific-watch.js';

export const WABE_MESA='wabe_mesa';
const brink='chasms_brink';
const phaseKey='chasm_oak_phase';
const cutTurn='chasm_oak_cut_turn';
const phases=['standing','teetering','fallen','bridged'];
const oak=['oak','oak tree','tree','橡树','树'];
const fungus=['toadstool','mushroom','stem','毒菌','蘑菇','菌柄'];
const mesa=['mesa','台地'];
const gorge=['chasm','gulf','深渊'];
const axes=['axe','ax','silver axe','斧','斧头','银斧'];
const spades=['spade','shovel','铲','铲子'];
const doors=['door','white door','门','白门'];
const shadows=['shadow','shadow tip','影子','影尖'];
const flag=(s,id)=>s.hasFlag?.(id) ?? s.flags?.has?.(id) ?? s.flags?.includes?.(id) ?? false;
const bil=(en,cn)=>en+'\n\n'+cn;
const cannotCross=bil('Perhaps you should take a moment to examine the chasm.','也许你应该先仔细看看眼前的深渊。');
const noWay=bil("You can't go that way.",'你无法往那个方向走。');
const strong=bil("You aren't strong enough to do that.",'你的力气还不够。');
const footholds=bil("You can't find any good footholds.",'你找不到合适的落脚处。');
const across={to:WABE_MESA,text:bil('You step gingerly across the fallen oak, and leap onto the mesa.','你小心地踩着倒下的橡树走过去，纵身跃上台地。')};
const back={to:brink,text:bil('You step gingerly across the fallen oak.','你小心翼翼地沿着倒下的橡树走过深渊。')};

export function chasmBridgeView(s){
  const phase=phases[s.counters?.[phaseKey] || 0];
  return {phase,crossable:phase==='bridged'};
}

export function mesaDoorView(s){
  const {open,gone}=projectedDoorView(s,WABE_MESA);
  const modern=flag(s,'mesa_scaffold_crossed');
  const insideClosed=!gone && flag(s,'mesa_closed_away');
  return {open,gone,modern,insideClosed,insideOpen:modern && open && !insideClosed};
}

export const legacyChasmCrossing=s=>flag(s,'wabe_to_pacific_used') && !flag(s,'mesa_scaffold_crossed');
const goneDoor=bil('The white door you saw here before is gone now.','你先前在这里见过的白门已经消失了。');
const closedDoor=bil('The white door is closed.','白门关着。');

export function mesaThreshold(to){
  const returning=to===WABE_MESA;
  return {to,text:returning?bil('You hesitate for a moment, then step through the white door.','你犹豫了片刻，随即跨过白门。'):bil('You cross the brink of the white door.','你跨过了白门的门槛。'),
    act(s){
      s.chapter=returning?'wabe':'pacific';
      if(returning){
        s.setFlag('mesa_door_spent');s.setFlag('mesa_door_fading');completeProjectedReturn(s);
      }else{
        s.setFlag('mesa_scaffold_crossed');s.setFlag('chapter_pacific_entered');s.setFlag('wabe_to_pacific_used');
        initializePacificWatch(s);
      }
    }};
}

export function mesaDoorEvents(room){
  const applicable=s=>room===WABE_MESA || mesaDoorView(s).modern;
  const open=s=>room===WABE_MESA?mesaDoorView(s).open:mesaDoorView(s).insideOpen;
  return [
    {id:room+'_examine_door',when:applicable,match:{verb:['examine'],noun:doors},text:s=>bil('The '+(open(s)?'open':'closed')+' white door is of stately residential design.','这扇'+(open(s)?'敞开':'关闭')+'的白门带着庄重的住宅风格。')},
    {id:room+'_open_door',when:applicable,match:{verb:['open'],noun:doors},text:s=>open(s)?bil("It's already open.",'门已经开着了。'):bil("The white door won't budge.",'白门纹丝不动。')},
    {id:room+'_close_door',when:applicable,match:{verb:['close'],noun:doors},text:s=>open(s)?bil("That's odd. The white door won't budge.",'真奇怪，白门纹丝不动。'):bil("It's already closed.",'门已经关着了。')},
    {id:room+'_enter_door',when:applicable,match:{verb:['enter'],noun:doors},text:'',async act(s,e){
      if(open(s))await e._handleDirection('in');else e.print(closedDoor);
    }},
  ];
}

export function fadeMesaDoor(s,e,before,moves){
  const v=mesaDoorView(s);
  if(s.chapter!=='pacific' || !v.modern || v.gone || v.insideClosed || !before.leverUp)return;
  const distance=(projectedDoorSector(WABE_MESA)*13+7-(before.sector*13+before.phase)+169)%169;
  if(!distance || distance>moves)return;
  if(s.room!=='scaffold'){s.setFlag('mesa_closed_away');return;}
  s.setFlag('mesa_door_spent');
  e.print(bil('The door swings shut with a faint creak. You stare in wonder as the door shimmers and fades from view.','门在一声轻微的吱呀声中合拢。你惊讶地看着它闪了几下，消失在眼前。'));
}

function oakText(s){
  switch(chasmBridgeView(s).phase){
    case 'standing':return bil('The oak tree spreads like a green canopy overhead.','橡树的枝叶在头顶铺开，宛如一顶绿荫华盖。');
    case 'teetering':return bil('The oak tree is falling!','橡树就要倒了！');
    case 'fallen':return bil('The oak tree lies fallen across the ground.','橡树横倒在地上。');
    case 'bridged':return bil('The oak tree lies fallen across the chasm.','橡树横倒在深渊两岸之间。');
  }
}

function toadstoolText(s){
  const {open,gone}=mesaDoorView(s);
  const en='The toadstool must be at least twelve feet from base to crown.';
  const cn='这株毒菌从根部到菌盖至少有十二英尺高。';
  if(gone)return bil(en,cn);
  return bil(en+(open?' An open':' A closed')+' white door is set into its fleshy stem.',
    cn+'肥厚的菌柄中嵌着一扇'+(open?'敞开':'紧闭')+'的白门。');
}

function brinkDescription(s){
  const {phase}=chasmBridgeView(s);
  let en="The chasm at your feet is striped with colorful layers of rock. Narrow paths twist northeast and northwest, uneasily close to the edge. Other trails lead off into the forest.\n\nTo the north, a rocky mesa towers like a golf tee from the depths of the chasm. Only thirty feet separate you from its flattened summit.";
  let cn='脚下的深渊露出一层层彩色岩石。两条小径紧贴着崖边向东北和西北蜿蜒，其余小路通往林中。\n\n北面有一座岩台，像高尔夫球座一样从深渊中耸起。它平坦的顶端离你只有三十英尺。';
  if(phase==='standing'){en+="\n\nAn oak tree stands at the chasm's brink.";cn+='\n\n深渊边长着一棵橡树。';}
  if(phase==='fallen'){en+='\n\nAn oak tree lies fallen across the ground.';cn+='\n\n一棵橡树横倒在地上。';}
  if(phase==='bridged'){en+='\n\nAn oak tree lies fallen across the chasm.';cn+='\n\n一棵橡树横跨在深渊上。';}
  const shadow=brinkShadowText(s,true);
  if(shadow){const [a,b]=shadow.split('\n\n');en+='\n\n'+a;cn+='\n\n'+b;}
  return bil(en,cn);
}

// The longer inner shadow reaches the bank before the tip reaches the mesa.
// At the fourth mark its own 26-move cycle is on beat 12.
export function brinkShadowBeat(s){
  const {sector,phase}=vertexShadowView(s);
  const beat=sector*13+phase-(projectedDoorSector(WABE_MESA)*13+5)+12;
  return beat>=0 && beat<26 ? beat : null;
}

function brinkShadowText(s,full=false){
  if(brinkShadowBeat(s)===null)return '';
  const {leverUp}=vertexShadowView(s);
  if(!leverUp)return full?bil('A dark shadow lies across the ground.','地上横着一道暗影。'):bil('The shadow lies motionless across the ground.','地上的影子一动不动。');
  const dir=s.flipped?'westward':'eastward',cn=s.flipped?'向西':'向东';
  return full?bil('A dark shadow inches '+dir+' across the ground.','一道暗影在地上缓缓'+cn+'移动。'):bil('The shadow is sweeping slowly '+dir+'.','这道影子正缓缓'+cn+'扫去。');
}

function mesaDescription(s){
  const {open,gone}=mesaDoorView(s);
  let en="The mesa's summit is a flat platform of stone, surrounded on every side by a deep chasm. A fallen oak bridges the gulf to the south.\n\nA giant toadstool has somehow taken root in the solid rock.";
  let cn='台地顶端是一块平坦的岩石，四面都是深渊。南面有一棵倒下的橡树横跨两岸。\n\n一株巨大的毒菌不知怎的扎根在坚硬的岩石中。';
  if(!gone){en+=' The white door in its stem is '+(open?'wide open.':'closed.');cn+='菌柄上的白门'+(open?'大开着。':'关着。');}
  const shadow=projectedShadowText(s,WABE_MESA,true);
  if(shadow){const [a,b]=shadow.split('\n\n');en+='\n\n'+a;cn+='\n\n'+b;}
  return bil(en,cn);
}

const examine=(id,noun,text)=>({id,match:{verb:['examine'],noun},text});
function terrainEvents(room){
  return [
    examine(room===brink?'examine_oak':'mesa_examine_oak',oak,oakText),
    examine(room===brink?'examine_toadstool_cb':'mesa_examine_toadstool',fungus,toadstoolText),
    examine(room===brink?'examine_chasm':'mesa_examine_chasm',gorge,bil('The chasm is several hundred feet deep. Treetops block your view of the bottom.','深渊有几百英尺深，树梢遮住了谷底。')),
    examine(room+'_examine_shadow',shadows,s=>room===brink?brinkShadowText(s):projectedShadowText(s,WABE_MESA)),
  ];
}

export function withChasmBridge(rooms){
  const original=rooms[brink];
  return {...rooms,[brink]:{...original,desc:brinkDescription,exits(s){
    const exits={...original.exits(s)};
    if(!legacyChasmCrossing(s))delete exits.in;
    if(chasmBridgeView(s).crossable)exits.n=across;
    return exits;
  },events:[
    ...terrainEvents(brink),examine('examine_far_mesa',mesa,bil("The mesa's summit is ornamented with a giant toadstool.",'台地的顶端矗立着一株巨大的毒菌。')),
    ...original.events.filter(e=>!['examine_oak','examine_chasm','examine_toadstool_cb'].includes(e.id)),
  ]},[WABE_MESA]:{name:'Mesa',cn:'台地',desc:mesaDescription,
    exits(s){const exits={};if(chasmBridgeView(s).crossable)exits.s=back;
      if(mesaDoorView(s).open)exits.in=mesaThreshold('scaffold');
      return exits;},
    onEnter(s,e){if(s.hasFlag('mesa_door_fading')){
      s.clearFlag('mesa_door_fading');
      e.print(bil('The white door fades away into the texture of the toadstool.','白门渐渐隐入毒菌的纹理，消失了。'));
    }},
    events:[...terrainEvents(WABE_MESA),...mesaDoorEvents(WABE_MESA),examine('examine_mesa',mesa,mesaDescription)]}};
}

export function parseChasmBridge(s,text){
  if([WABE_MESA,'scaffold'].includes(s.room) && /^(?:go through (?:the )?white door|穿过白门)$/.test(text))
    return {type:'simple',verb:'enter',noun:'white door'};
  if(![brink,WABE_MESA].includes(s.room))return null;
  if(/^(?:chop|cut) (?:the )?(?:oak(?: tree)?|tree)(?: with (?:the )?(?:silver )?(?:ax|axe))?$/.test(text))
    return {type:'compound',verb:'cut',noun:'oak',prep:'with',noun2:'axe'};
  if(/^(?:cross (?:the )?(?:chasm|oak|oak tree)|(?:走过|跨过)(?:深渊|橡树|树桥))$/.test(text)){
    if(chasmBridgeView(s).crossable)return {type:'direction',dir:s.room===brink?'n':'s'};
    return {type:'simple',verb:'cross',noun:/chasm|深渊/.test(text)?'chasm':'oak'};
  }
  const push=text.match(/^(push|pull) (?:the )?(?:oak(?: tree)?|tree)(?: (?:to |toward |towards )?(?:the )?(north|south|east|west|mesa))?$/);
  if(push)return {type:'simple',verb:push[1],noun:'oak',toward:push[2]};
  if(/^(?:向北|朝北|向台地|朝台地)推(?:橡树|树)$/.test(text))return {type:'simple',verb:'push',noun:'oak',toward:'north'};
  if(/^(?:用银斧|用斧头|用斧)(?:砍|砍倒)(?:橡树|树)$/.test(text))return {type:'compound',verb:'cut',noun:'oak',prep:'with',noun2:'axe'};
  return null;
}

export function freeChasmAction(s,cmd){
  if(s.room===WABE_MESA || (s.room==='scaffold' && mesaDoorView(s).modern)){
    const v=mesaDoorView(s),inside=s.room==='scaffold';
    if(v.gone && (cmd.dir==='in' || doors.includes(cmd.noun)))return goneDoor;
    if(cmd.dir==='in' && !(inside?v.insideOpen:v.open))return closedDoor;
    if(inside && cmd.dir && !['s','d','in'].includes(cmd.dir))return bil("There's no exit that way.",'那个方向没有出口。');
    if(!inside && cmd.dir && !['s','in'].includes(cmd.dir)){
      if(cmd.dir==='out')return bil('[Which way do you want to go out?]','[你想朝哪边出去？]');
      return ['d','u'].includes(cmd.dir)?noWay:bil("You'd have a long way to fall if you went that way.",'往那边走会摔进深渊。');
    }
  }
  if(![brink,WABE_MESA].includes(s.room))return null;
  if(s.room===brink){
    if(cmd.verb==='examine' && shadows.includes(cmd.noun) && !brinkShadowText(s))return bil("You can't see any at the moment.",'此刻你看不到那道影子。');
    if(cmd.dir==='n' && !chasmBridgeView(s).crossable)return cannotCross;
    if(cmd.dir==='in' && !legacyChasmCrossing(s))return noWay;
    if(doors.includes(cmd.noun)){
      if(['door','门'].includes(cmd.noun))return bil("You can't see any door here.",'这边看不到门。');
      return bil("You can't see any white door here.",'这边看不到白门。');
    }
  }
  if(cmd.verb==='cut' && oak.includes(cmd.noun)){
    const tool=axes.includes(cmd.noun2)?'axe':spades.includes(cmd.noun2)?'spade':null;
    if(tool && !s.carrying(tool)){
      if(!s.inRoom(tool))return bil("You're not holding that.",'你手里没有那样东西。');
      return tool==='axe'?bil("You're not holding an axe.",'你手里没拿着斧头。'):bil("You're not holding a spade.",'你手里没拿着铲子。');
    }
  }
  return null;
}

function award(s,e,points){
  s.addScore(points);
  e.print(bil('[Your score just went up by '+points+(points===1?' point.':' points.')+' The total is now '+s.score+' out of 100.]',
    '[你的得分增加了 '+points+' 分，现在是 '+s.score+' 分，满分 100 分。]'));
}

export function handleChasmAction(s,e,cmd){
  // A previously moved axe, including one held in an old save, is never
  // counted again. The normal inventory path handles drops and later takes.
  if(s.room==='top_of_arbor' && cmd.verb==='take' && axes.includes(cmd.noun)
     && s.inRoom('axe') && !s.hasFlag('arbor_axe_moved') && arborLight(s)){
    if(s.carryCount()>=8){e.print(bil("You're holding too much already.",'你已经拿不下更多东西了。'));return true;}
    s.take('axe');s.setFlag('arbor_axe_moved');
    e.print(bil('You yank the axe out of the arborvitae.','你一使劲，把银斧从崖柏上拔了下来。'));
    award(s,e,1);
    return true;
  }
  if(![brink,WABE_MESA].includes(s.room))return false;
  const {phase}=chasmBridgeView(s);
  if(cmd.verb==='cross' && gorge.includes(cmd.noun)){e.print(cannotCross);return true;}
  if(!oak.includes(cmd.noun))return false;
  if(cmd.verb==='cut' && (axes.includes(cmd.noun2) || spades.includes(cmd.noun2))){
    if(phase!=='standing')e.print(bil("You've already killed the oak.",'你已经把这棵橡树砍死了。'));
    else if(spades.includes(cmd.noun2))e.print(bil("It isn't likely that the spade would affect the oak.",'铲子大概对橡树起不了什么作用。'));
    else{
      s.setCnt(phaseKey,1);
      s.setCnt(cutTurn,s.turns);
      e.print(bil("You chop at both sides of the oak's trunk until it teeters uncertainly, deciding which way it will fall.",'你砍开树干的两侧，橡树摇晃起来，还不知会倒向哪边。'));
    }
  }else if(cmd.verb==='push' || cmd.verb==='pull'){
    if(phase!=='teetering')e.print(strong);
    else if(cmd.verb==='push' && ['north','mesa'].includes(cmd.toward)){
      s.setCnt(phaseKey,3);
      e.print(bil('You push the teetering oak northward with all your strength. It arcs across the chasm with a leafy whoosh and crashes onto the mesa, barely missing the toadstool.',
        '你使尽全力，把摇摇欲坠的橡树朝北推去。树冠呼啸着划过深渊，砰地落在台地上，险些砸中那株毒菌。'));
      award(s,e,3);
    }else e.print(bil('Your uncoordinated attempt to '+cmd.verb+' the oak only speeds its descent.','你胡乱一'+(cmd.verb==='pull'?'拉':'推')+'，橡树倒得更快了。'));
  }else if(['climb','cross'].includes(cmd.verb))
    e.print(phase==='standing'?footholds:bil('You soon tire of cavorting around the oak.','你绕着橡树折腾了一阵，很快便厌倦了。'));
  else return false;
  return true;
}

export function advanceChasmOak(s,e){
  if(chasmBridgeView(s).phase!=='teetering' || s.turns<=s.cnt(cutTurn))return;
  s.setCnt(phaseKey,2);
  if(s.room===brink)e.print(bil('With a leafy whoosh, the oak tree topples away from the chasm and crashes to the ground.','树叶呼啦一响，橡树朝深渊的反方向倒了下去，重重砸在地上。'));
}
