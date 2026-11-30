// The ceiling crust remains scenery after the one portable icicle breaks off.
const cave = 'ice_cavern';
const dislodged = 'ice_cluster_dislodged';
const scored = 'ice_icicle_scored';
const age = 'icicle_warm_turns';
const hands = new Set(['inventory','worn','pocket']);
const coldRooms = new Set([cave,'vertex','platform','under_platform','cliff_edge',
  'tundra_1','tundra_2','tundra_3','tundra_4','tundra_5','tundra_6','tundra_7','tundra_8']);
const plural = ['icicles','crystal needles','冰簇','冰锥群','冰柱群'];
const single = ['icicle','ice','needle','晶针','冰锥','冰柱','冰'];
const tools = {
  umbrella:['umbrella','parasol','伞','雨伞','阳伞'],
  spade:['spade','shovel','铲','铁锹','铲子'],
  splinter:['splinter','木片','发光木片'],
  gnomon:['gnomon','日晷指针','指针'],
};
const toolCn = {umbrella:'雨伞',spade:'铲子',splinter:'木片',gnomon:'日晷指针'};
const high = 'The icicles are high out of reach.\n\n冰簇高高悬着，你够不到。';
const ceiling = 'The icicles cover the ceiling of the cavern, high out of reach.\n\n洞顶布满冰锥，高得够不着。';
const lonely = "You can't see any icicle here.\n\n这里看不到冰锥。";

const flag=(s,name)=>s.hasFlag?.(name) ?? s.flags?.has?.(name) ?? s.flags?.includes?.(name) ?? false;

export function icicleView(s) {
  const location = s.itemLoc?.icicle ?? null;
  return {location, loose:!!location && location===s.room, carried:hands.has(location),
    dislodged:flag(s,dislodged) || !!location, melted:location==='destroyed',
    warmTurns:s.counters?.[age] ?? 0};
}

export function restoreIcicle(s) {
  // Pre-T69 saves sometimes explicitly own the item. Preserve its position
  // and old score. Never fill an empty itemLoc on load.
  if (s.itemAt('icicle') && !flag(s,dislodged)){
    s.setFlag(dislodged);
    s.setFlag(scored);
  }
}

export function icicleDescription(s) {
  return icicleView(s).warmTurns>=3
    ? 'The melting icicle looks like a crystal needle, eighteen inches long.\n\n正在融化的冰锥像一根十八英寸长的水晶针。'
    : 'The icicle looks like a crystal needle, eighteen inches long.\n\n冰锥像一根十八英寸长的水晶针。';
}

export function withIcicleCluster(room) {
  return {...room,events:[
    {id:'examine_icicles',match:{verb:['examine'],noun:plural},text:ceiling},
    ...['open','close'].map(verb=>({id:'cave_umbrella_'+verb,match:{verb:[verb],noun:tools.umbrella},
      when:s=>s.has('umbrella')||s.inRoom('umbrella'),act(s,e){
        if(!s.carrying('umbrella'))return e.print("You're not holding the umbrella.\n\n你没有拿着这把伞。");
        const open=verb==='open';
        if(open===flag(s,'umbrella_open'))return e.print(open?"It's already open.\n\n伞已经撑开了。":"It's already closed.\n\n伞已经收起了。");
        if(open)s.setFlag('umbrella_open');
        else s.clearFlag('umbrella_open');
        e.print(open?'You open the umbrella.\n\n你撑开了伞。':'You close the umbrella.\n\n你收起了伞。');
      },text:''})),
    ...room.events.filter(event=>event.id!=='examine_icicles')
  ]};
}

export function parseIcicleCommand(room,text) {
  const touch=text.match(/^(?:touch|feel) (?:the )?(ice|icicle|icicles)$/)
    || text.match(/^(?:触摸|摸)(冰锥群|冰簇|冰锥|冰柱|冰)$/);
  if(touch)return {type:'simple',verb:'touch',noun:touch[1]};
  if(room!==cave)return null;
  const sweep=text.match(/^用(雨伞|伞|铲子|铁锹)(?:敲打|扫落|敲|扫|打)(?:洞顶的)?(?:冰簇|冰锥群|冰柱|冰锥)$/);
  if(sweep)return {type:'compound',verb:'hit',noun:'icicles',prep:'with',noun2:sweep[1]};
  return null;
}

