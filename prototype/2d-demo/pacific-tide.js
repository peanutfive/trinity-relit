// Coastal time is the time at the start of the command. The animal advances
// only on the shore, so time spent inside cannot be inferred from the watch.
const shores=['south_beach','east_beach','north_beach','west_beach'];
const offshoreIslet='pacific_offshore_islet',lagoon='pacific_floating_coconut';
const animalProgress='pacific_animal_approach',animalRoom='pacific_animal_shore',animalRest='pacific_dolphin_quiet';
const west='west_beach';
const flag=(s,key)=>s.hasFlag?.(key) ?? s.flags?.has?.(key) ?? s.flags?.includes?.(key) ?? false;
const island=s=>s?.chapter==='pacific' && flag(s,'mesa_scaffold_crossed');
const text=(en,cn)=>en+'\n\n'+cn;
const name={fin:['fin','鱼鳍'],dolphin:['dolphin','海豚'],coconut:['coconut','椰子'],nuts:['coconuts','椰子'],tree:['tree','椰子树'],islet:['islet','小岛']};

export function pacificTideView(s){
  const modern=island(s),shore=modern && shores.includes(s.room);
  const progress=s?.counters?.[animalProgress] || 0;
  const present=shore && shores[s.counters?.[animalRoom]-1]===s.room;
  const animal=!present?null:progress>=6?'dolphin':'fin';
  const loc=s?.itemLoc?.coconut;
  let coconut='elsewhere';
  if(!loc)coconut='tree';
  else if(loc===offshoreIslet)coconut='islet';
  else if(loc===lagoon)coconut='floating';
  else if(loc==='destroyed')coconut='gone';
  else if(loc===s.room)coconut='ground';
  else if(['inventory','pocket','worn'].includes(loc))coconut='carried';
  return {modern,shore,animal,coconut,canSignal:animal==='dolphin' && s.room===west && ['islet','floating'].includes(coconut)};
}

// T82 saved the island watch and visited beaches, but never recorded the
// player's location on the tide turns. Use an attainable unobserved stage
// once, only for an old visit with no existing coconut of any kind.
export function restorePacificTide(s){
  if(!island(s) || Number.isInteger(s.counters.pacific_tide_last_turn))return;
  s.setCnt('pacific_tide_last_turn',s.turns);
  const start=s.counters.pacific_watch_arrival_turn;
  if(!Number.isInteger(start) || s.itemAt('coconut') || !shores.some(id=>s.visited.has(id)))return;
  const age=s.turns-start;
  if(age<13)return;
  s.placeItem('coconut',age<17?offshoreIslet:lagoon);
  s.setFlag('pacific_tide_estimated');
}

const display=[
  text('The dolphin stands on its tail.','海豚用尾巴撑着身体，直立在海面上。'),
  text('The dolphin chatters happily.','海豚欢快地叫着。'),
  text('The dolphin gives you a playful splash.','海豚调皮地朝你溅起一片水花。'),
  text('The dolphin looks at you with bright, intelligent eyes.','海豚用明亮而机灵的眼睛看着你。'),
  text('The dolphin is watching you curiously.','海豚好奇地望着你。'),
  text('The dolphin makes an odd whistling sound.','海豚发出一声奇特的哨音。'),
  text('The dolphin dives underwater, but soon reappears.','海豚潜入水下，很快又露了出来。'),
];
function dolphinDisplay(s){
  const i=s.cnt('pacific_dolphin_display');
  s.setCnt('pacific_dolphin_display',(i+1)%display.length);
  s.setCnt(animalRest,1);
  return display[i%display.length];
}

