const floor = 'crater';
const cooled = 'crater_metal_cooled';
const taken = 'crater_metal_taken';
const metal = ['lump','metal','lump of metal','magnet','meteorite','金属块','金属','磁铁','块'];
const ice = ['icicle','ice','needle','冰锥','冰柱','冰'];
const ground = ['rubble','ground','碎石','地面'];
const b = (en,cn) => en+'\n\n'+cn;
const has = (s,key) => s.hasFlag?.(key) ?? s.flags?.has?.(key) ?? s.flags?.includes?.(key) ?? false;
const burned = b('You recklessly burn your fingers on the hot metal. Ouch!','你冒失地碰了灼热的金属，烫到了手指。哎哟！');
const absent = b("You can't see any lump here.",'这里看不到金属块。');
const noWay = b("You can't go that way.",'你没法往那里走。');

export function craterMetalView(s) {
  const location=s.itemLoc?.lump;
  const cold=has(s,cooled);
  return {location,cooled:cold,hot:!cold,embedded:location===floor && !has(s,taken),
    held:['inventory','worn','pocket'].includes(location),taken:has(s,taken)};
}

export function restoreCraterMetal(s) {
  if (s.hasFlag('crater_metal_rules')) return;
  if (s.itemAt('lump') && s.itemAt('lump')!==floor) {
    // Legacy saves can already be carrying the unique lump, or have left it
    // attached in orbit. Preserve both their position and historical score.
    s.setFlag(cooled); s.setFlag(taken);
  }
  s.setFlag('crater_metal_rules');
}

export function metalDescription(s) {
  const first='The lump of metal is roughly the size and shape of a large grapefruit.';
  const cn='这块金属的大小和形状都像一只大葡萄柚。';
  return craterMetalView(s).hot?b(first+' Its surface glows with heat.',cn+'表面灼热发亮。')
    : b(first+' Its surface is black and scorched.',cn+'表面焦黑。');
}

const climbDown={to:floor,text:b('You climb down into the crater.','你沿着坡爬下坑底。')};
const climbUp={to:'craters_edge',text:b('You scramble out of the crater.','你手脚并用地爬出了陨坑。')};
const event=(id,verb,noun,text)=>({id,match:{verb:[verb],noun},text});
export function withCraterRooms(rooms) {
  const rim=rooms.craters_edge, pit=rooms.crater;
  return {...rooms,
    craters_edge:{...rim,exits(s){
      const exits=rim.exits(s);
      // On the reflected side the physical slope and path from Under Cliff
      // exchange compass directions. The vertical and IN/OUT names stay put.
      return {...exits,[s.flipped?'e':'w']:'under_cliff',[s.flipped?'w':'e']:climbDown,d:climbDown,in:climbDown};
    },desc(s){
      return b('The forest around you is bent and splintered, as if a mighty fist had smashed through the branches. Sooty fumes hang in the air; the earth is dark with ashes and rubble.',
        '四周的树木折损倾倒，仿佛有只巨拳砸过枝丛。空气里浮着煤烟，灰烬和碎石把土地染得发黑。')+'\n\n'+
        b('The '+(s.flipped?'western':'eastern')+' path ends at the lip of a deep crater, forty or fifty feet across.',
        (s.flipped?'西':'东')+'侧小径的尽头是一座深坑，坑口宽约四五十英尺。');
    },events:[event('examine_crater_edge','examine',['crater','陨石坑','坑'],b("Little can be seen from where you're standing.",'从你站的位置看不清什么。')),...rim.events.filter(e=>e.id!=='examine_crater_edge')]},
    crater:{...pit,exits:s=>({[s.flipped?'e':'w']:climbUp,u:climbUp,out:climbUp}),
      desc(s){
        const v=craterMetalView(s);
        let text=b('A dark cloud of smoke fills the air with an acrid, smoldering stench. Blackened rubble covers the sides and bottom of the crater.',
          '一团黑烟弥漫在空中，散发出呛人的焦臭。焦黑的碎石铺满了坑壁和坑底。');
        if(v.location!==floor)return text;
        if(!v.embedded)return text+'\n\n'+b("There's a lump of metal here.",'这里落着一块金属。');
        return text+'\n\n'+(v.hot?b('A glowing lump of metal lies half-buried at your feet.','脚边半埋着一块烧得发亮的金属。')
          :b('A dark lump of metal lies half-buried at your feet.','脚边半埋着一块黑色金属。'));
      },
      events:[event('examine_lump','examine',metal,metalDescription),
        event('inspect_crater_rubble','examine',ground,s=>s.inRoom('lump')?
          b('You see a lump of metal on the ground.','你看见地上有一块金属。'):b('You see nothing unusual on the ground.','地上没有什么特别的东西。')),
        ...pit.events.filter(e=>e.id!=='examine_lump')],
    },
  };
}