export function icicleAction(s,cmd) {
  if(!cmd?.noun)return null;
  const clusterHere=s.room===cave;
  const iceNoun=n=>plural.includes(n) || single.includes(n);
  if(clusterHere && cmd.type==='compound'){
    const throwing=cmd.verb==='throw' && cmd.prep==='at' && iceNoun(cmd.noun2);
    const hitting=cmd.verb==='hit' && cmd.prep==='with' && iceNoun(cmd.noun);
    if(throwing||hitting){
      const tool=Object.keys(tools).find(id=>tools[id].includes(throwing?cmd.noun:cmd.noun2));
      if(tool)return {verb:throwing?'throw':'hit',tool};
    }
  }
  if(!iceNoun(cmd.noun))return null;
  const v=icicleView(s);
  if(s.room==='kitchen' && v.location==='cupboard' && cmd.verb==='take')return null;
  if(cmd.type==='compound'){
    return v.carried && cmd.verb==='put' && cmd.prep==='in' && ['pocket','your pocket','口袋'].includes(cmd.noun2)
      ? {verb:'pocket'} : null;
  }
  if(!['examine','touch','take','drop'].includes(cmd.verb))return null;
  const portable = !plural.includes(cmd.noun) && (v.carried || v.loose || (v.location==='cupboard' && s.room==='kitchen'));
  // TAKE ICE in the cave resolves to the ceiling when the single is already held.
  if(clusterHere && (!portable || (cmd.verb==='take' && s.carrying('icicle'))))
    return {verb:cmd.verb,cluster:true};
  if(portable || cmd.noun==='icicle' || cmd.noun==='冰锥')return {verb:cmd.verb};
  return null;
}

export function freeIcicleAction(s,action) {
  if(!action)return null;
  const v=icicleView(s), tool=action.tool;
  if(tool && !s.carrying(tool)){
    if(s.inRoom(tool)){
      const en=tool==='umbrella'?'an umbrella':'a '+tool;
      return "You're not holding "+en+".\n\n你手里没有"+toolCn[tool]+"。";
    }
    return "You're not holding that.\n\n你没有拿着那件东西。";
  }
  if(action.verb==='drop' && !v.carried)
    return action.cluster?"You're not holding any icicles.\n\n你手里没有那些冰锥。":"You're not holding an icicle.\n\n你手里没有冰锥。";
  if(!tool && !action.cluster && !v.carried && !v.loose && !(v.location==='cupboard' && s.room==='kitchen'))return lonely;
  return null;
}

function dislodge(s) {
  s.setFlag(dislodged);
  s.moveItem('icicle',cave);
  s.setCnt(age,0);
}

function reachWithTool(s,e,{verb,tool}) {
  const first=!icicleView(s).dislodged;
  if(verb==='hit'){
    if(tool!=='umbrella'){
      e.print("Nice try. Unfortunately, the "+tool+" isn't long enough to reach the icicles.\n\n你试了一下，可惜"+toolCn[tool]+"不够长，碰不到冰簇。");
      return;
    }
    if(first){
      dislodge(s);
      e.print('A quick swipe with the umbrella breaks one of the icicles off the ceiling.\n\n你用雨伞飞快一扫，从洞顶打落了一根冰锥。');
    }else e.print("There aren't any more icicles within reach of the umbrella.\n\n雨伞能够着的地方已经没有别的冰锥了。");
    return;
  }
  s.drop(tool);
  e.print('The '+tool+' strikes the icicles and lands at your feet.\n\n'+toolCn[tool]+'撞在冰簇上，落回你的脚边。');
  if(tool==='splinter')return;
  if(first){
    dislodge(s);
    e.print('An icicle breaks off the ceiling and falls to the ground.\n\n一根冰锥从洞顶折断，掉在地上。');
  }else e.print("You're showered with useless ice fragments.\n\n一阵用不上的碎冰落在你身上。");
}