function animalStep(s){
  const room=shores.indexOf(s.room)+1;
  const progress=s.cnt(animalProgress),previous=s.cnt(animalRoom);
  if(s.cnt(animalRest)){s.setCnt(animalRest,0);return;}
  if(progress<6){
    if(progress>=4 && previous!==room){
      s.setCnt(animalRoom,room);s.setCnt(animalProgress,4);
      return text('The fin reappears just offshore.','那片鱼鳍又在离岸不远处出现了。');
    }
    s.inc(animalProgress);
    if(progress<3)return;
    s.setCnt(animalRoom,room);
    if(progress===3)return text('A gray fin is gliding across the lagoon.','一片灰色的鱼鳍正划过潟湖。');
    if(progress===4)return text('The gray fin glides closer.','灰色的鱼鳍游近了。');
    s.setCnt(animalRest,1);
    s.setCnt('pacific_dolphin_seed',Math.floor(Math.random()*65536));
    return text("With a sudden splash, the gray fin shoots upward! You shriek and cover your face with your hands as a mouthful of sharp teeth leaps from the lagoon...\n\nA friendly chatter encourages you to open your eyes. It's a bottle-nosed dolphin, standing on its tail just offshore.",
      '一阵水花突然溅起，灰色的鱼鳍猛地蹿出水面！一口尖牙跃出潟湖，你惊叫着用双手捂住脸……\n\n一串友好的叫声让你睁开了眼睛。原来是一只宽吻海豚，正用尾巴撑着身体，立在近岸的水面上。');
  }
  if(previous!==room){
    s.setCnt(animalRoom,room);s.setCnt(animalRest,1);
    return text('The dolphin glides into view nearby.','海豚游了过来，出现在附近的水面上。');
  }
  // Keep the native half-chance between spontaneous displays and carry the
  // PRNG in the save so inspecting the map or reloading cannot reroll a wait.
  const seed=s.counters.pacific_dolphin_seed ?? Math.floor(Math.random()*65536);
  const next=(25173*seed+13849)%65536;
  s.setCnt('pacific_dolphin_seed',next);
  if(next<32768)return dolphinDisplay(s);
}

function tideStep(s){
  const arrival=s.counters.pacific_watch_arrival_turn;
  if(!Number.isInteger(arrival))return;
  const previousAge=s.turns-1-arrival;
  const westShore=s.room===west,loc=s.itemAt('coconut');
  if(previousAge===8)return text('A wave washes up underfoot. It looks as if the tide is rising.','一阵浪涌到脚下。看来正在涨潮。');
  if(previousAge===10)return westShore?text('The distant islet is shrinking in the rising tide.','远处的小岛在上涨的潮水中逐渐缩小。'):
    text('The shore is shrinking in the rising tide.','海岸正在上涨的潮水中缩小。');
  if(previousAge===12 && !loc){
    s.placeItem('coconut',offshoreIslet);
    if(westShore)return text("A faint plop draws your eyes to the islet. There's now a coconut lying at the water's edge.",'一声轻轻的扑通响引得你望向小岛。水边现在躺着一颗椰子。');
  }
  if(previousAge===14 && westShore && loc===offshoreIslet)return text('The tide creeps towards the coconut under the distant tree.','潮水慢慢逼近远处树下的椰子。');
  if(previousAge===16 && (!loc || loc===offshoreIslet)){
    s.moveItem('coconut',lagoon);
    if(westShore)return text('The coconut floats away from the distant islet on the rising tide.','上涨的潮水托起了椰子，它从远处的小岛边漂开了。');
  }
  if(previousAge===18 && westShore && loc===lagoon)return text('The coconut bobs gently on the surface of the lagoon.','椰子在潟湖水面轻轻浮动。');
  if(previousAge===20 && westShore && loc===lagoon)return text('The coconut is beginning to float away.','椰子开始漂远了。');
  if(previousAge===22){
    const sand=text('The tide is making the sand squishy.','上涨的潮水让脚下的沙子变得湿软。');
    if(!westShore || loc!==lagoon)return sand;
    return text("The tide is making the sand squishy.\n\nThe coconut floats further away. It's almost out of sight.",'上涨的潮水让脚下的沙子变得湿软。\n\n椰子越漂越远，几乎看不见了。');
  }
  if(previousAge===24 && westShore && loc===lagoon){
    s.destroy('coconut');
    return text('The coconut disappears across the lagoon.','椰子漂过潟湖，消失在远方。');
  }
}

