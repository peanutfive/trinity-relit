import {SKELETON_KEY as key,skeletonKeyDescription} from './ossuary-key.js';

// The same portable key can be held, fitted into the wall or held by the wight.
export const BARROW_SOCKET='barrow_keyhole';
const wightHand='barrow_wight';
const rule='barrow_passage_rules', legacy='barrow_legacy_escape', gate='barrow_spiked_gate',
  chute='barrow_open_slope', slide='barrow_used_slope', pending='barrow_gate_falling';
export const BARROW_ENDING='barrow_terminal_river';
export const barrowEndingIntro='Something sharp closes around your throat. It caresses your chin and the nape of your neck, delighting in the living warmth. Then, with a quick, practiced SNAP, it breaks your neck at the collarbone.\n\n尖利的东西扣住了你的喉咙，摩挲着你的下巴和后颈，贪恋活人的体温。随后只听咔嚓一声，你的脖颈在锁骨上方折断了。';
const flag=(s,id)=>s.hasFlag?.(id) ?? s.flags?.has?.(id) ?? s.flags?.includes?.(id) ?? false;
const darkText="It's too dark to see.\n\n四下漆黑，什么也看不见。";
const noExit="There's no exit that way.\n\n那个方向没有出口。";
const closed='The spiked door blocks your path.\n\n带刺的门挡住了去路。';
const wightRefusal="You'd have to get uncomfortably close to the barrow wight to do that.\n\n要这样做，你就得靠墓灵近得令人发毛。";
const doors=['door','spiked door','门','铁门','刺门'], hole=['hole','keyhole','small hole','孔','墙孔','小孔','钥匙孔'],
  keys=['key','skeleton key','骸骨钥匙','钥匙','骷髅钥匙'], slope=['slope','hidden slope','斜坡','滑坡'],
  passage=['opening','dark opening','开口','洞口'];
const refused=(to,fail)=>({to,when:()=>false,fail});

export function barrowView(state){
  const at=state.itemLoc || {};
  const shines=id=>id==='splinter' || flag(state,'lantern_on');
  const hand=id=>['inventory','worn'].includes(at[id]);
  const lights=['lantern','splinter'].filter(shines);
  const carriedLight=lights.find(hand) || null;
  const light=lights.find(id=>hand(id)||at[id]==='barrow') || null;
  const legacyEscape=flag(state,legacy);
  return {light,carriedLight,dark:!light,legacyEscape,gateClosed:flag(state,gate) && !legacyEscape,
    slopeOpen:flag(state,chute),keyFitted:at[key]===BARROW_SOCKET,keyOnWight:at[key]===wightHand,
    wightVisible:!!light && flag(state,'barrow_wight_seen')};
}

export function initializeBarrow(s){s.setFlag(rule);}
export function restoreBarrow(s){
  if(flag(s,rule))return;
  // Old underground and mound saves had no descent puzzle or light requirement.
  // Preserve a way out until they reach the cemetery or use the actual slide.
  if(['barrow','ossuary','underground_1','underground_2','underground_3'].includes(s.room))s.setFlag(legacy);
  initializeBarrow(s);
}

function barrowDesc(s){
  const v=barrowView(s);
  if(v.dark && !flag(s,pending))return darkText;
  const en=v.light==='lantern'?"The lantern's faltering beam":v.light==='splinter'?"The splinter's ghostly flicker":'The dim light from outside';
  const cn=v.light==='lantern'?'灯笼微弱的光束':v.light==='splinter'?'木片幽幽闪烁的光':'外面透进的微光';
  let text=en+' does little to dispel the gloom of this subterranean passage. Craggy walls bend away to the north and south'
    +(v.slopeOpen?'; chill vapors rise from a slope that descends into darkness.':'.')+'\n\n'+cn+'几乎驱不散地下通道的阴暗。崎岖的岩壁向南北两边弯去。'+(v.slopeOpen?'一条斜坡没入黑暗，寒雾正从坡底升起。':'');
  if(v.wightVisible || (flag(s,pending) && flag(s,'barrow_wight_seen')))text+='\n\nA barrow wight is eyeing you from the darkness close at hand.'+(v.keyOnWight?" It's clutching a skeleton key in one of its long, sharp claws.":'')+'\n\n一个墓灵正从近处的黑暗中盯着你。'+(v.keyOnWight?'它用一只尖而长的爪子攥着骸骨钥匙。':'');
  text+=v.keyFitted?'\n\nA skeleton key is sticking out of the wall.\n\n一把骸骨钥匙从墙上探出。':'\n\nA small hole is visible in the wall.\n\n墙上有个小孔。';
  return text;
}

