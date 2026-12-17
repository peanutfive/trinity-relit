import {roadrunnerView,carriedByRoadrunner} from './roadrunner-story.js';
import {sawCase,shelterView} from './shed-optics.js';

export const steelKey='key_padlock';
const shed='tower_roadside_shed',delivered='shelter_key_delivered',collected='shelter_key_collected';
const bil=(en,cn)=>en+'\n\n'+cn;
export const steelDescription=bil("You don't see anything unusual about the steel key.",'这把钢钥匙看起来没什么特别的。');
const close=bil("You couldn't do that from where you're standing.",'你离得太远，没法这么做。');
const missing=bil("You can't see any key here.",'这里看不到钥匙。');
const puzzled=bil('The roadrunner looks perplexed.','走鹃一脸困惑。');
const lens=bil('[looking through the pair of binoculars]','[透过双筒望远镜看去]');
const canFetch=s=>s.hasFlag(sawCase)&&!s.itemAt(steelKey)&&!s.hasFlag(delivered)&&
  roadrunnerView(s).visible&&!carriedByRoadrunner(s);

export function keyChoices(s,input){
  if(s.room!==shed||s.dead||!canFetch(s)||![shelterView,'examine steel key'].includes(input))return [];
  const choices=[
    {id:'shed-key-point',label:'指给它看',command:'point at key'},
    {id:'shed-key-ask',label:'轻声请它帮忙',command:'ask roadrunner for key'},
  ];
  if(input===shelterView)choices.unshift({id:'shed-key-look',label:'细看钥匙',command:'examine steel key'});
  return choices;
}
export function parseShedKey(s,text){
  if(s.room!==shed)return null;
  const key=text.replace(/\bthe /g,'').replace(/steel key$/,'key').replace(/钢钥匙$/,'钥匙');
  const actions={
    'ask roadrunner for key':'ask','roadrunner, take key':'ask','向走鹃要钥匙':'ask',
    'point at key':'point','指向钥匙':'point',
    'examine key':'inspect','look at key':'inspect','查看钥匙':'inspect',
    'take key':'take','get key':'take','拿起钥匙':'take',
    'drop key':'drop','放下钥匙':'drop',
  };
  if(!Object.hasOwn(actions,key))return null;
  return {type:'simple',verb:'shed_key',action:actions[key],noun:steelKey};
}
function award(s,e,n){
  s.addScore(n);
  const amount=n===1?'1 point':'3 points';
  e.print(bil('[Your score just went up by '+amount+'. The total is now '+s.score+' out of 100.]',
    '[你得了'+n+'分，现在共'+s.score+'分，满分100分。]'));
}
function deliver(s,e){
  s.setFlag(delivered);s.moveItem(steelKey,shed);
  e.print(bil('The roadrunner nods brightly. You hold your breath as a gray torpedo scoots under the jeeps and disappears into the shelter. The busy technicians fail to notice the fearless creature plucking the key from its padlock. Triumphantly, the roadrunner prances back to your side and deposits the key at your feet.',
    '走鹃欢快地点点头。你屏住呼吸。只见一道灰影钻过吉普车底，消失在掩体里。忙碌的技术员们丝毫没察觉，这大胆的小家伙已经从挂锁上拔下了钥匙。走鹃得意地蹦回你身旁，把钥匙放在你脚边。'));
  award(s,e,3);
}
// Speaking never advances the clock. Pointing at the same object does.
export function freeShedKey(s,e,cmd){
  if(cmd.verb!=='shed_key')return false;
  if(cmd.action==='ask'){
    if(canFetch(s))deliver(s,e);
    else e.print(puzzled);
    return true;
  }
  if(!s.hasFlag(sawCase)&&!s.has(steelKey)&&!s.inRoom(steelKey)){
    e.print(missing);return true;
  }
  return false;
}
export function handleShedKey(s,e,cmd){
  if(cmd.verb!=='shed_key')return false;
  if(cmd.action==='point'&&canFetch(s)){
    e.print(lens);deliver(s,e);
  }else if(cmd.action==='inspect'&&canFetch(s)){
    e.print(lens);
    e.print(bil("The steel key is in the padlock dangling from the open box's lid.",'敞开的箱盖上垂着一把挂锁，钢钥匙就插在锁上。'));
  }else if(cmd.action==='take'&&s.inRoom(steelKey)){
    if(s.carryCount()>=8)e.print(bil("You're holding too much already.",'你手里已经拿了太多东西。'));
    else{
      s.take(steelKey);e.print(bil('You pick up the steel key.','你拾起了钢钥匙。'));
      if(!s.hasFlag(collected)){s.setFlag(collected);award(s,e,1);}
    }
  }else if(cmd.action==='drop'&&s.carrying(steelKey)){
    s.drop(steelKey);e.print(bil('You put down the steel key.','你放下了钢钥匙。'));
  }else if(cmd.action==='inspect'&&(s.has(steelKey)||s.inRoom(steelKey)))e.print(steelDescription);
  else e.print(close);
  return true;
}