// WAIT and the normal end-of-turn hook share this idempotent tick.
export function advancePacificTide(s,e){
  if(!island(s) || s.counters.pacific_tide_last_turn===s.turns)return false;
  s.setCnt('pacific_tide_last_turn',s.turns);
  if(!shores.includes(s.room)){s.setCnt(animalRest,0);return false;}
  const tide=tideStep(s),animal=animalStep(s);
  if(tide)e.print(tide);
  if(animal)e.print(animal);
  return Boolean(tide || animal);
}

export function waitAtPacificShore(s,e){
  if(!pacificTideView(s).shore)return false;
  e.print(text('Time passes.','时间流逝。'));
  for(let step=1;step<=4;step++){
    if(step>1)s.turns++;
    if(advancePacificTide(s,e))break;
  }
  return true;
}

export function parsePacificTide(s,input){
  if(!island(s))return null;
  if(/^(?:point (?:at|to) (?:the )?coconuts?|指向椰子|指给海豚看椰子)$/.test(input))return {type:'simple',verb:'point',noun:input.endsWith('coconuts')?'coconuts':'coconut'};
  if(/^(?:listen to (?:the )?dolphin|听海豚)$/.test(input))return {type:'simple',verb:'listen',noun:'dolphin'};
  return null;
}

function tideTarget(cmd){
  if(cmd?.noun2 || cmd?.prep)return null;
  for(const [id,nouns] of Object.entries(name))if(nouns.includes(cmd?.noun))return id;
  if(['coconut tree','palm tree','palm trees','棕榈树','树'].includes(cmd?.noun))return 'tree';
  return null;
}

export function freePacificTideAction(s,cmd){
  if(!island(s))return null;
  const view=pacificTideView(s),id=tideTarget(cmd);
  if(!id || !['examine','listen','point','take','drop'].includes(cmd.verb))return null;
  if(['fin','dolphin'].includes(id) && !view.animal){
    if(cmd.verb==='listen')return text("You can't hear any dolphin here.",'这里听不到海豚的声音。');
    return text("You can't see any "+id+" here.",'这里看不见'+name[id][1]+'。');
  }
  if(['coconut','nuts'].includes(id) && cmd.verb==='drop' && (id==='nuts' || view.coconut!=='carried')){
    if(s.room===west && (id==='nuts' || ['tree','gone','elsewhere'].includes(view.coconut)))return text("You're not holding any coconuts.",'你没有拿着那些椰子。');
    if(s.room===west || view.coconut==='ground')return text("You're not holding a coconut.",'你没拿着椰子。');
    return text("You're not holding that.",'你没拿着那样东西。');
  }
  if(s.room==='east_beach' && id==='tree' && cmd.verb==='examine')return null;
  if(s.room!==west && ((['coconut','nuts'].includes(id) && (id==='nuts' || !['ground','carried'].includes(view.coconut))) || ['tree','islet'].includes(id)))
    return text("You can't see any "+name[id][0]+" here.",'这里看不见'+name[id][1]+'。');
  return null;
}

