// A deliberate action at the stones. Directional travel still uses the iron
// gate, including its own remembered crossing and its free refusal when shut.
const crossings=[
  ['sw_yard','sw_ranch','gate'],['se_yard','se_ranch','gate'],
  ['back_yard','nw_ranch','gate'],['ne_yard','ne_ranch','plain'],
  ['front_deck','front_yard','ramp'],
];
export const wallTargets=Object.fromEntries(crossings.flatMap(([a,b])=>[[a,b],[b,a]]));
const landmarks=Object.fromEntries(crossings.flatMap(([a,b,place])=>[[a,place],[b,place]]));
const vaultText={
  gate:'Despite the presence of the iron gate, you clamber over the stone wall.\n\n尽管旁边就有铁门，你还是翻过了石墙。',
  plain:'You clamber over the stone wall.\n\n你翻过了石墙。',
  ramp:'Despite the presence of the ramp, you clamber over the stone wall.\n\n尽管旁边就有坡道，你还是翻过了石墙。',
};
const feedback={
  climb:'The stone wall is too narrow for such gymnastics.\n\n石墙太窄了，容不得你这样攀爬。',
  behind:"There's nothing behind the stone wall.\n\n石墙后面什么也没有。",
  touch:"Fiddling with the stone wall wouldn't do anything useful.\n\n摆弄石墙没什么用。",
  listen:'At the moment, the stone wall is silent.\n\n此刻，石墙那边没有动静。',
  gate:"That's impossible.\n\n那不可能。",
  direction:'[Which way do you want to go?]\n\n[你想往哪边走？]',
};
const verbs={
  'jump over':'vault','climb over':'vault','leap over':'vault','翻过':'vault','越过':'vault','跳过':'vault','翻越':'vault',
  climb:'climb','爬上':'climb','攀爬':'climb','look behind':'behind',
  touch:'touch','触摸':'touch','listen to':'listen','倾听':'listen','贴近听':'listen',
  'look through':'through','透过':'through','go over':'direction',cross:'direction',
};
export function parseWallAction(s,input){
  if(!wallTargets[s.room])return null;
  const match=/^(.+?) (?:the )?(?:stone )?wall$/.exec(input)??/^(.+?)(?:石墙|围墙)$/.exec(input);
  if(input==='查看墙后')return {type:'simple',verb:'ranch_wall',noun:'behind'};
  if(landmarks[s.room]==='gate'&&/^(?:enter (?:the )?(?:iron )?gate|进入铁门)$/.test(input))
    return {type:'simple',verb:'ranch_wall',noun:'gate'};
  const action=match&&verbs[match[1]];
  // The front yard is on the road side, outside the surrounding wall.
  if(action==='through'&&(!s.room.endsWith('_yard')||s.room==='front_yard'))
    return {type:'simple',verb:'yard_examine',noun:'house'};
  return typeof action==='string'?{type:'simple',verb:'ranch_wall',noun:action}:null;
}
export function wallChoice(s,input){
  return Boolean(wallTargets[s.room]&&/^examine (?:stone )?wall$/.test(input));
}
export function handleWallAction(s,e,cmd){
  if(cmd?.verb!=='ranch_wall'||!wallTargets[s.room])return false;
  if(cmd.noun==='vault'){
    e.print(vaultText[landmarks[s.room]]);
    e.moveTo(wallTargets[s.room],false,'wall');
  }else if(cmd.noun==='through'){
    e.describeRoom();
  }else e.print(feedback[cmd.noun]);
  return true;
}
