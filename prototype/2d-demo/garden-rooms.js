// Standalone umbrella outcomes observed on release 12, serial 860926.
// The shared text edition and the seated puzzle are deliberately left alone.
const recovery="Painfully, you regain your footing and snap the umbrella shut.\n\n你痛苦地站稳，啪地合上了伞。";
const westGust="The west wind fills the umbrella the moment you open it. You're blown helplessly eastward ";
const eastGust="The east wind fills the umbrella the moment you open it. You're blown helplessly westward ";

function openOnFoot(state,engine) {
  const west=state.hasFlag('wind_changed');
  if(state.room==='lancaster_walk' && west){
    engine.print(westGust+"onto the grass.\n\n"+
      "As you stumble across the lawn you sense a strange motion around you. Looking down, you watch with horror as the grass begins to ripple and writhe with vegetable indignance!\n\n"+
      "Angry green stalks whip around your legs, pull you to the ground and drag you, kicking and screaming, back to the paved surface of the Lancaster Walk.\n\n"+
      "A chorus of offended little voices subsides as you regain your footing and snap the umbrella shut.\n\n"+
      "伞刚撑开，西风就灌满了伞面。你身不由己地向东飞上了草坪。\n\n"+
      "你踉跄着穿过草坪，觉得周围有什么东西在动。低头一看，草叶正愤愤不平地翻涌、扭动！\n\n"+
      "愤怒的草茎缠住你的双腿，把你拽倒在地。你又踢又叫，还是被拖回了兰开斯特小路的路面。\n\n"+
      "你站稳脚跟，啪地收起雨伞。四周细小的抗议声渐渐平息。");
    return;
  }
  if(state.room==='lancaster_walk'){
    engine.print(eastGust+"past the Round Pond to the Broad Walk, where you careen into the statue of Queen Victoria.\n\n东风灌满了伞面。你被一路向西吹过圆池塘，冲上大道，一头撞上维多利亚女王的雕像。\n\n"+recovery);
    engine.moveTo('broad_walk');
    return;
  }
  if(west){
    engine.print(westGust+"until you collide with a crowd of offended nannies.\n\n西风灌满了伞面。你被向东吹去，撞进一群气恼的保姆中间。\n\n"+recovery);
    return;
  }
  engine.print(eastGust+"past Inverness Terrace to the Black Lion Gate, where you collide with a crowd of offended nannies.\n\n东风灌满了伞面。你被一路向西吹过因弗内斯台，在黑狮门撞进一群气恼的保姆中间。\n\n"+recovery);
  engine.moveTo('black_lion_gate');
}

export function gardenRooms(rooms){
  const result={...rooms};
  for(const id of ['lancaster_walk','lancaster_gate']){
    const room=rooms[id];
    result[id]={...room,events:room.events.map(event=>
      ['open_umbrella_lw','open_umbrella_lg'].includes(event.id)
        ? {...event,act:(s,eng)=>s.hasFlag('in_pram')?event.act(s,eng):openOnFoot(s,eng)}
        : event)};
  }
  result.lancaster_gate.desc=s=>{
    const text=rooms.lancaster_gate.desc(s);
    return s.hasFlag('wind_changed')?text.replace('stiff east wind','stiff west wind').replace('强劲的东风','强劲的西风'):text;
  };
  // The original names Lancaster Gate as the crowd's point of origin
  // even though the traveller is standing at Black Lion Gate.
  const lion=rooms.black_lion_gate;
  result.black_lion_gate={...lion,desc:s=>lion.desc(s).replace(
    '保姆和游客匆匆穿过兰开斯特门，加入沿大道(s)向南滚动的婴儿车行列。',
    '从兰开斯特门匆匆赶来的保姆和游客，在这里汇入沿大道向南的婴儿车流。'),
    events:lion.events.map(event=>event.id==='examine_pram_blg'
      ? {...event,text:s=>s.hasFlag('pram_open')
        ? 'It looks as if the perambulator is open.\n\n婴儿车的车篷已经打开了。':event.text}
      : event)};
  const dial=rooms.the_wabe;
  result.the_wabe={...dial,events:dial.events.map(event=>{
    if(event.id!=='examine_sundial')return event;
    return {...event,text(s){
      if(!s.hasFlag('gnomon_unscrewed'))return event.text;
      const loose=s.itemAt('gnomon')==='the_wabe';
      return event.text.replace(/ A triangular gnomon[^.]+\./,
        ' A threaded hole is set into the center of the dial.'+(loose?' You also see a gnomon lying on top.':''))
        .replace(/三角形的指针[^。]+。/,'表盘中央有一个带螺纹的小孔。'+(loose?'指针平躺在盘面上。':''));
    }};
  })};
  return result;
}
