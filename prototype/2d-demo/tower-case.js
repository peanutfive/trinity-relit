import {TOWER_RUBY_BOX,roadrunnerView} from './roadrunner-story.js';
import {toolOnLid,lidListing,parseLidTool} from './tower-lid.js';
import {towerHandoffReply} from './tower-bird-wait.js';

const bil=(en,cn)=>en+'\n\n'+cn;
const views={
  inside:bil('The box is closed.','箱子关着。'),
  behind:bil("There's nothing behind the box.",'箱子后面空空如也。'),
  under:bil('The box is much too big.','箱子实在太大了。'),
  open:bil("You'd have to take off the padlock to do that.",'得先把挂锁取下来才行。'),
  closed:bil("It's already closed.",'箱子已经关上了。'),
  touch:bil("Fiddling with the box wouldn't do anything useful.",'摆弄箱子也没有用。'),
  listen:bil('At the moment, the box is silent.','此刻，箱子里没有动静。'),
  lock:bil('The padlock is a formidable hunk of hardened steel.','这把挂锁由一大块淬硬的钢制成，十分结实。'),
  fixed:bil('The padlock is firmly locked onto the box.','挂锁牢牢锁在箱子上。'),
  metal:bil("Fiddling with the padlock wouldn't do anything useful.",'摆弄挂锁也没有用。'),
  quiet:bil('At the moment, the padlock is silent.','这会儿，挂锁没有发出任何声响。'),
  ruby:bil("The ruby doesn't fit into the padlock.",'红宝石塞不进挂锁的锁孔。'),
  screwdriver:bil("You'd never fit the screwdriver into the padlock.",'螺丝刀塞不进挂锁的锁孔。'),
  pocketTool:bil("You'll have to take it out of your pocket first.",'得先把螺丝刀从口袋里拿出来。'),
  bandage:bil("You'd never fit the bandage into the padlock.",'绷带怎么也塞不进挂锁的锁孔。'),
};
const trials=new Map([
  ['put screwdriver in padlock','screwdriver'],['把螺丝刀插进挂锁','screwdriver'],
  ['put ruby in padlock','ruby'],['把红宝石放进挂锁','ruby'],
  ['put bandage in padlock','bandage'],['把绷带放进挂锁','bandage'],
]);
export function lockDetail(input){
  if(trials.has(input))return trials.get(input);
  return ['examine padlock','listen to padlock','pull padlock','touch padlock'].includes(input)?'lock':null;
}
const actions=new Map([
  ['examine box','box'],['look on box','box'],['查看箱子','box'],['查看箱盖','box'],
  ['look in box','inside'],['search box','inside'],['看箱子里面','inside'],
  ['look behind box','behind'],['看箱子后面','behind'],['look under box','under'],['take box','under'],['看箱底','under'],
  ['open box','open'],['打开箱子','open'],['close box','closed'],['touch box','touch'],['listen to box','listen'],
  ['examine padlock','lock'],['查看挂锁','lock'],['查看钢锁','lock'],['touch padlock','metal'],
  ['take padlock','fixed'],['pull padlock','fixed'],['拉一拉挂锁','fixed'],
  ['listen to padlock','quiet'],['倾听挂锁','quiet'],['听挂锁','quiet'],
]);
export function parseTowerCase(s,raw){
  if(s.room!=='base_of_tower')return null;
  const input=raw.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ')
    .replace(/\b(?:box lid|lid)$/,'box').replace(/\b(?:steel padlock|lock)$/,'padlock');
  const tool=parseLidTool(s,input);
  if(tool)return tool;
  const item=trials.get(input);
  if(item==='screwdriver'&&!s.carrying(item)){
    if(s.inPocket(item))return {type:'simple',verb:'case_view',action:'pocketTool'};
    if(s.inRoom(item))return {type:'simple',verb:'tower_missing',
      reply:bil("You're not holding a screwdriver.",'你手里没有螺丝刀。')};
  }
  const action=item&&s.carrying(item)?item:actions.get(input);
  return action?{type:'simple',verb:'case_view',action}:null;
}
export function caseDescription(s,action){
  if(action!=='box')return towerHandoffReply(s,views[action]);
  const [en,cn]=lidListing(s);
  return towerHandoffReply(s,bil('The closed box is several feet in length, and secured with a steel padlock.'+en,
    '箱子有好几英尺长，箱盖紧闭，扣着一把钢挂锁。'+cn));
}
// A timed interruption may be the last line on just one screen size.
// Restore the inspected object without issuing another command.
export function resumeCase(input,actions,language){
  if(!actions.some(a=>a.id?.startsWith('case-')||a.id==='tower-ground-listen'))return;
  const name=({'examine box':['box','木箱'],'examine padlock':['padlock','挂锁'],
    'examine ruby':['ruby','红宝石'],'look down':['ground','地面']})[input];
  if(name)return language==='en'?name[0]:language==='both'?name[1]+' · '+name[0]:name[1];
}
export function caseChoices(s,input,heldItem){
  if(s.room!=='base_of_tower'||s.dead)return [];
  const onLid=s.itemAt('ruby')===TOWER_RUBY_BOX;
  if(input==='look at box through binoculars'&&(s.carrying('binoculars')||s.wearing('binoculars')))
    return [{id:'case-lens-lock',label:'移向挂锁',command:'look at padlock through binoculars'},
      ...(onLid?[{id:'case-lens-ruby',label:'移向红宝石',command:'look at ruby through binoculars',observe:'base_of_tower:box-ruby'}]:[])];
  if(onLid){
    const send={id:'case-fetch',label:'叫它叼来',command:'roadrunner, take ruby'};
    const bird=roadrunnerView(s).visible;
    if(input==='examine ruby')return [
      {id:'case-take',label:'拿起红宝石',command:'take ruby',approach:'tower_ruby'},
      ...(bird?[{id:'case-point',label:'指给走鹃看',command:'point at ruby'},send]:[]),
    ];
    if(bird&&input==='point at ruby')return [send];
  }
  if(input==='examine box')return [
    {id:'case-lock',label:'细看挂锁',command:'examine padlock'},
    ...(onLid?[{id:'case-ruby',label:'细看红宝石',command:'examine ruby',observe:'base_of_tower:box-ruby'}]:[]),
    ...(toolOnLid(s)?[{id:'case-take-tool',label:'拿起螺丝刀',command:'take screwdriver from box',approach:'tower_lid_tool'}]:[]),
    ...(heldItem==='screwdriver'&&s.carrying(heldItem)?[{id:'case-place-tool',label:'放上螺丝刀',command:'put screwdriver on box'}]:[]),
    ...(heldItem==='ruby'&&s.carrying('ruby')?[{id:'case-replace',label:'放回箱盖',command:'put ruby on box',approach:'ruby_box_lid'}]:[]),
    {id:'case-open',label:'抬起箱盖',command:'open box'},
    {id:'case-under',label:'看看箱底',command:'look under box'},
    {id:'case-behind',label:'往箱后看',command:'look behind box'},
  ];
  if(input==='examine padlock'){
    const options=[
      {id:'case-pull',label:'拉一拉挂锁',command:'pull padlock'},
      {id:'case-touch',label:'摸摸锁身',command:'touch padlock'},
      {id:'case-listen',label:'凑近听',command:'listen to padlock'},
    ];
    const labels={ruby:'试试红宝石',bandage:'试试绷带',screwdriver:'试试螺丝刀'};
    if(Object.hasOwn(labels,heldItem)&&s.carrying(heldItem))
      options.unshift({id:'case-try-item',label:labels[heldItem],command:'put '+heldItem+' in padlock'});
    return options;
  }
  return [];
}
