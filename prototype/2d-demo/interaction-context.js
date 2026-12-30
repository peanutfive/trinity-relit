import {cageLatchInHand} from './ranch-encounter.js';
import {canDonShroud} from './ferry-exploration.js';
import {darkTunnel} from './underground-skink.js';
import {canUnfoldInJapan} from './crossing-clues.js';
import {resolveInteraction,resolveHeldSelf} from './interaction-intent.js';
import {dialWalk,canReadBolt} from './wabe-exploration.js';
import {lemmingCageControl} from './cottage-cage-layout.js';
import {closetView} from './ranch-closet-story.js';
const navigation=/^(?:n|ne|e|se|s|sw|w|nw|u|d|in|out|enter (?:white |front |back )?door|enter water|enter dory|exit dory)$/;
function physicalHint(command,target){
  if(target.id==='assembly_room:paper' || target.id==='assembly_room:bench'){
    if(command?.startsWith('put '))return target.id==='assembly_room:paper'?'放到纸上':'放到台上';
  }
  if(command==='put key in hole')return '插入钥匙';
  if(command==='put key in door')return '试试钥匙';
  if(command==='turn key')return '转动钥匙';
  if(command==='search bones')return '翻找骸骨';
  if(command==='take key')return '拿起钥匙';
  if(command==='take lantern')return '拾起灯笼';
  if(command?.endsWith(' in stove pipes'))return '试着放入';
  if(command==='take bandage'&&target.id==='ranch:item:bandage')return '拾起绷带';
  if(command==='take watch'&&target.id==='ranch:item:watch')return '拾起手表';
  if(target.kind==='jeep_door' && command==='open door')return '打开车门';
  if(target.kind==='jeep_door' && command==='close door')return '关上车门';
  if(/^give (book|bookmark|steel key|dead lemming|ruby|bandage|credit card) to (roadrunner|rattlesnake)$/.test(command))return '递出手中物';
  if(/^take (book|bookmark|steel key|dead lemming|ruby|bandage|credit card) from roadrunner$/.test(command))return '从喙中取回';
  if(command==='put garlic in cauldron'||command==='put skink in cauldron')return '投入锅中';
  if(command==='put garlic on pile')return '放回堆上';
  if(command==='take garlic')return '拾起蒜瓣';
  if(command==='search refuse')return '翻找';
  if(command==='look in cauldron')return '往锅里看';
  if(command==='turn page')return '翻一页';
  if(command==='move log')return '试着搬动';
  if(command==='take ruby'&&target.itemId==='ruby'&&target.focusPoint)return '拿起红宝石';
  if(command==='take bandage'&&target.itemId==='bandage'&&target.focusPoint)return '拾起绷带';
  if(command==='put ruby on box')return '放在箱盖上';
  if(command==='look at roadrunner through binoculars')return '举起望远镜';
  if(command==='put slip in book')return '夹入书中';
  if(command==='take slip')return '拾起书签';
  if(command==='take book')return '拿起书';
  if(command==='take lemming')return '伸手轻拿';
  if(command==='put lemming in cage'||command==='put skink in cage')return '放进鸟笼';
  if(command==='ride bird')return '登上鸟背';
  if(command==='take cage')return '拿起鸟笼';
  if(command==='open cage')return '打开鸟笼';
  if(command==='close cage')return '关上鸟笼';
  if(command==='put gnomon in hole')return '装入指针';
  if(command==='unscrew gnomon')return '拧下指针';
  if(command==='take gnomon')return '拾起指针';
  if(command==='give silver coin to oarsman')return '递出银币';
  if(command==='give credit card to oarsman')return '递出信用卡';
  if(command==='give spade to oarsman')return '递出铲子';
  if(command==='take map'||command==='take sink'||command==='take stove pipes')return '试着取下';
  if(command?.startsWith('put ') && command.endsWith(' in sink'))return '放入洗手池';
  if(command?.endsWith(' in cupboard'))return '放进橱柜';
  if(target.kind==='ranch_tableware'||target.visualOptions?.onShelf && command?.startsWith('take '))return '拿起';
  if(command==='open box')return '打开';
  if(/^push (switch|button)$/.test(command||''))return '按下';
  return null;
}
// The nearby prompt and the F handler consume this same read-only decision.
// A selected prop must never relabel a passage as a puzzle-item combination.
export function keyboardInteraction(state,target,{heldItem=null,observed=new Set()}={}){
  if(canDonShroud(state,heldItem) && (!target || ['islet_ferry','islet_oarsman','completion_river'].includes(target.kind)))
    return {type:'self',command:'wear shroud',hint:'披上裹尸布'};
  if(!target&&heldItem==='slip'&&state.carrying('slip')&&['desert','ranch'].includes(state.chapter))
    return {type:'self',command:'read bookmark',hint:'细看纸片'};
  if(!target && heldItem==='snapshot' && state.carrying('snapshot'))
    return {type:'self',command:'examine snapshot',hint:'细看照片'};
  if(!target && !heldItem && darkTunnel(state))return {type:'self',command:'look',hint:'摸索四周'};
  if(cageLatchInHand(state,heldItem))return {type:'self',command:'open cage',hint:'拨开笼闩'};
  if(state.room==='closet' && !target && closetView(state).snake==='atDoor')
    return {type:'self',command:'close closet door',hint:'合上身旁的门'};
  if(target?.kind==='ranch_snake' && heldItem==='cage')
    return {type:'target',target,command:null,hint:'试探响尾蛇'};
  // The door is the only tactile landmark in this tiny, pitch-black room.
  // Closing the swung leaf changes the handle position and can leave it behind the player.
  if(state.room==='closet' && !closetView(state).lit)
    return {type:'self',command:'open closet door',hint:'推开门'};
  if(['jeep_cabin_part','jeep_floor_wallet','jeep_boarding'].includes(target?.kind)){
    const command=resolveInteraction(state,target,{heldItem,observed});
    return {type:'target',target,command,hint:target.actions.find(action=>action.command===command).label};
  }
  if(state.chapter==='prologue' && !['door','water_edge'].includes(target?.kind)){
    if(state.room==='round_pond' && heldItem==='paper_bird' && state.has(heldItem)){
      const command=resolveHeldSelf(heldItem,state);
      return {type:'self',command,hint:command==='open paper bird'?'展开纸鸟':'读纸条'};
    }
    if(state.hasFlag('in_pram') && heldItem==='umbrella' && state.has('umbrella'))
      return {type:'self',command:'open umbrella',hint:'撑开雨伞'};
    if(!target && heldItem==='umbrella' && state.has(heldItem) && ['lancaster_gate','lancaster_walk'].includes(state.room))
      return {type:'self',command:'open umbrella',hint:'撑开雨伞'};
    if(target){
      const command=resolveInteraction(state,target,{heldItem,observed});
      const action={'open pram':'打开车篷','push pram':'推车','enter pram':'坐进车里','exit pram':'下车',
        'unscrew gnomon':'拧下指针','open umbrella':'撑开雨伞'}[command];
      const hint=heldItem&&!action?'尝试 · '+target.label:action||(/^take /.test(command||'')?'拿取 · ':'')+target.label;
      return {type:'target',target,command,hint};
    }
  }
  if(state.room==='cottage' && heldItem==='skink'){
    if(!target && state.inPocket('skink'))
      return {type:'self',command:'take skink',hint:'从口袋取出'};
    if((!target || target.kind==='skink_hand') && state.carrying('skink') && state.has('cage'))
      return {type:'self',command:'put skink in cage',hint:'放进鸟笼'};
  }
  if(heldItem==='paper_bird' && !target && canUnfoldInJapan(state))
    return {type:'self',command:'open paper bird',hint:'展开纸鸟'};
  if(heldItem==='gnomon' && !target && canReadBolt(state))
    return {type:'self',command:'examine bolt',hint:'细看指针底端'};
  if(state.room==='japan_thin_air' && heldItem==='umbrella' && state.has('umbrella'))
    return {type:'self',command:'open umbrella',hint:'撑开雨伞'};
  const passage=['passage','mushroom_gate','pacific_gate','tundra_gate','islet_gate','islet_ferry','japan_door','japan_air_threshold','giant_paper_bird','stairs','door','water_edge'].includes(target?.kind);
  if(state.room==='orbit_space' && target?.selectable){
    const command=resolveInteraction(state,target,{heldItem,observed});
    const action=target.actions.find(a=>a.command===command);
    if(action)return {type:'target',target,command,hint:action.label};
  }
  if(state.room==='orbit_space' && heldItem==='spade' && state.hasFlag('orbit_film_frozen') && state.has('spade'))
    return {type:'self',command:'pop bubble with spade',hint:'触碰泡膜'};
  const inHand=state.has?.('cage')&&lemmingCageControl(state);
  if(inHand&&!passage)return {type:'self',command:inHand.command,hint:inHand.label};
  const self=state.room==='orbit_satellite'&&heldItem==='axe'&&!passage;
  const command=target && resolveInteraction(state,target,{heldItem,observed});
  if(target?.kind==='ug_crevice' && heldItem)
    return {type:'target',target,command,hint:heldItem==='lantern'?'探照缝口':command?'试着塞入':'试探缝口'};
  if(heldItem==='lantern' && state.has('lantern') && !passage && !command)return {type:'self',hint:'拨动灯的开关'};
  if(heldItem==='cage' && state.has('cage') && !passage && !command)return {type:'self',hint:'查看鸟笼'};
  if(self)return {type:'self',hint:'使用手中物品'};
  if(!target)return heldItem==='paperback'?{type:'self',hint:'翻阅'}:null;
  if(command==='enter door'&&target.id==='wading:door')return {type:'target',target,command,hint:'穿过白门'};
  if(state.chapter==='tundra' && target.kind==='passage'){
    const hint=({u:'爬上铁梯',d:'爬下铁梯','enter white door':'穿过白门'})[command];
    if(hint)return {type:'target',target,command,hint};
  }
  if(command==='enter water')return {type:'target',target,command,hint:target.id==='long_water:door'?'向白门涉水':'涉入湖水'};
  const inspecting=/^(examine |read |look$)/.test(command||'');
  if(command==='give ruby to dog'||command==='give bandage to dog')
    return {type:'target',target,command,hint:'递出手中物'};
  if(dialWalk(state) && !passage && command){
    const action=target.actions?.find(a=>a.command===command);
    const label={'examine sundial':'查看日晷','examine splinter':'查看木片','examine shadow':target.inspectionHint||'查看影尖',
      'turn ring':'转动符号环','move log':'搬动朽木'}[command];
    if(label||action?.label)return {type:'target',target,command,hint:label||action.label};
  }
  if((command==='put skink in cage'||command==='put skink in cauldron') && state.inPocket('skink'))
    return {type:'target',target,command,hint:'石龙子还在口袋里'};
  const physical=physicalHint(command,target);
  const hint=command==='read tome'?'阅读书页':target.physicalHint|| (navigation.test(command||'')?target.navigationHint||'通行':command==='wait'?'等候':inspecting?target.inspectionHint||'观察':physical|| (heldItem?'使用手中物品':observed.has(target.id)?target.label:'观察'));
  return {type:'target',target,command,hint};
}
export const chapterObjective=chapter=>({
  prologue:'沿着小径探索，留意身边的人、物品与环境变化。',
  wabe:'沿林间小路前行，留意石头、植物与光影中的细节。',
  japan:'留意沙堆、避难所与身旁的人。',
  underground:'观察通道、光线与身边的装置。',
  orbit:'留意泡膜、卫星与远处的白门。',
  pacific:'沿海岸探索，留意脚手架的上下层与身边的装置。',
  tundra:'辨认冻土与山岩间的通路，留意平台和岩缝中的细节。',
  islet:'沿沙岸探索，留意雾中的水线、船与毒菌。',
  desert:'沿沙漠通路辨认浅坑与远处的地形。',
  ranch:'沿石墙和水库边的小径探索牧场。',
}[chapter]||'观察周围，再试试手中物品能做什么。');