function onBarrowEnter(s,e){
  const v=barrowView(s);
  if(flag(s,pending)){
    s.clearFlag(pending);
    e.print('A clatter breaks the silence! You turn, and watch helplessly as a spiked door crashes down across the south exit.\n\n一阵巨响打破了寂静！你回过头，眼看着一道带刺的门轰然坠下，封住了南边的出口。');
    if(v.dark){
      e.ui.location('Darkness','黑暗');
      e.print("It's completely dark.\n\n四周彻底暗了下来。");
      e.print('Something is breathing in the darkness.\n\n黑暗里有什么东西正在呼吸。');
      if(v.keyFitted){
        s.moveItem(key,wightHand);
        e.print('You hear a noise that sounds suspiciously like a skeleton key being drawn from a hole.\n\n你听见一个响动，像极了一把骸骨钥匙被从孔里抽出来。');
      }
    }else if(!v.wightVisible){
      e.print('Something just moved. You peer uneasily beyond the pool of light around the '+v.light+'. Nothing. Then, as your eyes adjust, you descry a vaguely human outline crouched against the tunnel wall.\n\n有什么东西动了一下。你不安地望向光圈以外。起初什么也没看到，随后眼睛适应了黑暗，你辨出一个朦胧的人影，正蹲在隧道壁旁。');
    }
    if(!flag(s,'barrow_wight_seen'))e.print('"Barrow wight," mutters a voice in your ear.\n\n“墓灵。”一个声音在你耳边低语。');
  }
  s.setFlag('barrow_wight_seen');
}
function entryFromCemetery(){
  return {to:'barrow',act(s){s.clearFlag(legacy);s.setFlag(gate);s.setFlag(pending);s.setCnt('barrow_dark_turns',0);}};
}
export function withCemeteryPassage(room){
  return {...room,exits(s){const north=entryFromCemetery();return {...room.exits(s),n:north,in:north};}};
}

function lose(s,e,preface){
  if(preface)e.print(preface);
  s.setFlag(BARROW_ENDING);s.dead=true;
  e.print(barrowEndingIntro);
}

export function barrowDirection(s,e,dir){
  const v=barrowView(s);
  if(!v.dark || v.legacyEscape)return false;
  if(s.room==='ossuary' && dir==='s')lose(s,e,"It's completely dark.\n\n四周彻底暗了下来。");
  else if(s.room==='barrow' && dir==='n')lose(s,e,'You stumble into the lightless tunnel.\n\n你跌跌撞撞地走进漆黑的通道。');
  else return false;
  return true;
}

function turnKey(s,e){
  const v=barrowView(s);
  if(v.keyOnWight)return e.print(wightRefusal);
  if(!v.keyFitted)return e.print("Turning the skeleton key wouldn't do anything useful.\n\n光转动手里的骸骨钥匙没有什么用。");
  if(v.slopeOpen)return e.print("The skeleton key won't turn anymore.\n\n骸骨钥匙已经转不动了。");
  s.setFlag(chute);
  e.print('You slowly twist the key in the hole. The ground under your feet is moving! You leap out of the way, and watch as a hidden slope opens up beneath the keyhole.\n\n你慢慢转动孔中的钥匙。脚下的地面动了！你往旁边一跳，只见锁孔下方露出一条隐蔽的斜坡。');
  if(!flag(s,'barrow_slope_scored')){
    s.setFlag('barrow_slope_scored');s.addScore(1);
    e.print('[Your score just went up by 1 point. The total is now '+s.score+' out of 100.]\n\n[你的得分增加了 1 分，现在是 '+s.score+' 分，满分 100 分。]');
  }
}