export function performIcicleAction(s,e,action) {
  const v=icicleView(s);
  if(action.tool)reachWithTool(s,e,action);
  else if(action.cluster)e.print(action.verb==='examine'?ceiling:high);
  else if(action.verb==='examine')e.print(icicleDescription(s));
  else if(action.verb==='touch')e.print('The icicle feels cold and wet.\n\n冰锥摸上去又湿又冷。');
  else if(action.verb==='pocket')e.print('The icicle is too big to fit in your pocket.\n\n冰锥太大，放不进口袋。');
  else if(action.verb==='drop'){
    s.drop('icicle');
    e.print('You put down the icicle.\n\n你放下了冰锥。');
  }else if(action.verb==='take'){
    if(s.inPocket('icicle')){
      if(s.carryCount()>=8)e.print("You're holding too much already.\n\n你已经拿不下更多东西了。");
      else {s.take('icicle');e.print('You take the icicle out of your pocket.\n\n你从口袋里取出冰锥。');}
    }else if(v.carried)e.print("You're already holding the icicle.\n\n你已经拿着冰锥了。");
    else if(s.carryCount()>=8)e.print("You're holding too much already.\n\n你已经拿不下更多东西了。");
    else{
      s.take('icicle');
      e.print('You pick up the icicle.\n\n你捡起了冰锥。');
      if(!flag(s,scored)){
        s.setFlag(scored);
        s.addScore(1);
        e.print('[Your score just went up by 1 point. The total is now '+s.score+' out of 100.]\n\n[你的得分增加了 1 分，现在是 '+s.score+' 分，满分 100 分。]');
      }
    }
  }
  return true;
}

function iceRoom(s,v) {
  if(v.carried)return s.room;
  if(v.location==='cupboard')return 'kitchen';
  return v.location;
}

export function icicleWaitMoves(s) {
  const v=icicleView(s);
  if(!v.location || v.melted)return s.room===cave?4:null;
  const room=iceRoom(s,v);
  if(room!==s.room || coldRooms.has(room))return 4;
  return v.warmTurns<3?3-v.warmTurns:1;
}

export function advanceIcicle(s,e,moves) {
  const v=icicleView(s);
  if(!v.location || v.melted || moves<1)return;
  const room=iceRoom(s,v),visible=room===s.room;
  if(coldRooms.has(room)){
    if(v.warmTurns){
      s.setCnt(age,0);
      if(visible)e.print(room==='vertex'
        ?'The icicle hardens in the thin, frosty air.\n\n冰锥在稀薄而严寒的空气里重新冻硬了。'
        :'The icicle hardens in the frosty air.\n\n冰锥在寒气中重新冻硬了。');
    }
    return;
  }
  const end=Math.min(6,v.warmTurns+moves);
  s.setCnt(age,end);
  if(visible){
    if(v.warmTurns<3 && end>=3)e.print('The warm air makes the icicle glisten.\n\n在温暖的空气里，冰锥开始泛起水光。');
    if(v.warmTurns<4 && end>=4)e.print(v.carried
      ?"It's getting hard to hold the slippery icicle.\n\n冰锥湿滑，越来越难握住了。"
      :'It looks as if the icicle is starting to melt.\n\n冰锥看起来开始融化了。');
    if(v.warmTurns<5 && end>=5)e.print(v.carried
      ?'The icicle is almost too slippery to hold.\n\n冰锥滑得几乎握不住了。'
      :'The icicle is melting away as you watch.\n\n你看着冰锥渐渐融去。');
    if(end===6)e.print(v.carried
      ?'The melting icicle slips from your grasp and shatters to bits at your feet.\n\n融化的冰锥从手中滑脱，在你脚边摔得粉碎。'
      :"The icicle slowly melts away. Soon there's nothing left of it.\n\n冰锥慢慢融化，不一会儿就消失了。");
  }
  if(end===6)s.destroy('icicle');
}
