import {ROOMS as original} from '../js/data/tundra.js';
import {tundraDoorView,platformPortal,tundraWhiteDoorEvents} from './tundra-door.js';
export {tundraDoorView} from './tundra-door.js';

const climbDown={to:'under_platform',text:'You descend the ladder.\n\n你沿梯子爬了下去。'};
const climbUp={to:'platform',text:'You ascend the ladder.\n\n你沿梯子爬了上去。'};
const ladder=['ladder','iron ladder','rungs','铁梯','梯子'];
function ladderEvents(room, up) {
  return [
    {id:room+'_examine_ladder',match:{verb:['examine'],noun:ladder},text:up
      ? 'The ladder leads up to the platform.\n\n这把梯子向上通往平台。'
      : 'The ladder leads down to the ground.\n\n这把梯子向下通往地面。'},
    {id:room+'_climb_ladder',match:{verb:['climb'],noun:[...ladder,'up ladder']},text:'',async act(s,e){
      if(up)await e._handleDirection('u');
      else e.print("You're already at the top of the ladder.\n\n你已经在梯子顶端了。");
    }},
    {id:room+'_descend_ladder',match:{verb:['climb'],noun:['down ladder']},text:'',async act(s,e){
      if(!up)await e._handleDirection('d');
      else e.print("You're already at the bottom of the ladder.\n\n你已经在梯子底部了。");
    }},
  ];
}
function placeLemmingOnce(s) {
  if(s.hasFlag('tundra_lemming_placed'))return;
  if(!Object.hasOwn(s.itemLoc,'lemming'))s.placeItem('lemming','cliff_edge');
  s.setFlag('tundra_lemming_placed');
}

export const TUNDRA_ROOMS = {...original,
  platform:{...original.platform,
    desc(s) {
      const view=tundraDoorView(s);
      const en='This narrow platform is attached to the north side of a huge steel enclosure, fifty feet high. All around you, a frozen wasteland stretches off to a horizon lined with gray mountains.';
      const cn='这座狭长的平台依在一座五十英尺高的钢制建筑北侧。你放眼四周，冰封的荒原一直延伸到灰色群山勾勒出的地平线。';
      if (view.insideClosed) return en+" A closed white door leads into the enclosure's interior. The topmost rungs of a ladder stand beside it.\n\n"+cn+'一扇关闭的白门通向建筑内部，旁边露出梯子顶端的几级横档。';
      return view.insideOpen
        ? en+" An open white door leads into the enclosure's interior. The topmost rungs of a ladder stand beside it.\n\n"+cn+'敞开的白门通向建筑内部，旁边露出梯子顶端的几级横档。'
        : en+' A ladder leads downward.\n\n'+cn+'一把梯子通向下方。';
    },
    exits(s) {
      if (tundraDoorView(s).legacyGround) return original.platform.exits(s);
      const portal=platformPortal(s);
      return {s:portal,in:portal,d:climbDown};
    },
    events:[...tundraWhiteDoorEvents('platform'),...ladderEvents('platform',false)],
    onEnter:placeLemmingOnce,
  },
  under_platform:{...original.under_platform,
    desc:()=> 'Grim tracts of permafrost greet your eyes every way you turn. A ladder leads up to a platform overhead.\n\n无论往哪边看，眼前都是荒凉的冻土。一把梯子通往头顶的平台。',
    exits:s=>({...original.under_platform.exits(s),u:climbUp}),events:ladderEvents('under_platform',true)},
  tundra_5:{...original.tundra_5,
    desc:()=> 'The mountains range east and west, dark against the frozen ground. The enclosure is visible far to the south.\n\n群山横贯东西，在冻土的映衬下显得格外幽暗。远远向南望去，还能看见那座钢制建筑。'},
  tundra_2:{...original.tundra_2,
    desc:()=> 'The barren ground stretches west towards the distant enclosure and beyond. Gray mountains rise like a fortress to the east.\n\n荒地向西铺展开来，越过那座遥远的建筑，一直伸向更远处。东边的灰色群山像一座要塞。'},
  tundra_7:{...original.tundra_7,
    desc:()=> 'Steep mountains tower to the west and south in a gray wall. The enclosure stands alone on the northwest horizon.\n\n西边和南边的陡峭群山耸成一道灰墙。那座建筑孤零零地立在西北方的地平线上。'},
  tundra_8:{...original.tundra_8,
    desc:()=> 'Only the enclosure on the northern horizon breaks the monotony of this frozen plain.\n\n冰封的平原一成不变，只有北方地平线上的那座建筑打破了这份单调。'},
  tundra_3:{...original.tundra_3,
    desc:()=> 'Arctic winds whip across the permafrost in bone-chilling gusts. The distant enclosure is outlined against the eastern mountains.\n\n北极的寒风一阵阵扫过冻土，冷得刺骨。远处那座建筑的轮廓映在东边的群山前。'},
  tundra_6:{...original.tundra_6,
    desc:()=> 'The frozen earth slopes north to meet a gray wall of mountains. You see the enclosure on the southeast horizon.\n\n冻土向北倾斜，与一道灰色山壁相接。东南方的地平线上可以看见那座建筑。'},
  tundra_4:{...original.tundra_4,
    desc:()=> 'A prehistoric river bed cuts a narrow pass through the mountains rising north and east. The enclosure is a gray sentinel on the southwest horizon.\n\n一条史前河床在北面和东面耸立的群山中劈开了一道狭窄的山口。西南方的地平线上，那座灰色建筑像个哨兵一样矗立着。',
    exits(s){const exits=original.tundra_4.exits(s);return tundraDoorView(s).legacyGround ? exits : {...exits,ne:'cliff_edge'};}},
  cliff_edge:{...original.cliff_edge,
    desc:()=> 'The river bed ends here, on a cliff overlooking an Arctic sea. The ground underfoot is split by a narrow fissure, almost hidden by the scrambling lemmings.\n\n这条河床止于俯瞰北冰洋的悬崖边。脚下的岩石裂开一道窄缝，几乎被争相奔跑的旅鼠遮住。',
    events:[{id:'cliff_edge_observe_sea',match:{verb:['examine'],noun:['sea','cliff','海面','海']},
      text:'The waves dashing on the rocks below are choked with dead lemmings.\n\n崖下的海浪拍打着礁石，浪头里挤满了死去的旅鼠。'}],
    exits:s=>tundraDoorView(s).legacyGround ? original.cliff_edge.exits(s) : {sw:'tundra_4'}},
  tundra_1:{...original.tundra_1,onEnter:placeLemmingOnce,events:original.tundra_1.events.filter(event=>event.id!=='put_lemming_in_cage_t1'),
    desc:s=>tundraDoorView(s).legacyGround ? original.tundra_1.desc(s) : 'The tall enclosure is still visible on the northeastern horizon. Thick cables run southwest across the permafrost, towards a distant group of buildings.\n\n东北方的地平线上仍能看见那座高大的建筑。几条粗电缆横过冻土，向西南方远处的一片建筑群延伸。',
    exits(s){const {out,...ordinary}=original.tundra_1.exits(s);return tundraDoorView(s).legacyGround ? {...ordinary,out} : ordinary;}},
};
export const ROOMS = TUNDRA_ROOMS;
