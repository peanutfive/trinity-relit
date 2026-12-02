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
  tundra_4:{...original.tundra_4,
    desc:()=> 'A prehistoric river bed cuts a narrow pass through the mountains rising north and east.\n\n一条史前河床在北面和东面耸立的群山中劈开了一道狭窄的山口。',
    exits(s){const exits=original.tundra_4.exits(s);return tundraDoorView(s).legacyGround ? exits : {...exits,ne:'cliff_edge'};}},
  cliff_edge:{...original.cliff_edge,
    desc:()=> 'The river bed ends here, on a cliff overlooking an Arctic sea. The ground underfoot is split by a narrow fissure, almost hidden by the scrambling lemmings.\n\n这条河床止于俯瞰北冰洋的悬崖边。脚下的岩石裂开一道窄缝，几乎被争相奔跑的旅鼠遮住。',
    events:[],
    exits:s=>tundraDoorView(s).legacyGround ? original.cliff_edge.exits(s) : {sw:'tundra_4'}},
  tundra_1:{...original.tundra_1,onEnter:placeLemmingOnce,events:original.tundra_1.events.filter(event=>event.id!=='put_lemming_in_cage_t1'),
    desc:s=>tundraDoorView(s).legacyGround ? original.tundra_1.desc(s) : 'The tall enclosure is still visible on the northeastern horizon.\n\n东北方的地平线上仍能看见那座高大的建筑。',
    exits(s){const {out,...ordinary}=original.tundra_1.exits(s);return tundraDoorView(s).legacyGround ? {...ordinary,out} : ordinary;}},
};
export const ROOMS = TUNDRA_ROOMS;