function coconutAction(s,cmd,view){
  const {coconut,animal}=view;
  const local=['ground','carried'].includes(coconut);
  const singular=local || coconut==='floating' || coconut==='islet';
  const observed=singular?(coconut==='floating'?' floating in the water':coconut==='islet'?' under the tree':''):null;
  if(cmd.verb==='examine')return singular?text('The coconut'+observed+' looks especially plump and juicy.',
    (coconut==='islet'?'树下的':coconut==='floating'?'漂在水里的':'这颗')+'椰子显得格外饱满多汁。'):
    text('The coconuts in the tree look plump and juicy.','树上的椰子看起来饱满多汁。');
  if(cmd.verb==='point'){
    const object=singular?'coconut':'coconuts';
    if(animal!=='dolphin')return text('You point at the '+object+', but nothing unusual happens.','你指向椰子，什么特别的事也没发生。');
    s.setCnt(animalRest,1);
    if(coconut==='islet')return text("The dolphin sees the coconut on the islet and tries to nudge it with its snout. But the tide hasn't risen high enough yet.",'海豚看见沙洲上的椰子，试着用吻部去推，可是潮水还没涨得那么高。');
    if(coconut==='floating'){
      s.drop('coconut');s.setFlag('pacific_coconut_retrieved');
      return text('The dolphin sees the floating coconut, snatches it out of the lagoon and tosses it into the sand at your feet.','海豚瞧见漂着的椰子，从潟湖里叼起来，抛到你脚边的沙地上。');
    }
    return text('The dolphin looks at the '+object+' and chatters mischievously.','海豚瞧了瞧椰子，淘气地叫了几声。');
  }
  if(cmd.verb==='take'){
    if(coconut==='carried')return text("You're already holding the coconut.",'你已经拿着椰子了。');
    if(coconut==='floating')return text("That's impossible.",'这样办不到。');
    if(!local)return text("You couldn't do that from where you're standing.",'从你站的地方够不到。');
    if(s.carryCount()>=8)return text("You're holding too much already.",'你已经拿不下更多东西了。');
    s.take('coconut');
    if(s.hasFlag('pacific_coconut_retrieved') && !s.hasFlag('coconut_cracked') && !s.hasFlag('pacific_coconut_scored')){
      s.setFlag('pacific_coconut_scored');s.addScore(3);
      return text('Taken.\n\n[Your score just went up by 3 points. The total is now '+s.score+' out of 100.]','拿起来了。\n\n[你得了 3 分，现在是 '+s.score+' / 100 分。]');
    }
    return text('Taken.','拿起来了。');
  }
  if(cmd.verb==='drop' && coconut==='carried'){
    s.drop('coconut');return text('You drop the coconut.','你放下了椰子。');
  }
}

export function handlePacificTideAction(s,e,cmd){
  if(!island(s)){
    if(s.chapter!=='wabe'||cmd.verb!=='examine'||tideTarget(cmd)!=='coconut'
      || !flag(s,'pacific_coconut_retrieved') || flag(s,'coconut_cracked')
      || !(s.has('coconut')||s.inRoom('coconut')))return false;
    e.print(coconutAction(s,cmd,pacificTideView(s)));
    return true;
  }
  const view=pacificTideView(s),id=tideTarget(cmd);
  let line;
  if(id==='coconut' || id==='nuts')line=coconutAction(s,cmd,id==='nuts'?{...view,coconut:'tree'}:view);
  if(id==='tree' && s.room==='east_beach' && cmd.verb==='examine')line=text("You don't see anything unusual about the palm trees.",'这些棕榈树看起来没什么特别的。');
  if(id==='tree' && s.room===west && cmd.verb==='examine')line=text('The tree is heavy with coconuts.','树上结满了沉甸甸的椰子。');
  if(id==='islet' && s.room===west && view.coconut==='islet' && cmd.verb==='examine')line=text("The islet is just a barren crescent of sand, gradually shrinking away in the rising tide.\n\nA lone coconut tree stands near one end of the islet. There's a coconut lying under the tree.",
    '小岛是一弯光秃秃的沙地，正在上涨的潮水中逐渐缩小。\n\n一棵椰子树孤零零地立在岛的一端，树下躺着一颗椰子。');
  if(['fin','dolphin'].includes(id) && ['examine','listen'].includes(cmd.verb) && view.animal){
    if(view.animal==='fin'){
      if(id==='dolphin' && !s.hasFlag('pacific_fin_named')){
        s.setFlag('pacific_fin_named');e.print(text('"Don\'t be so sure," sniggers a voice in your ear.','“别那么肯定。”一个声音在你耳边窃笑。'));
      }
      line=cmd.verb==='examine'?animalStep(s):text('At the moment, the fin is silent.','此刻，鱼鳍那边没有声音。');
    }else if(cmd.verb==='examine')line=dolphinDisplay(s);
    else{
      s.setCnt(animalRest,1);
      line=text('The dolphin whistles endearingly.','海豚发出惹人喜爱的哨音。');
    }
  }
  if(!line)return false;
  e.print(line);return true;
}
