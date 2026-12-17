import {ITEMS} from './exploration-items.js';
import {CUPBOARD_ITEM_NAMES} from './ranch-story.js';
import {pickupTooHeavy} from './item-mass.js';

const paper='assembly_paper',room='assembly_room';
const names={...CUPBOARD_ITEM_NAMES,dead_lemming:'dead lemming',wallet:'wallet',snapshot:'snapshot'};
const byName=new Map(Object.keys(names).flatMap(id=>[names[id],...ITEMS[id].aliases].map(noun=>[noun,id])));
const text=(en,cn)=>en+'\n\n'+cn;
const name=(s,id)=>id==='paper_bird'&&s.hasFlag('bird_unfolded')?'piece of paper':names[id];
const article=n=>(/^[aeiou]/.test(n)?'an ':'a ')+n;
const label=id=>id==='knife'?'牛排刀':ITEMS[id].cn;
export const onPaper=(s,id)=>s.room===room&&s.itemLoc[id]===paper;
export const paperItems=s=>Object.keys(names).filter(id=>s.itemLoc[id]===paper)
  .sort((a,b)=>s.cnt('paper_order_'+b)-s.cnt('paper_order_'+a));
export function assemblyFloor(s,ids){
  return ids.sort((a,b)=>s.cnt('assembly_drop_'+b)-s.cnt('assembly_drop_'+a));
}
function gather(s){
  const floor=assemblyFloor(s,s.roomItems().filter(id=>Object.hasOwn(names,id)&&!ITEMS[id].fixed));
  return [...paperItems(s),...floor];
}
export function paperListing(s,part){
  const ids=paperItems(s);
  const glow=id=>id==='splinter'||id==='lantern'&&s.hasFlag('lantern_on');
  const list=ids.map(id=>article(name(s,id))+(glow(id)?' (providing light)':''));
  const en=(list.length?list.join(', ')+' and ':'')+'bits of wire and other debris';
  const cn=ids.map(id=>label(id)+(glow(id)?'（发着光）':'')+'、').join('')+'几截铁丝和一些杂物';
  if(part==='room')return text('A workbench covered with loose sheets of brown paper runs along the north wall. You see '+en+' scattered across the paper.',
    '北墙边有张工作台，台面铺着几张牛皮纸。纸上散落着'+cn+'。');
  const bench=part==='bench';
  return text((bench?'The workbench is covered with sheets of brown paper.':'The brown paper completely covers the workbench.')+' On it you see '+en+'.',
    (bench?'工作台上铺着几张牛皮纸，':'牛皮纸把整个台面盖得严严实实。')+'纸上散落着'+cn+'。');
}
export function tableInput(s,raw){
  const t=raw.replace(/\bthe /g,'').replace(/\bbrown papers?\b/,'paper').replace(/\b(?:bench|table)$/,'workbench');
  const all=t.match(/^(?:take|get) all(?: (?:from|off) (workbench|paper|floor))?$/);
  if(all||['全部拿起','从纸上全部取回'].includes(t))
    return {type:'simple',verb:'table_all',source:all?.[1]??(t==='从纸上全部取回'?'paper':'room')};
  const put=t.match(/^(?:put|place) (.+?) (on|in|under) (paper|workbench)$/)||t.match(/^(?:把|将)?(.+?)放(在|到)(牛皮纸|纸|工作台)上$/);
  const pick=t.match(/^(?:take|get) (.+?)(?: (?:from|off) (paper|workbench))?$/)||t.match(/^从纸上取回(.+)$/);
  const id=byName.get((put||pick)?.[1]);
  if(!id)return null;
  if(put)return {type:'simple',verb:'table_put',noun:id,under:put[2]==='under'};
  if(pick[2]||onPaper(s,id)||t.startsWith('从纸上'))
    return {type:'simple',verb:'table_take',noun:id,source:pick[2]||'paper'};
  return null;
}
export function tableRefusal(s,cmd){
  if(!['table_put','table_take'].includes(cmd.verb))return null;
  const id=cmd.noun;
  if(!s.has(id)&&!s.inRoom(id)&&!onPaper(s,id))
    return cmd.verb==='table_take'?text("You can't see any "+ITEMS[id].aliases[0]+' here.','这里看不到'+ITEMS[id].cn+'。')
      :text("You're not holding that.",'你手里没有那样东西。');
  if(cmd.verb==='table_put'&&!s.has(id))return text("You're not holding "+article(name(s,id))+'.','你没有拿着'+ITEMS[id].cn+'。');
  return null;
}
export function scoreScrewdriver(s,e){
  if(!s.hasFlag('assembly_paper_lifted')||s.hasFlag('assembly_screwdriver_scored'))return;
  s.setFlag('assembly_screwdriver_scored');s.addScore(1);
  e.print(text('[Your score just went up by 1 point. The total is now '+s.score+' out of 100.]','[你得了1分，现在共'+s.score+'分，满分100分。]'));
}
function retrieve(s,e,id,batch){
  const n=name(s,id),cn=label(id);
  const say=(en,zh)=>e.print(batch?text('The '+n+': '+en,cn+' · '+zh):text(en,zh));
  if(pickupTooHeavy(s,id))return say('Your load is too heavy.','负重太大，拿不动了。');
  if(s.carryCount()>=8)return say("You're holding too much already.",'你手里已经拿了太多东西。');
  s.take(id);
  if(batch)say('Taken.','已拿起。');
  else say('You take the '+n+' off the brown paper.','你从牛皮纸上拿起了'+cn+'。');
}
export function tableAction(s,e,cmd){
  if(s.room!==room||!cmd.verb?.startsWith('table_'))return false;
  if(cmd.verb==='table_all'){
    const ids=cmd.source==='room'?gather(s):cmd.source==='paper'?paperItems(s):[];
    if(!ids.length)e.print(text('[To what are you referring?]','[你指的是什么？]'));
    for(const id of ids)retrieve(s,e,id,true);
    if(ids.includes('screwdriver')&&s.carrying('screwdriver'))scoreScrewdriver(s,e);
    return true;
  }
  const id=cmd.noun,n=name(s,id),cn=label(id);
  if(cmd.verb==='table_take'){
    if(s.carrying(id))e.print(text("You're already holding the "+n+'.',cn+'已经在你手里了。'));
    else if(cmd.source==='workbench'||!onPaper(s,id)){
      const bench=cmd.source==='workbench';
      e.print(text('The '+n+" isn't on the "+(bench?'workbench':'brown paper')+'.',cn+'不在'+(bench?'工作台':'牛皮纸')+'上。'));
    }else retrieve(s,e,id,false);
  }else if(s.inPocket(id))e.print(text("You'll have to take it out of your pocket first.",'得先把'+cn+'从口袋里拿出来。'));
  else if(cmd.under)e.print(text('That would be pointless.','这样做没什么意义。'));
  else{
    if(s.wearing(id))e.print(text('[taking off the '+n+' first]','[先'+(id==='shroud'?'脱下':'摘下')+cn+']'));
    s.moveItem(id,paper);s.setCnt('paper_order_'+id,s.turns+1);
    e.print(text('You put the '+n+' on the brown paper.','你把'+cn+'放在牛皮纸上。'));
  }
  return true;
}
export function paperChoices(s,input){
  if(input==='examine floor'&&gather(s).length)
    return [{id:'assembly-gather',label:'全部拿起',command:'take all'}];
  if(!['examine paper','examine workbench'].includes(input))return [];
  const ids=paperItems(s);
  const choices=ids.map(id=>({id:'bench-take-'+id,label:'取回'+label(id),command:'take '+ITEMS[id].aliases[0]+' from paper'}));
  if(ids.length>1)choices.push({id:'bench-gather',label:'取回纸上所有物品',command:'take all from paper'});
  return choices;
}
export function benchCommand(s,id,where){
  return id&&Object.hasOwn(names,id)&&s.has(id)&&!s.inPocket(id)?'put '+ITEMS[id].aliases[0]+' on '+where:'examine '+where;
}
