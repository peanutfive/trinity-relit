// The enclosure on the platform has a panel. Only the wooden case
// at the foot of the ladder has a lid and a padlock.
const bil=(en,cn)=>en+'\n\n'+cn;
const seen='shack_sphere_quote';
const quote=bil('Could annihilation occur in matter, this were the thing to do it.\n    -- Herman Melville',
  '倘若物质真能湮灭，能使它湮灭的就是这东西。\n    ——赫尔曼·梅尔维尔');
const pictured=(part,cn)=>bil("[You'll find the "+part+" pictured in THE ILLUSTRATED STORY OF THE ATOM BOMB.]",
  '[《原子弹图史》中有'+cn+'的插图。]');
const pry=bil('You pry at the access panel with your fingers. But the screws hold it fast.',
  '你试着用手指撬开检修板，螺丝却把它牢牢固定住了。');
const lines={
  frame:bil("Little can be seen from where you're standing.",'你站的地方看不清什么。'),
  sphere:pictured('sphere','球体'),cables:pictured('cables','电缆'),bolts:pictured('bolts','螺栓'),
  box:bil('The enclosure is a central junction for the forest of cables connected to the sphere. An access panel on the side is closed.',
    '球体上密密麻麻的电缆全都汇入这个接线箱。侧面的检修板紧闭着。'),
  panel:bil('The access panel is attached to the enclosure with four screws.','四枚螺丝把检修板固定在箱体上。'),
  pry,
  closed:bil('The access panel is closed.','检修板关着。'),
  sealed:bil("You can't see any openings.",'你看不到任何开口。'),
  fixed:bil('The access panel is firmly attached to the enclosure.','检修板牢牢固定在箱体上。'),
  pull:bil('The access panel is permanently affixed to the enclosure.','检修板固定在接线箱上，拉不下来。'),
  touch:bil("Fiddling with the access panel wouldn't do anything useful.",'摆弄检修板也没什么用。'),
};
const commands=new Map([
  ['examine frame','frame'],['查看框架','frame'],
  ['examine sphere','sphere'],['examine device','sphere'],['查看设备','sphere'],['查看装置','sphere'],
  ['查看球体','sphere'],['查看球面','sphere'],['查看球体外壳','sphere'],
  ['examine cables','cables'],['查看电缆','cables'],
  ['examine bolts','bolts'],['查看螺栓','bolts'],
  ['examine box','box'],['查看接线箱','box'],['查看箱子','box'],
  ['examine panel','panel'],['examine screws','panel'],['查看检修板','panel'],['查看螺丝','panel'],
  ['open box','pry'],['open panel','pry'],['open screws','pry'],['turn screws','pry'],
  ['打开箱子','pry'],['打开接线箱','pry'],['打开检修板','pry'],['拧螺丝','pry'],
  ['open sphere','sealed'],['打开球体','sealed'],['look inside box','closed'],['查看箱内','closed'],
  ['take panel','fixed'],['take screws','fixed'],['拿检修板','fixed'],['拿螺丝','fixed'],
  ['pull panel','pull'],['拉检修板','pull'],['touch panel','touch'],['摸检修板','touch'],
]);
export function parseShackFixture(s,input){
  if(s.room!=='shack')return null;
  const text=input.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ').replace(/^(?:观察|察看)/,'查看')
    .replace(/ with (?:my )?hands$/,'').replace(/\b(?:surface|ball|gadget|bracket|(?:shell|surface) of sphere|metal sphere)$/,'sphere')
    .replace(/\baccess panel$/,'panel').replace(/\benclosure$/,'box').replace(/\bscrew$/,'screws');
  if(text==='examine shell'||text==='查看外壳')
    return {type:'simple',verb:'tower_missing',reply:bil("You can't see any shell here.",'这里看不到外壳。')};
  const action=commands.get(text);
  if(!action)return null;
  if(action==='sphere'&&!s.hasFlag(seen))return {type:'simple',verb:'shack_quote'};
  return {type:'simple',verb:'tower_view',reply:lines[action]};
}
export function firstSphereLook(s,e,cmd){
  if(cmd.verb!=='shack_quote'||s.room!=='shack'||s.hasFlag(seen))return false;
  s.setFlag(seen);
  e.print(quote);e.print(lines.sphere);
  e._autosave();
  return true;
}

export function fixtureChoices(s,input){
  if(s.dead||s.room!=='shack')return [];
  if(input==='examine sphere')return [
    {id:'fixture-bolts',label:'看螺栓',command:'examine bolts'},
    {id:'fixture-cables',label:'看电缆',command:'examine cables'},
  ];
  if(input==='examine box')return [
    {id:'fixture-panel',label:'细看侧板',command:'examine panel'},
    {id:'fixture-open',label:'试打开',command:'open box'},
  ];
  if(input==='examine panel')return [
    {id:'fixture-pry',label:'扳动板沿',command:'open panel'},
    {id:'fixture-screws',label:'拧螺丝',command:'turn screws'},
  ];
  return [];
}