export function parseCraterMetal(room,input) {
  const touch=input.match(/^(?:touch|feel) (?:the )?(.+)$/) || input.match(/^(?:触摸|摸)(.+)$/);
  if(touch && (metal.includes(touch[1]) || (room===floor && ground.includes(touch[1]))))return {type:'simple',verb:'touch',noun:touch[1]};
  if(room===floor && /^(?:把|将)?冰锥(?:放在|贴到|贴在|放到)(?:热)?金属块上?$/.test(input))
    return {type:'compound',verb:'put',noun:'icicle',prep:'on',noun2:'lump'};
  return null;
}

function cooling(cmd) {
  return cmd.verb==='put' && ice.includes(cmd.noun) && metal.includes(cmd.noun2) && cmd.prep==='on';
}

export function freeCraterMetal(s,cmd,room) {
  if(s.room===floor && cmd.dir && !['u','out',s.flipped?'e':'w'].includes(cmd.dir)){
    if(['in','d'].includes(cmd.dir))return noWay;
    return b('The only way up is to the '+(s.flipped?'east.':'west.'),'只有'+(s.flipped?'东':'西')+'边能爬上去。');
  }
  if(s.room==='craters_edge' && cmd.dir){
    if(cmd.dir==='out')return b('[Which way do you want to go out?]','[你想往哪个方向出去？]');
    if(cmd.dir==='u')return noWay;
    if(!room.exits(s)[cmd.dir])return b('Blasted trees block your path.','炸裂的树木挡住了你的去路。');
  }
  if(s.room===floor && cooling(cmd)){
    if(!s.inRoom('lump'))return absent;
    if(!s.has('icicle'))return b("You're not holding that.",'你手里没有那样东西。');
  }
  if(metal.includes(cmd.noun) && !s.has('lump') && !s.inRoom('lump') && ['examine','take','touch','push'].includes(cmd.verb)){
    if(s.room==='kitchen' && s.itemAt('lump')==='cupboard')return null;
    return absent;
  }
  return null;
}

function score(s,e,points,flag){
  if(s.hasFlag(flag))return;
  s.setFlag(flag);s.addScore(points);
  const amount=points===1?'1 point':'3 points';
  e.print(b('[Your score just went up by '+amount+'. The total is now '+s.score+' out of 100.]',
    '[你得了'+points+'分，现在共'+s.score+'分，满分100分。]'));
}

export function handleCraterMetal(s,e,cmd) {
  const v=craterMetalView(s);
  if(s.room===floor && cooling(cmd)){
    if(s.inPocket('icicle'))e.print(b("You'll have to take it out of your pocket first.",'你得先把它从口袋里拿出来。'));
    else if(!v.cooled){
      s.destroy('icicle');
      e.print(b('The icicle disappears in a hissing cloud as it touches the hot lump of metal. When the steam clears, the surface of the lump is black and wet.',
        '冰锥一碰到滚烫的金属便消失在嘶嘶作响的雾气里。蒸汽散去后，金属表面湿漉漉的，已变成黑色。'));
      score(s,e,3,cooled);
    }
    return true;
  }
  if(s.room===floor && ground.includes(cmd.noun) && cmd.verb==='touch'){
    e.print(['ground','地面'].includes(cmd.noun)?b("Fiddling with the ground wouldn't do anything useful.",'摸弄地面没什么用。')
      :b('Fiddling with rubble would accomplish nothing.','摸弄碎石不会有什么结果。'));
    return true;
  }
  if(!metal.includes(cmd.noun) || (!s.inRoom('lump') && !s.has('lump')))return false;
  if(cmd.type==='compound'){
    if(cmd.verb!=='put'||!['in','into'].includes(cmd.prep)||!['pocket','your pocket','口袋'].includes(cmd.noun2))return false;
    e.print(b('The lump of metal is too big to fit in your pocket.','金属块太大，塞不进口袋。'));
    return true;
  }
  if(cmd.verb==='examine')e.print(metalDescription(s));
  else if(v.hot && ['touch','push','take'].includes(cmd.verb))e.print(burned);
  else if(cmd.verb==='touch')e.print(b("Fiddling with the lump of metal wouldn't do anything useful.",'摸弄金属块没什么用。'));
  else if(cmd.verb==='push')e.print(b('Pushing around the lump of metal would accomplish nothing.','推动金属块不会有什么结果。'));
  else if(cmd.verb==='take'){
    if(s.carrying('lump'))e.print(b("You're already holding the lump of metal.",'你已经拿着金属块了。'));
    else if(s.carryCount()>=8)e.print(b("You're holding too much already.",'你已经拿不下更多东西了。'));
    else {s.take('lump');e.print(b('Taken.','你拿起了金属块。'));score(s,e,1,taken);}
  }else if(cmd.verb==='drop' && s.has('lump')){
    s.drop('lump');e.print(b('Dropped.','你放下了金属块。'));
  }else return false;
  return true;
}

export function reportCraterMagnet(s,e) {
  if(s.dead || s.chapter!=='wabe' || !s.carrying('spade') || !(s.inRoom('lump') || s.carrying('lump'))) return;
  if(s.hasFlag('crater_spade_tugged')){s.clearFlag('crater_spade_tugged');return;}
  e.print(b('You can feel the spade pulling towards the lump of metal.','你感到手里的铲子被金属块吸引着。'));
  s.setFlag('crater_spade_tugged');
}
