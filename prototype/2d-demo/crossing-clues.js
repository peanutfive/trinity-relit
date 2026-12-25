import {tundraDoorView} from './tundra-door.js';
import {orbitView} from './orbit-story.js';
import {orbitReturnView} from './orbit-return.js';
import {JAPAN_AIR,JAPAN_SANDPILE} from './japan-air-story.js';
import {JAPAN_BIRD_AIR} from './japan-bird-return.js';

export function canUnfoldInJapan(s){
  return s.chapter==='japan' && ['playground','shelter'].includes(s.room) &&
    s.hasFlag('japan_air_landed') && s.has('paper_bird') &&
    !s.hasFlag('bird_unfolded') && !s.hasFlag('scored_paper_to_girl');
}

// These notes are read on demand. They do not inspect the engine by
// submitting commands: one extra turn can be fatal in either sky.
export function crossingClue(s){
  if(s.chapter==='tundra' && s.hasFlag('tundra_platform_entry')){
    if(s.room==='platform'){
      const door=tundraDoorView(s);
      if(door.insideClosed)return '白门关上了。还记得穿门前，影尖是不是仍在移动？';
      if(door.gone)return '钢壁上已经看不见白门。铁梯还在，能下到冻土上。';
      return '栏杆在脚边断开了一截。缺口下方露出一排铁横档，一直通向地面。';
    }
    if(s.room==='under_platform')return '铁梯沿着钢墙向上伸去。东北方的冻土逐渐收窄，通向群山间的豁口。';
    if(s.room==='tundra_4')return '沿着河床往群山间看，前方的小路正向右折。回头看，钢铁建筑还在西南方。';
    if(s.room==='cliff_edge' && !s.hasFlag('tundra_lemming_identified'))
      return '看脚下。沿着旅鼠奔跑的方向，有一处岩缝时隐时现。';
  }
  if(s.chapter==='orbit'){
    const drift=orbitView(s),flight=orbitReturnView(s);
    if(!drift.modern)return;
    if(!drift.frozen)return flight.spentFilm?
      '冰晶散尽了。泡膜破裂时那一下推力，能把你送到哪里？':
      '四周没有空气。要是能把岬角的空气裹在身边，一起带过白门……';
    if(flight.canReturn)return s.carrying('spade')?
      '白门正迎面而来。铲尖贴上绷紧的泡膜时，里面的空气会往哪儿冲？':
      '白门近了，泡膜却紧贴着卫星。还缺一件能刺破它的工具。';
    if(flight.doorAhead)return '白门还只是远处的一个小点。先看清卫星正往哪儿漂。';
    if(flight.attached)return '隔着一层薄冰，金属块把你吸在卫星上。看看它载着你往哪儿去。';
    if(drift.satelliteVisible)return s.carrying('lump')?
      '那层外壳像是金属的。留意怀里那一块，它会有反应吗？':
      '卫星正从身边掠过。陨石坑里那块金属能吸住它的外壳吗？';
    return '没有落脚点，迈步只会踏空。隔着冻住的泡膜，看看远处有什么在靠近。';
  }
  if(s.chapter!=='japan')return;
  if(s.room===JAPAN_AIR)return s.has('umbrella')?
    '风正从脚下往上冲。花园里，什么东西一张开就能把人拽走？':
    '风正从脚下往上冲。花园里被风卷上树的东西，没跟你一起过门。';
  if(s.room===JAPAN_BIRD_AIR)return '越过纸鸟的长颈往前看，那道白光是不是越来越近了？';
  if(!s.hasFlag('japan_air_landed'))return;
  const outside=s.room==='playground';
  if(s.itemAt('paper_bird')==='japan_giant_bird')return '纸翼已经扬起沙尘。它背上那道折缝，宽得足够坐上一个人。';
  if(s.hasFlag('scored_paper_to_girl'))return s.inPocket('paper_bird')?'口袋里有什么在发亮？':'掌心里有东西在动。外面的空地上才伸得开翅膀。';
  if(!s.hasFlag('umbrella_given_to_girl')){
    if(s.hasFlag('girl_found_playground'))return s.itemAt('paper_bird')==='japan_girl'?
      '她举起了折好的纸，目光却还在追着那把伞。':'她的目光来回移动。顺着她的视线，看她在看什么。';
    if(!outside)return '外面还有孩子在追蜻蜓。刚才落下的东西都找回来了吗？';
    if(s.itemAt('umbrella')===JAPAN_SANDPILE || s.itemAt('paper_bird')===JAPAN_SANDPILE)
      return '落地时手里一松。仔细看沙堆里露出来的东西。';
    return '秋千旁的孩子们还在追蜻蜓。停下来看看。';
  }
  if(s.itemAt('paper_bird')===JAPAN_SANDPILE)return '圆池塘带来的那件东西还在沙堆里。';
  if(outside)return '往东看，女孩抱着伞去了那个暗下来的洞口。';
  if(canUnfoldInJapan(s))return '窗上挂着折纸。你带来的那只也有折痕，展开看看。';
  if(s.has('paper_bird'))return '还记得窗上那些纸花和纸鸟吗？她看得懂纸上那些折痕吗？';
}

export function crossingFeedback(s,item,target){
  if(item==='paper_bird' && target.kind==='japan_girl' && canUnfoldInJapan(s))
    return '纸还折得紧紧的。可以从背包里展开。';
}