export function withBarrowPassage(room){
  return {...room,desc:barrowDesc,onEnter:onBarrowEnter,exits(s){
    const v=barrowView(s);
    const other=v.legacyEscape?{to:'cemetery',act:state=>state.clearFlag(legacy)}:refused('barrow',closed);
    const north={to:'ossuary',text:'The barrow wight slinks out of your way.\n\n墓灵悄悄避开，为你让出路来。'};
    const exits={n:north,s:other};
    if(v.legacyEscape){exits.out=other;exits.in=north;}
    if(v.slopeOpen)exits.d={to:'ice_cavern',text:'You slide down into gloom that grows colder and colder...\n\n你顺坡滑进黑暗中，四周越来越冷……',act(state){
      state.clearFlag(chute);state.clearFlag(legacy);state.setFlag(slide);state.setFlag('barrow_slide_arrival');state.setFlag('waterfall_opening_found');
    }};
    return exits;
  },events:[
    {id:'examine_door_barrow',match:{verb:['examine'],noun:doors},text:'The door bristles with iron spikes.\n\n门上布满了铁刺。'},
    {id:'barrow_open_gate',match:{verb:['open'],noun:doors},text:'You strain against the spiked door, but to no avail.\n\n你用力推那扇带刺的门，却毫无用处。'},
    {id:'barrow_close_gate',match:{verb:['close'],noun:doors},text:"It's already closed.\n\n门已经关着了。"},
    {id:'examine_hole_barrow',match:{verb:['examine'],noun:hole},text:s=>barrowView(s).keyFitted?"There's a skeleton key in it.\n\n孔里插着一把骸骨钥匙。":'The hole is quite small.\n\n这个孔相当小。'},
    {id:'peer_in_barrow_hole',match:{verb:['peer_inside'],noun:hole},text:s=>barrowView(s).keyFitted
      ?'The skeleton key is blocking the hole.\n\n骸骨钥匙挡住了孔眼。'
      :'It occurs to you that there might be another barrow wight beyond that wall, waiting to jab a hot spike into your eye. You decide not to risk it.\n\n你忽然想到，墙后面说不定还有个墓灵，正等着拿滚烫的尖刺戳你的眼睛。你决定不冒这个险。'},
    {id:'key_against_barrow_gate',match:{verb:['put'],noun:keys,noun2:doors},when:s=>s.carrying(key),text:"The spiked door isn't open.\n\n带刺的门没有开。"},
    {id:'pocketed_key_at_socket',match:{verb:['put','insert'],noun:keys,noun2:hole},when:s=>s.inPocket(key),text:"You'll have to take it out of your pocket first.\n\n你得先把它从口袋里拿出来。"},
    {id:'fit_barrow_key',match:{verb:['put','insert'],noun:keys,noun2:hole},when:s=>s.carrying(key),act(s,e){s.moveItem(key,BARROW_SOCKET);e.print('The skeleton key slides into the hole with a satisfying click.\n\n骸骨钥匙滑进孔中，咔哒一声嵌稳了。');},text:''},
    {id:'turn_barrow_key',match:{verb:['turn'],noun:keys},act:turnKey,text:''},
    {id:'take_barrow_key',match:{verb:['take'],noun:keys},when:s=>barrowView(s).keyFitted||barrowView(s).keyOnWight,act(s,e){
      const v=barrowView(s);
      if(v.keyOnWight)return e.print(wightRefusal);
      if(v.slopeOpen)return e.print('The key is firmly locked into place.\n\n钥匙牢牢地锁在孔里。');
      if(s.carryCount()>=8)return e.print("You're holding too much already.\n\n你已经拿不下更多东西了。");
      s.take(key);e.print('You take the skeleton key out of the hole.\n\n你从孔里拔出了骸骨钥匙。');
    },text:''},
    {id:'inspect_fitted_key',match:{verb:['examine'],noun:keys},when:s=>barrowView(s).keyFitted||barrowView(s).keyOnWight,text:skeletonKeyDescription},
    {id:'inspect_barrow_slope',match:{verb:['examine'],noun:slope},text:'The slope leads down into darkness.\n\n斜坡向下延伸，没入黑暗。'},
    {id:'descend_barrow_slope',match:{verb:['enter','climb','descend'],noun:slope},async act(s,e){await e._handleDirection('d');},text:''},
    {id:'look_barrow_wight',match:{verb:['examine'],noun:['wight','barrow wight','墓灵','守卫']},text:"One of the barrow wight's eyes dangles from its socket on a moist pink nerve. The other glares back at you from the darkness of the tunnel.\n\n墓灵的一只眼睛靠着湿润的粉色神经吊在眼眶外，另一只眼睛从隧道的黑暗中瞪着你。"},
  ]};
}

