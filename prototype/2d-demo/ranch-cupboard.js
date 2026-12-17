import {collectKitchenItems,cupboardContents,nextEmptySearch} from './ranch-story.js';
const actions=new Map([
  ['take all','all'],['take all from cupboard','shelf'],['empty cupboard','empty'],
  ['look under cupboard','under'],['look behind cupboard','behind'],['touch cupboard','touch'],
  ['全部拿起','all'],['取出橱柜里所有东西','shelf'],['倒空橱柜','empty'],
  ['看橱柜下面','under'],['看橱柜后面','behind'],['摸橱柜','touch'],
]);
export function parseCupboard(s,raw){
  if(s.room!=='kitchen')return null;
  const t=raw.replace(/\bthe /g,'').replace(/^get /,'take ');
  let action=actions.get(t);
  if(s.itemAt('screwdriver')==='cupboard'){
    if(['drop screwdriver','put screwdriver in cupboard','put screwdriver on cupboard','put screwdriver in pocket'].includes(t))action='missing';
    if(['examine screwdriver','x screwdriver','查看螺丝刀'].includes(t))action='driver';
  }
  if(s.carrying('screwdriver')&&t==='take screwdriver from cupboard')action='held';
  if(['examine knife','examine steak knife','x knife','查看牛排刀'].includes(t)&&(s.has('knife')||s.inRoom('knife')))action='knife';
  return action?{type:'simple',verb:'cupboard_action',action}:null;
}
const responses={
  driver:"It's just an ordinary screwdriver. Really.\n\n只是一把普普通通的螺丝刀。真的。",
  held:"You're already holding the screwdriver.\n\n螺丝刀已经在你手里了。",
  knife:'The blade is still reasonably sharp.\n\n刀刃还算锋利。',
  behind:"There's nothing behind the cupboard.\n\n橱柜后面空空如也。",
  touch:"Fiddling with the cupboard wouldn't do anything useful.\n\n摆弄橱柜也没有用。",
};
export function handleCupboard(s,e,cmd){
  if(cmd.verb!=='cupboard_action')return false;
  const action=cmd.action;
  if(action==='under')e.print("You don't see anything "+nextEmptySearch(s)+' under the cupboard.\n\n橱柜下面没什么特别的。');
  else if(responses[action])e.print(responses[action]);
  else collectKitchenItems(s,e,action);
  return true;
}
export function cupboardChoices(s,input){
  if(s.room!=='kitchen'||s.dead)return [];
  if(input==='examine floor'&&s.roomItems().length)
    return [{id:'kitchen-gather',label:'全部拿起',command:'take all'}];
  if(!['examine cupboard','look in cupboard'].includes(input))return [];
  const inside=input==='look in cupboard';
  const choices=inside?[
    {id:'cupboard-under',label:'俯身看柜底',command:'look under cupboard'},
    {id:'cupboard-behind',label:'往柜后看',command:'look behind cupboard'},
  ]:[
    {id:'cupboard-inside',label:'往柜里看',command:'look in cupboard'},
    {id:'cupboard-touch',label:'摸摸柜身',command:'touch cupboard'},
  ];
  const ids=cupboardContents(s);
  if(ids.includes('knife'))choices.push({id:'cupboard-knife',label:'细看牛排刀',command:'examine knife'});
  if(ids.length)choices.push({id:'cupboard-gather',label:'取出柜中物品',command:'take all from cupboard'});
  return choices;
}
