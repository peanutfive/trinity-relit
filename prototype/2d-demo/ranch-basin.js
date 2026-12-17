import {basinItemMasses as weight,pickupTooHeavy} from './item-mass.js';
import {ITEMS} from './exploration-items.js';
import {CUPBOARD_ITEM_NAMES} from './ranch-story.js';
import {bandageDescription} from './reservoir-salvage.js';
import {bathroomOrder} from './bathroom-objects.js';

const basin='ranch_basin';
const bil=(en,cn)=>en+'\n\n'+cn;
const names={...CUPBOARD_ITEM_NAMES,dead_lemming:'dead lemming'};
const narrow=new Set(['watch','ruby','credit_card','small_coin','coin','silver_coin','key_barrow','key_padlock','emerald','slip']);
const washNouns='(?:sink|basin|bowl|washbasin|drain|mildew|洗手池|洗池|水池|排水口|霉斑)';
const nounIds=new Map(Object.keys(weight).flatMap(id=>[names[id],...ITEMS[id].aliases].map(noun=>[noun,id])));
const itemName=(s,id)=>id==='paper_bird' && s.hasFlag('bird_unfolded')?'piece of paper':names[id];
const article=name=>(/^[aeiou]/i.test(name)?'an ':'a ')+name;
export const canPlaceInBasin=id=>Object.hasOwn(weight,id);
export function basinContents(s){
  return Object.keys(weight).filter(id=>s.itemLoc[id]===basin)
    .sort((a,b)=>s.cnt('basin_order_'+b)-s.cnt('basin_order_'+a));
}

const inspect=new RegExp('^(?:examine|x|search|look in|look at|look inside) (?:the )?'+washNouns+'$');
const put=new RegExp('^(?:put|place) (?:the )?(.+?) (?:in|into|on) (?:the )?'+washNouns+'$');
const take=new RegExp('^(?:take|get) (?:the )?(.+?)(?: (?:out of|from) (?:the )?'+washNouns+')?$');
const empty=/^(?:empty (?:the )?(?:sink|basin)|倒空(?:洗手池|水池))$/;
const takeAll=/^(?:(?:take|get) all (?:from|out of) (?:the )?(?:sink|basin)|从(?:洗手池|水池)(?:中|里)?全部取出|取出(?:洗手池|水池)里所有东西)$/;
const surface=new RegExp('^(look behind|touch|smell|clean|turn on|push|pull|knock on) (?:the )?'+washNouns+'$');
const surfaceCN=new RegExp('^(查看背面|触摸|闻闻|闻|擦洗|打开|推|拉|敲)'+washNouns+'$');
const verbs={'查看背面':'look behind','触摸':'touch','闻闻':'smell','闻':'smell','擦洗':'clean','打开':'turn on','推':'push','拉':'pull','敲':'knock on',
  '查看':'examine','观察':'examine','读':'read','缠上':'wear','x':'examine','look under':'examine','look at':'examine'};
