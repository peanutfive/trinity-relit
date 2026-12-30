// The dish holds the traveller; the film is a temporary enclosure, never cargo.
const IN_DISH='giant_bubble_dish', WRAPPED='giant_bubble_wrapped';
const AGE='giant_bubble_age', CYCLE='promontory_boy_cycle';
const has=(state,key)=>state.hasFlag?.(key) ?? state.flags?.includes(key) ?? false;
const progress=[
  'The soapy film around you shimmers with iridescent color.\n\n包着你的皂膜泛起虹彩。',
  'The soapy film around you is sagging a bit.\n\n包着你的皂膜有些下垂了。',
  "The soapy film around you won't hold up much longer.\n\n包着你的皂膜眼看就要撑不住了。",
  'The soapy film around you bursts with a flabby pop.\n\n包着你的皂膜噗地一声破了。',
];

export function giantFilmView(state){
  return {inDish:state.room==='promontory' && has(state,IN_DISH),wrapped:has(state,WRAPPED),
    age:state.counters?.[AGE] || 0};
}

export function parseDishCommand(state,text){
  if(state?.room!=='promontory')return null;
  if(/^(?:look in(?:to)? (?:the )?dish|看碟子里)$/.test(text))
    return {type:'simple',verb:'examine',noun:'dish'};
  if(/^(?:follow (?:the )?boy|跟随男孩)$/.test(text))return {type:'simple',verb:'dish_follow'};
  if(/^(?:talk to (?:the )?boy|和男孩说话)$/.test(text))return {type:'simple',verb:'dish_talk'};
  if(/^(?:(?:enter|follow) (?:the )?dish|(?:climb|get) (?:in|into) (?:the )?dish|(?:进入|爬进|涉入)(?:肥皂水)?碟子?)$/.test(text))
    return {type:'simple',verb:'dish_enter',noun:'dish'};
  if(/^(?:exit (?:the )?dish|(?:climb|get) out of (?:the )?dish|(?:离开|爬出)(?:肥皂水)?碟子?)$/.test(text))
    return {type:'simple',verb:'dish_exit',noun:'dish'};
  return null;
}

export function handleDishAction(state,engine,command){
  if(state.room!=='promontory')return false;
  const view=giantFilmView(state);
  if(command.verb==='dish_follow'){
    engine.print('But the boy is right here.\n\n可男孩就在这里。');
  }else if(command.verb==='dish_exit'){
    engine.print(view.inDish?'You clamber out of the dish.\n\n你攀着碟沿爬了出来。':"You're not in the dish.\n\n你没站在碟子里。");
    state.clearFlag(IN_DISH);
  }else if(command.verb==='dish_enter'){
    if(view.inDish)engine.print("You're already in the dish.\n\n你已经站在碟子里了。");
    else{
      engine.print(view.wrapped?'You clamber over the edge of the dish. The soapy film around you bursts with a flabby pop, and you find yourself up to your knees in white, slippery water.\n\n你翻过碟沿，身上的皂膜噗地破了。滑腻的白色皂水没过了你的膝盖。':
        'You clamber over the edge of the dish, and find yourself up to your knees in white, slippery water.\n\n你翻过碟沿，滑腻的白色皂水没过了你的膝盖。');
      state.setFlag(IN_DISH);
      state.clearFlag(WRAPPED);
      state.setCnt(AGE,0);
    }
  }else return false;
  return true;
}

export function advanceGiantFilm(state,engine){
  if(state.chapter!=='wabe' || state.dead)return;
  const view=giantFilmView(state);
  if(view.wrapped){
    const age=Math.min(view.age+1,progress.length);
    engine.print(progress[age-1]);
    state.setCnt(AGE,age);
    if(age===progress.length)state.clearFlag(WRAPPED);
  }
  if(state.room!=='promontory')return;
  const phase=state.cnt(CYCLE)%3;
  state.setCnt(CYCLE,(phase+1)%3);
  if(view.inDish && phase===0){
    state.clearFlag(IN_DISH);
    state.setFlag(WRAPPED);
    state.setCnt(AGE,0);
    engine.print("The boy dips the bubble wand in the dish and swishes it around. Trapped in a whirlpool of suds, you cling helplessly to the boy's wand.\n\n男孩把泡泡棒浸进碟子里搅了搅。泡沫打起旋来，你只得紧紧攀住他的泡泡棒。");
    engine.print('The boy pulls the bubble wand out of the dish, puts it to his lips and blows a big soap bubble. You find yourself slowly drifting to the ground, enveloped in a soapy film of iridescent color.\n\n男孩举起泡泡棒，凑到唇边吹出一个大泡泡。一层虹彩皂膜裹着你，你缓缓飘向地面。');
    state.setCnt(CYCLE,2);
  }
}

// Keep the size clues with the things the player inspects. On entry the
// shape of the crag and its trails are the useful bearings.
const detail={
  examine_boy_prom:"The boy measures approximately forty feet from head to toe, and probably weighs several tons. He's wearing a pair of stereo headphones.\n\n男孩从头到脚约有四十英尺，怕是有好几吨重。他戴着一副立体声耳机。",
  examine_headphones_prom:"Except for their size (about four feet across), you see nothing unusual about the headphones.\n\n除了足有四英尺宽，这副耳机看起来没什么特别的。",
  examine_dish_prom:"The dish is about the size of a small swimming pool, and is filled to the brim with soapy water.\n\n碟子有小游泳池那么大，肥皂水一直漫到碟沿。"
};
export function withPromontory(room){
  return {...room,desc(s){
    // Preserve the bilingual presence paragraph for the existing visual
    // filter and its fallback when the boy isn't drawn. Size is inspect-only.
    const presence=room.desc(s).split('\n\n',2).join('\n\n');
    const trail=s.flipped?'southwest':'southeast';
    return 'This crag of rock juts out over the surrounding chasm, ending at an abrupt drop several hundred feet deep. Rugged trails wind south and '+trail+'.\n\n这块山岩探出深渊，尽头是几百英尺深的断崖。两条崎岖的小径蜿蜒通往南方和'+(s.flipped?'西南':'东南')+'方。\n\n'+presence;
  },events:room.events.map(event=>Object.hasOwn(detail,event.id)?{...event,text:detail[event.id]}:event)};
}
