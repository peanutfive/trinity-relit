// The two exits are not interchangeable. The first attempt to return
// through the east door interrupts the move before the desert clock ticks.
export function shackDoorOpen(state) {
  return !(state.hasFlag?.('shack_door_shut') ?? state.flags?.has?.('shack_door_shut') ?? state.flags?.includes?.('shack_door_shut'));
}

const shut='The white door is closed.\n\n白门关着。';
export function approachShackDoor(state,engine) {
  if(!shackDoorOpen(state))return engine.print(shut);
  state.setFlag('shack_door_shut');
  engine.print('BANG! The door slams shut at your approach.\n\n砰！你刚一走近，门就猛地关上了。');
}

const responses={
  through:"Little can be seen from where you're standing.\n\n你站的地方看不清什么。",
  under:"You don't see anything unusual under the white door.\n\n白门底下看不出什么异样。",
  silent:'At the moment, the white door is silent.\n\n这会儿，白门没有一点声响。',
  close:"It's already closed.\n\n门已经关上了。",
  touch:"Fiddling with the white door wouldn't do anything useful.\n\n摆弄白门也无济于事。",
  push:'Pushing around the white door would have no desirable effect.\n\n推这扇白门也没用。',
  pull:'Pulling on the white door would accomplish nothing.\n\n拉这扇白门也无济于事。',
  approach:shut,
};
const aliases={
  'look through':'through','look behind':'through','look in':'through','look under':'under','listen to':'silent',
  '透过':'through','查看门后':'through','查看门下':'under','听':'silent','细听':'silent','关':'close','关上':'close',
  '摸':'touch','触摸':'touch','推':'push','拉':'pull','靠近':'approach','走近':'approach',
};
const contact=['enter','open','close','touch','push','pull','approach'];
export function parseShackDoor(s,input){
  if(s.room!=='shack')return null;
  const verb=input.replace(/\s+(?:the )?(?:white )?door$|白?门$/,'');
  if(verb===input&&!['查看门后','查看门下'].includes(input))return null;
  const action=Object.hasOwn(aliases,verb)?aliases[verb]:verb;
  if(!Object.hasOwn(responses,action))return null;
  if(contact.includes(action)&&shackDoorOpen(s))return {type:'simple',verb:action,noun:'door'};
  return {type:'simple',verb:'tower_view',reply:action==='through'&&!shackDoorOpen(s)?shut:responses[action]};
}
export function freeShackDoor(s,e,cmd){
  if(s.room!=='shack')return false;
  const move=cmd.type==='direction'&&['e','in'].includes(cmd.dir);
  const open=shackDoorOpen(s);
  if(!move&&!(open&&contact.includes(cmd.verb)&&['door','white door','门','白门'].includes(cmd.noun)))return false;
  approachShackDoor(s,e);
  if(open)e._autosave();
  return true;
}
export function eastDoorChoices(s,input){
  if(s.dead||s.room!=='shack'||input!=='examine door')return [];
  const open=shackDoorOpen(s);
  return [
    {id:'east-listen',label:'贴近听',command:'listen to door'},
    {id:'east-sill',label:open?'向里望':'看门缝',command:open?'look through door':'look under door'},
  ];
}