const fixed=bil('The sink is firmly attached to the wall.','洗手池牢牢固定在墙上。');
const porcelain={
  'look behind':bil("There's nothing behind the sink.",'洗手池背后什么也没有。'),
  touch:bil("Fiddling with the sink wouldn't do anything useful.",'摆弄洗手池也没什么用。'),
  smell:bil('It smells just like a sink.','闻起来就是普通洗手池的气味。'),
  clean:bil("Cleaning the sink wouldn't do anything useful.",'擦洗这只洗手池也无济于事。'),
  'turn on':bil("You couldn't turn that on.",'你没法把它打开。'),
  push:fixed,pull:fixed,
  'knock on':bil("There's no point in doing that.",'这样做没什么用。'),
};
const cloth={
  examine:bandageDescription,
  read:bil('How can you read a bandage?','绷带有什么可读的？'),
  touch:bil("Fiddling with the bandage wouldn't do anything useful.",'摆弄绷带也没什么用。'),
  wear:bil("You're not holding the bandage.",'绷带不在你手里。'),
};
function inspectPart(match,replies){
  const action=verbs[match[1]]??match[1];
  return {type:'simple',verb:'basin_detail',text:replies[action]};
}
export function parseBasin(s,raw){
  const t=raw.trim().toLowerCase();
  if(s.chapter==='ranch'&&s.inPocket('bandage')&&/^(?:(?:take|get) (?:the )?bandage(?: from (?:your |the )?pocket)?|(?:从口袋)?取出绷带)$/.test(t))
    return {type:'simple',verb:'basin_unpocket',noun:'bandage'};
  if(s.room!=='bathroom'){
    if(s.chapter==='ranch' && / from (?:the )?sink$/.test(t) && take.test(t))
      return {type:'simple',verb:'basin_absent'};
    return null;
  }
  if(/^(?:put (?:the )?bandage (?:in|into) (?:your |the )?pocket|(?:把)?绷带(?:放进|放入|收进)口袋)$/.test(t))
    return {type:'simple',verb:'basin_pocket',noun:'bandage'};
  if(/^(?:(?:get|take) all|全部拿起|全部拾取)$/.test(t))return {type:'simple',verb:'basin_gather'};
  if(t==='take all from floor')return {type:'simple',verb:'basin_from_floor'};
  if(inspect.test(t)||/^(?:查看|观察|检查)(?:洗手池|水池|霉斑|排水口)$/.test(t))return {type:'simple',verb:'basin_inspect'};
  const part=surface.exec(t)||surfaceCN.exec(t);
  if(part)return inspectPart(part,porcelain);
  if(s.itemAt('bandage')===basin){
    const strip=/^(examine|x|look at|look under|read|touch|wear) (?:the )?bandage$/.exec(t)||/^(查看|观察|触摸|缠上|读)(?:绷带|布条)$/.exec(t);
    if(strip)return inspectPart(strip,cloth);
  }
  if(empty.test(t))return {type:'simple',verb:'basin_empty'};
  if(takeAll.test(t))return {type:'simple',verb:'basin_all'};
  if(/^(?:listen to (?:the )?sink|倾听洗手池)$/.test(t))return {type:'simple',verb:'basin_listen'};
  if(t==='look under sink'||t==='look under the sink'||t==='看看池底')return {type:'simple',verb:'basin_under'};
  const pocket=/^take (?:the )?(.+?) from (?:your |the )?pocket$/.exec(t);
  const pocketId=nounIds.get(pocket?.[1]);
  if(pocketId && s.inPocket(pocketId))return {type:'simple',verb:'basin_unpocket',noun:pocketId};
  if(s.itemAt('dead_lemming')===basin && /^(?:examine |x |look at |观察|查看)(?:the )?(?:dead lemming|drowned lemming|lemming|旅鼠|死旅鼠|溺死的旅鼠)$/.test(t))
    return {type:'simple',verb:'basin_look_body',noun:'dead_lemming'};
  const give=put.exec(t)||/^(?:把|将)?(.+?)放(?:入|进)(?:洗手池|水池)$/.exec(t);
  const pick=take.exec(t)||/^从(?:洗手池|水池)(?:中|里)?取(?:回|出)(.+)$/.exec(t);
  const noun=(give||pick)?.[1];
  const id=['lemming','旅鼠'].includes(noun) && s.itemAt('dead_lemming') && s.itemAt('dead_lemming')!=='destroyed'
    ?'dead_lemming':nounIds.get(noun);
  if(!id)return null;
  if(give)return {type:'simple',verb:'basin_put',noun:id};
  if(s.itemAt(id)===basin || /(?: from | out of |^从)/.test(t))return {type:'simple',verb:'basin_take',noun:id};
  return null;
}
function cageContains(s,id){
  return s.itemAt(id)==='cage'&&(s.has('cage')||s.inRoom('cage'));
}
export function freeBasin(s,cmd){
  if(cmd?.verb==='basin_pocket'&&!s.carrying('bandage')&&!s.inPocket('bandage'))
    return bil("You're not holding a bandage.",'你手里没有绷带。');
  if(cmd?.verb==='basin_absent')return bil("Those things aren't here.",'那些东西不在这里。');
  if(s.room!=='bathroom'||!['basin_put','basin_take'].includes(cmd?.verb))return null;
  const id=cmd.noun,loc=s.itemAt(id);
  if(!s.has(id)&&!s.inRoom(id)&&loc!==basin&&!cageContains(s,id))return cmd.verb==='basin_take'
    ?bil("You can't see any "+ITEMS[id].aliases[0]+' here.','这里看不到'+ITEMS[id].cn+'。')
    :bil("You're not holding that.",'你手里没有那样东西。');
  if(cmd.verb==='basin_put'&&!s.has(id)&&!cageContains(s,id))
    return bil("You're not holding "+article(itemName(s,id))+'.','你没有拿着'+ITEMS[id].cn+'。');
  return null;
}
function itemLoad(s,id){
  if(id!=='cage')return weight[id];
  if(s.itemAt('dead_lemming')==='cage' || s.itemAt('lemming')==='cage' || s.hasFlag('cage_has_lemming'))return weight.cage+3;
  return weight.cage+(s.itemAt('skink')==='cage'?1:0);
}
const base='The porcelain is stained with big, disgusting patches of brown and green mildew.';
const cn='瓷面布满棕绿色的大片霉斑，令人作呕。';
export const porcelainDetail=bil(base,cn);
function describe(s){
  const contents=basinContents(s);
  if(!contents.length)return porcelainDetail;
  const words=contents.map(id=>article(itemName(s,id))+(id==='splinter' || id==='lantern'&&s.hasFlag('lantern_on')?' (providing light)':''));
  const listing=words.length===1?words[0]:words.slice(0,-1).join(', ')+' and '+words.at(-1);
  return bil(base+' You see '+listing+' lying in the bowl.',cn+'池里放着'+contents.map(id=>ITEMS[id].cn).join('、')+'。');
}
function retrieve(s,id,batch){
  const name=itemName(s,id),cn=ITEMS[id].cn;
  let en,zh;
  if(pickupTooHeavy(s,id)){en='Your load is too heavy.';zh='负重太大，拿不动了。';}
  else if(s.carryCount()>=8){en="You're holding too much already.";zh='你手里已经拿了太多东西。';}
  else{
    s.take(id);
    en=batch?'Taken.':'You take the '+name+' out of the sink.';
    zh=batch?'已拿起。':'你从洗手池里取回'+cn+'。';
  }
  return batch?bil('The '+name+': '+en,cn+' · '+zh):bil(en,zh);
}
function gatherable(s){
  const floor=s.roomItems().filter(id=>canPlaceInBasin(id)&&!ITEMS[id].fixed);
  const order=bathroomOrder(s,basinContents(s),floor);
  if(order.includes('cage')&&s.hasFlag('cottage_cage_open')&&s.itemAt('dead_lemming')==='cage')
    order.splice(order.indexOf('cage')+1,0,'dead_lemming');
  return order;
}
export function handleBasin(s,e,cmd){
  if(!cmd?.verb?.startsWith('basin_'))return false;
  if(s.room!=='bathroom'&&!(cmd.verb==='basin_unpocket'&&cmd.noun==='bandage'))return false;
  const id=cmd.noun;
  if(cmd.verb==='basin_pocket'){
    if(s.inPocket(id))e.print(bil('The bandage is already in your pocket.','绷带已经在你口袋里了。'));
    else{s.toPocket(id);e.print(bil('You put the bandage in your pocket.','你把绷带收进口袋。'));}
    return true;
  }
  if(cmd.verb==='basin_gather'||cmd.verb==='basin_from_floor'){
    const loose=cmd.verb==='basin_gather'?gatherable(s):[];
    if(!loose.length)e.print(bil('[To what are you referring?]','[你指的是什么？]'));
    for(const item of loose)e.print(retrieve(s,item,true));
    return true;
  }
  if(cmd.verb==='basin_inspect'){e.print(describe(s));return true;}
  if(cmd.verb==='basin_detail'){e.print(cmd.text);return true;}
  if(cmd.verb==='basin_listen'){e.print(bil('At the moment, the sink is silent.','此刻，洗手池里没有动静。'));return true;}
  if(cmd.verb==='basin_under'){e.print(bil("You don't see anything unusual under the sink.",'池底下没有什么异样。'));return true;}
  if(cmd.verb==='basin_empty'||cmd.verb==='basin_all'){
    // EMPTY tries only the last deposit. TAKE ALL recalculates the load after every success.
    const contents=basinContents(s),all=cmd.verb==='basin_all';
    if(!contents.length)e.print(all?bil('[To what are you referring?]','[你指的是什么？]'):
      bil("There's nothing in the sink.",'洗手池里什么也没有。'));
    else for(const item of all?contents:contents.slice(0,1))e.print(retrieve(s,item,true));
    return true;
  }
  const name=itemName(s,id),cn=ITEMS[id].cn;
  if(cmd.verb==='basin_look_body'){e.print(ITEMS.dead_lemming.desc);return true;}
  if(cmd.verb==='basin_unpocket'){
    if(s.carryCount()>=8)e.print(bil("You're holding too much already.",'你手里已经拿了太多东西。'));
    else{s.take(id);e.print(bil('You take the '+name+' out of your pocket.','你从口袋里取出了'+cn+'。'));}
    return true;
  }
  if(cmd.verb==='basin_take'){
    if(s.carrying(id))e.print(bil("You're already holding the "+name+'.','你已经拿着'+cn+'了。'));
    else if(s.wearing(id))e.print(bil("You're already wearing the "+name+'.','你已经戴着'+cn+'了。'));
    else if(s.itemAt(id)!==basin)e.print(bil('The '+name+" isn't in the sink.",cn+'不在洗手池里。'));
    else e.print(retrieve(s,id,false));
    return true;
  }
  if(cageContains(s,id)){
    e.print(s.hasFlag('cottage_cage_open')?bil('Maybe you should take the '+name+' out of the birdcage first.','你得先从鸟笼里取出'+cn+'。'):
      bil("You'd have to open the birdcage to do that.",'你得先打开鸟笼。'));return true;
  }
  if(s.inPocket(id)){e.print(bil("You'll have to take it out of your pocket first.",'你得先把它从口袋里取出来。'));return true;}
  if(s.wearing(id)){
    s.take(id);
    const remove=['watch','binoculars'].includes(id)?'摘下':'脱下';
    e.print(bil('[taking off the '+name+' first]','[先'+remove+cn+']'));
  }
  if(narrow.has(id)){s.destroy(id);e.print(bil('The '+name+' slips down the drain and disappears.',cn+'滑进排水口，消失了。'));return true;}
  const occupied=basinContents(s).reduce((total,other)=>total+itemLoad(s,other),0);
  if(occupied+itemLoad(s,id)>10){e.print(bil("There isn't enough room in the sink.",'洗手池里放不下了。'));return true;}
  s.moveItem(id,basin);s.setCnt('basin_order_'+id,s.turns+1);
  e.print(bil('You put the '+name+' in the sink.','你把'+cn+'放入洗手池。'));return true;
}