export function withOssuaryPassage(room){
  return {...room,exits(s){
    const {out,...others}=room.exits(s);
    const exits={...others,s:'barrow'};
    if(flag(s,legacy))exits.out=out;
    return exits;
  },events:[
    {id:'ossuary_enter_opening',match:{verb:['enter'],noun:passage},async act(s,e){await e._handleDirection('s');},text:''},
    {id:'ossuary_examine_opening',match:{verb:['examine'],noun:passage},text:'The opening leads south.\n\n洞口通向南面。'},
    ...['splinter','lantern'].map(id=>({id:'ossuary_send_'+id,match:{verb:['put','throw'],noun:[id],noun2:passage},when:s=>s.carrying(id),act(s,e){
      s.moveItem(id,'barrow');
      e.print(id==='lantern'?'The lantern disappears into the dark opening.\n\n灯笼消失在漆黑的洞口里。':'The splinter disappears into the dark opening.\n\n木片消失在漆黑的洞口里。');
    },text:''})),...room.events,
  ]};
}

export function withBarrowCavern(room){
  return {...room,onEnter(s,e){
    room.onEnter?.(s,e);
    if(flag(s,'barrow_slide_arrival')){
      s.clearFlag('barrow_slide_arrival');
      e.print('With a rusty creak, the slope behind you retracts into the ceiling. A clatter and THUMP fill the cavern with a sinister echo. Then everything is quiet.\n\n伴着一声锈涩的吱呀，身后的滑坡缩回洞顶。咣当一声，沉重的回响传遍洞穴，随后一切归于寂静。');
    }
  }};
}

export function parseBarrowCommand(roomId,text){
  if(roomId==='ossuary' && /^(?:进入|钻进)(?:南边的)?(?:开口|洞口)$/.test(text))
    return {type:'simple',verb:'enter',noun:'opening'};
  if(roomId!=='barrow')return null;
  if(/^(?:look in(?:to)? (?:the )?(?:hole|keyhole)|(?:朝|往)(?:墙孔|小孔)里看)$/.test(text))
    return {type:'simple',verb:'peer_inside',noun:'hole'};
  if(/^(?:把|将)?(?:骸骨|骷髅)?钥匙(?:插入|放入|插进)(?:墙孔|小孔|孔中|孔)$/.test(text))
    return {type:'compound',verb:'put',noun:'key',prep:'in',noun2:'hole'};
  if(/^(?:转动|旋转|拧动)(?:骸骨|骷髅)?钥匙$/.test(text))
    return {type:'simple',verb:'turn',noun:'key'};
  if(/^(?:拔出(?:骸骨|骷髅)?钥匙|take (?:the )?(?:skeleton )?key (?:out of|from) (?:the )?hole)$/.test(text))
    return {type:'simple',verb:'take',noun:'key'};
  if(/^(?:climb down (?:the )?slope|(?:滑下|走下)(?:斜坡|滑坡))$/.test(text))
    return {type:'direction',dir:'d'};
  return null;
}

