import {pramRoom} from './prologue-actions.js';
import {PAPER_CRAFT_ID} from './discovery.js';

// Consulted only on request. Never call room descriptions here: some of them
// advance the fiction. Knowledge comes from played encounters and visits.
export function gardenClue(s,{observed=new Set()}={}){
  const room=s.room, cart=pramRoom(s), west=s.hasFlag('wind_changed');
  const seekingWheels=west && s.has('umbrella') && observed.has('lancaster_walk:notice');
  // Reaching the lawn changes the open question. Don't keep sending a
  // player back to the notice or the lake after they have read it.
  if(seekingWheels && cart==='black_lion_gate'){
    if(room==='broad_walk')return '还记得伞上的标语吗？大道往北，车轮印一直延伸到铁门边。';
    if(room==='round_pond')return '池岸西北的小路通向一座铁门。去那头看看，路上有没有车辙。';
    if(room==='inverness_terrace')return '顺着铁栅栏往西，找找伞上标语里提到的东西。';
  }
  switch(room){
    case 'palace_gate':
      return '沿大路往北，或从门柱后向东拐。走近路口才看得清路牌。';
    case 'broad_walk':
      if(s.hasFlag('ruby_snatched') && s.visited.has('round_pond'))return '风把叶子吹向了池塘。能不能让它帮你走得更远？';
      if(s.hasFlag('ruby_snatched'))return '走鹃往东跑了。跟着沙地上的脚印，从雕像前面向右拐。';
      if(s.hasFlag('ruby_visible'))return '鸽群散开了。刚才那点红光还在原处吗？';
      if(s.has('bag'))return '看看地上那群小家伙在找什么。手里的东西要对准想接近的目标。';
      if(s.has('coin'))return '听听长椅旁的叫卖声。口袋里那枚七边形的硬币值多少钱？';
      return '看看长椅附近，再想想自己把零钱留在了哪里。';
    case 'flower_walk':
      return s.inRoom('ball')?'顺着花坛的石沿看。有一处花丛的轮廓格外圆。':'从花坛往北能到兰开斯特小路。抬头看看风把树叶吹向哪里。';
    case 'the_wabe':
      if(s.has('gnomon'))return '把指针收好。小径向四周散开，正北通往水边。';
      return s.hasFlag('gnomon_unscrewed')?'指针松了，还留在原处吗？':'日晷的底座和指针是连成一整块的吗？靠近后可以分别观察。';
    case 'round_pond':
      if(s.has('paper_bird')){
        if(observed.has('round_pond:paper-read'))return '纸上的时刻可以和手表对照。沿池岸向东，看看长水湖在哪一边。';
        if(s.hasFlag('bird_unfolded'))return '摊平的纸上似乎有字。拿在手里再看一眼。';
        return '白色翅膀上有折痕。把它拿在手里，沿折痕展开看看。';
      }
      if(!s.inRoom('paper_bird'))return '沿着池岸走走，观察风把水面上的船吹向哪边。';
      if(observed.has(PAPER_CRAFT_ID))return '翅膀已经漂到岸边，伸手试试。';
      return west?'看看水面。船队里有一片白帆，正随西风漂向近岸。':'水面上有那么多船。南岸芦苇前有一只格外低的小船。仔细看看船队。';
    case 'black_lion_gate':
      return cart===room?(s.hasFlag('pram_open')?'车轮沿着小路朝向东边。试试它还能不能滚动。':'车篷合着。走近看看，能不能把它打开？'):'沿铁栅栏向东，留意婴儿车经过的路。';
    case 'inverness_terrace':
      if(cart===room)return '婴儿车在栅栏边停了下来，前面还有一段平路。';
      return s.hasFlag('boy_scared')?'沿栅栏走，两头各有一座门。':'男孩戴着耳机。比起跟他说话，看看泡泡往哪边飘。';
    case 'lancaster_gate':
      // The engine reserves the tree as the umbrella's location before
      // the gust. The woman is still holding it until the event plays.
      if(!s.hasFlag('umbrella_woman_done'))return '树下的妇人正跟一阵风较劲。留意她手里的东西。';
      if(s.itemAt('umbrella')==='lancaster_gate_tree'){
        if(s.has('ball'))return '踢树干没用。树枝够不着，手边有没有能扔到那么高的东西？';
        if(s.visited.has('flower_walk') && s.itemAt('ball')==='flower_walk')return '光踢树干够不着那根树枝。还记得花径石沿旁那个圆滚滚的东西吗？';
        return '树枝太高了。沿小路往南，去花径找找扔得高、又有点分量的东西。';
      }
      if(s.inRoom('umbrella'))return '树枝上少了一样东西。往树下看。';
      if(s.has('umbrella'))return cart===room?'看看伞面上的标语，再看看树荫下的车轮。':'伞面上的标语提到了婴儿车。留意保姆推车走的那条路。';
      return '伞已经不在树上了。想想上一次把它放在了哪里。';
    case 'lancaster_walk':
      if(s.hasFlag('in_pram'))return west?'坐稳了，脚不再沾地。有什么能兜住朝湖面吹的风？':'风正往湖的反方向吹。先看看大道上发生了什么。';
      if(!observed.has('lancaster_walk:notice'))return '长水湖就在草坪那头。草地边缘立着一块小牌子。';
      if(!west)return '风正从湖那边吹来。先往西走，留意大道上那群鸟。';
      if(!s.has('umbrella'))return '想借这股风，得有东西能像帆一样张开。往北看看。';
      if(cart===room){
        const reminder=s.itemAt('gnomon')==='the_wabe'?' 临走前，日晷草地那枚三角形的指针值得再看一眼。':'';
        return '告示禁止的是用脚踩草。手里的伞能借风，怎样才能让脚离地？'+reminder;
      }
      if(cart==='black_lion_gate')return '告示禁止的是用脚踩草。伞面上提到的东西能载人。沿池岸往西北找找。';
      return cart==='inverness_terrace'?'车轮印停在了吹泡泡的男孩附近。':'沿北边的路回头看看。车辙一直通到老树下。';
    case 'long_water':
    case 'wading': {
      const phase=s.cnt('long_water_phase');
      if(phase>=5)return room==='wading'?'水鸟穿过门就不见了。留给你的时间也不多了。':'水鸟已经过去了。从岸边踏进浅水，时间不多了。';
      if(s.hasFlag('white_door_visible'))return room==='wading'?'那扇门就在水面上。看看它是否敞开。':'白门悬在水面上，站在岸边够不到。看看芦苇旁的浅水。';
      if(room==='long_water' && s.inRoom('gnomon'))return '散落在岸边的东西里，有一角金属在反光。';
      if(room==='long_water' && s.inRoom('paper_bird'))return '散落在岸边的东西里，有一小片折过的纸。再看一眼水面。';
      if(s.hasFlag('missile_visible'))return '顺着它下落的方向看。每次行动，天上的东西都可能更近。';
      if(room==='long_water' && s.roomItems().length)return '撞车时有东西散落在岸上。看看脚边，再看看水面。';
      return '连风也停了。留心头顶和水面的变化。';
    }
  }
}

export function gardenPassage(s,exit,observed){
  return s.room==='lancaster_walk' && exit.dir==='e' && exit.locked && !s.hasFlag('in_pram')
    && observed.has('lancaster_walk:notice') ? 'walk on the grass' : null;
}

// Only a visible road ahead can be followed with F. In particular, the
// landing behind the traveller must not become an implicit return trip.
export function facesRoad(player,exit){
  if(!exit || exit.locked || exit.interactionOnly)return false;
  const dx=exit.x-player.x,dy=exit.y-player.y;
  const dot={up:-dy,down:dy,left:-dx,right:dx}[player.face];
  // A diagonal junction can be passed by walking north. It is still
  // selectable when the traveller is facing its sign, even right on it.
  const fork={ne:['up','right'],nw:['up','left'],se:['down','right'],sw:['down','left']}[exit.dir];
  if(fork && Math.hypot(dx,dy)<Math.max(32,exit.radius) && fork.includes(player.face))return true;
  return dot>0 && dot>=Math.hypot(dx,dy)*.45;
}