// Keep actions local to the part just examined. Never infer that looking
// at the cloth means the player wants to remove it from the basin.
export function basinChoices(s,input){
  if(s.room!=='bathroom')return [];
  const choices=[];
  const add=(id,label,command)=>choices.push({id:'basin-'+id,label,command});
  const lens=(id,label,noun)=>{
    if(s.carrying('binoculars')||s.wearing('binoculars'))add(id,label,'look at '+noun+' through binoculars');
  };
  const takeItem=id=>add('take-'+id,'取回'+ITEMS[id].cn,'take '+ITEMS[id].aliases[0]+' from sink');
  const listen=()=>add('listen','俯耳听听','listen to sink');
  const lift=()=>add('lift','试着抬起','take sink');
  if(input==='examine floor'&&s.roomItems().some(id=>canPlaceInBasin(id)&&!ITEMS[id].fixed)&&gatherable(s).length>1){
    choices.push({id:'bathroom-gather',label:basinContents(s).length?'一并取回地上和池中物品':'一起拾起',command:'take all'});
  }else if(input==='examine sink'||input==='look in sink'){
    const contents=basinContents(s);
    for(const id of contents)takeItem(id);
    if(contents.length>1){
      add('empty','取最上面一件','empty sink');
      add('take-all','全部取出','take all from sink');
    }
    if(contents.includes('bandage'))add('inspect-bandage','细看绷带','examine bandage');
    lens('focus','举镜细看','sink');
    add('surface','查看霉斑','examine mildew');
    add('under','俯身看池底','look under sink');
    if(!contents.length){listen();lift();}
  }else if(input==='look under sink'){
    add('behind','探看背面','look behind sink');listen();lift();
    add('knock','敲敲瓷盆','knock on sink');
  }else if(input==='examine mildew'){
    add('smell','凑近闻闻','smell mildew');
    add('touch','摸摸瓷面','touch mildew');
    add('clean','擦拭霉斑','clean sink');
    lens('drain','举镜看排水口','drain');
  }else if(input==='examine bandage'&&s.itemAt('bandage')===basin){
    takeItem('bandage');
    add('touch-bandage','摸摸布条','touch bandage');
    lens('focus-bandage','举镜看布条','bandage');
  }
  return choices;
}