export function freeBarrowAction(s,cmd){
  const dir=cmd?.dir;
  if(s.room==='ice_cavern' && flag(s,slide) && (dir==='u' || slope.includes(cmd?.noun)))
    return 'The slope you saw here before is gone now.\n\n你先前在这里见过的斜坡已经消失了。';
  if(s.room==='ossuary' && dir==='out' && !flag(s,legacy))
    return "You're already outside.\n\n你已经在外面了。";
  if(s.room!=='barrow')return null;
  const v=barrowView(s);
  if(dir==='n' && v.light && !v.carriedLight && !v.legacyEscape){
    const item=v.light==='lantern'?'灯笼':'木片';
    return "The barrow wight's eye grows wide and bold as your shadow blocks the "+v.light+". You hesitate, then slowly retreat until the "+v.light+" is well within reach.\n\n你的影子挡住了"+item+"的光，墓灵瞪大眼睛，越发大胆。你迟疑了一下，慢慢退回到伸手就能够着"+item+"的地方。";
  }
  if(!v.legacyEscape){
    if(dir==='s')return v.dark?'Something hard blocks your path.\n\n有个坚硬的东西挡住了去路。':closed;
    if(dir==='in')return '[Which way do you want to go in?]\n\n[你想往哪个方向进去？]';
    if(dir==='out')return '[Which way do you want to go out?]\n\n[你想往哪个方向出去？]';
  }
  if(dir==='d' && !v.slopeOpen)return "You don't see any exit that way.\n\n你没有看到那边有出口。";
  if(dir && !['n','s','in','out','d'].includes(dir))return noExit;
  if(v.dark && (cmd?.cmd==='look' || ['examine','peer_inside'].includes(cmd?.verb)
    || hole.includes(cmd?.noun2) || (keys.includes(cmd?.noun) && !s.has(key))))return darkText;
  if(['wall','墙','墙壁'].includes(cmd?.noun) && cmd.verb==='examine')return "[You don't need to refer to the wall to complete this story.]\n\n[要完成这个故事，你无需指明墙壁。]";
  if(slope.includes(cmd?.noun) && !v.slopeOpen)return "You can't see any way up.\n\n这里看不见往上的路。";
  if(!keys.includes(cmd?.noun))return null;
  if(['put','insert'].includes(cmd.verb) && hole.includes(cmd.noun2) && !s.has(key))
    return "You're not holding a skeleton key.\n\n你手里没有骸骨钥匙。";
  if(!s.has(key) && !s.inRoom(key) && !v.keyFitted && !v.keyOnWight && ['examine','take','turn'].includes(cmd.verb))
    return "You can't see any key here.\n\n这里看不到钥匙。";
  return null;
}

export function advanceBarrow(s,e,wasDark){
  if(s.dead || s.room!=='barrow' || wasDark===null || flag(s,legacy))return;
  if(!barrowView(s).dark){
    if(wasDark)e.describeRoom();
    if(s.cnt('barrow_dark_turns'))s.setCnt('barrow_dark_turns',0);
    return;
  }
  if(!wasDark){lose(s,e,"It's completely dark.\n\n四周彻底暗了下来。");return;}
  const turn=s.cnt('barrow_dark_turns')+1;
  s.setCnt('barrow_dark_turns',turn);
  if(turn===1)e.print('The breathing is getting closer.\n\n呼吸声越来越近了。');
  else if(turn===2)e.print('Only a few feet lie between you and the breathing.\n\n那呼吸声离你只有几英尺了。');
  else lose(s,e);
}
