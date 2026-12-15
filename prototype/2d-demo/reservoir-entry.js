import {floorDescription} from './ranch-bedroom-observation.js';

// Approaching the concrete sides is a deliberate action. Walking into the
// wall by direction still uses the room's ordinary, free blocked exit.
const bank='south_reservoir',edge='edge_reservoir';
const high=new Set(['front_yard','ne_ranch','north_reservoir','under_windmill']);
const missing='se_ranch';
const reply={
  high:'The sides of the reservoir are too high.\n\n蓄水池的池壁太高了。',
  far:"You couldn't do that from where you're standing.\n\n站在这里够不到池水。",
  feel:'You feel nothing but water.\n\n你只摸到了水。',
  drink:"It doesn't look very clean.\n\n这水看起来不太干净。",
  listen:'At the moment, the reservoir is silent.\n\n此刻，蓄水池静悄悄的。',
  swim:"There's no place to swim here.\n\n这里没有能游泳的地方。",
};
const action=noun=>({type:'simple',verb:'bank_contact',noun});
export function parseBankContact(s,input){
  const here=s.room;
  if(!high.has(here)&&here!==missing&&here!==bank&&here!==edge)return null;
  if(here===bank&&s.roomItems().length&&['look down','低头看','往下看','向下看'].includes(input))return action('ground');
  if(input==='swim'||input==='游泳')return here===edge?{type:'direction',dir:'in'}:action('swim');
  if(/^(?:examine|climb) (?:the )?reservoir wall$/.test(input))return action('ambiguous');
  const match=/^(touch|drink|listen to|enter|climb(?: up)?|jump (?:in|into)|swim in) (?:the )?(water|reservoir)$/.exec(input)
    ||/^(触摸|摸|喝|倾听|进入|爬上|攀爬|跳进|跳入|跃入)(水|水面|水中|水里|池水|蓄水池|水库|池壁)$/.exec(input);
  if(!match)return null;
  const [,verb,noun]=match;
  if(here===missing)return action(['water','水','水面','水中','水里','池水'].includes(noun)?'noWater':'noPool');
  if(['touch','触摸','摸'].includes(verb))return action(here===edge?'feel':'far');
  if(['drink','喝'].includes(verb))return action('drink');
  if(['listen to','倾听'].includes(verb))return action('listen');
  if(high.has(here))return action('high');
  if(here===edge)return {type:'direction',dir:'in'};
  if(['enter','进入','climb','climb up','爬上','攀爬'].includes(verb))return {type:'direction',dir:'u'};
  return action('plunge');
}
export function freeBankContact(cmd){
  if(cmd.verb!=='bank_contact')return null;
  if(cmd.noun==='ambiguous')return '[Please try to express that another way.]\n\n[请换个说法。]';
  if(cmd.noun==='noWater')return '[To what are you referring?]\n\n[你指的是什么？]';
  if(cmd.noun==='noPool')return "You can't see any reservoir here.\n\n这里看不到蓄水池。";
  return null;
}
export function handleBankContact(s,e,cmd){
  if(cmd.verb!=='bank_contact')return false;
  if(cmd.noun==='plunge'&&s.room===bank){
    // Both locations are visited, but the turn timer advances only once.
    e.print(e.currentRoom().exits(s).u.text);
    e.moveTo(edge,s.visited.has(edge));
    e.print(e.currentRoom().exits(s).in.text);
    e.moveTo('reservoir');
  }else if(cmd.noun==='ground')e.print(floorDescription(s,true));
  else e.print(reply[cmd.noun]);
  return true;
}
export function bankChoices(s,input){
  if(!['examine water','examine reservoir','look in reservoir'].includes(input))return [];
  const touch={id:'bank-touch',label:'伸手试水',command:'touch water'};
  const jump={id:'bank-plunge',label:'跳入水中',command:'jump in water'};
  if(s.room===bank)return [{id:'bank-steps',label:'走上台阶',command:'enter water'},jump];
  if(s.room===edge)return [touch,jump];
  if(high.has(s.room))return [touch,{id:'bank-climb',label:'试着攀上池壁',command:'climb reservoir'}];
  return [];
}
