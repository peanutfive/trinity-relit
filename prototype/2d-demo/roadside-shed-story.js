import {enterSouthernDirtRoad} from './southern-dirt-road-story.js';
export const ROADSIDE_SHED='tower_roadside_shed';

const listenTargets=new Map([
  ['listen','outside'],['倾听','outside'],['聆听','outside'],['听听四周','outside'],
  ['listen to shed','shed'],['listen to the shed','shed'],['listen to storage shed','shed'],['听棚屋','shed'],['听储物棚','shed'],
  ['listen to road','road'],['listen to the road','road'],['听公路','road'],
  ['listen to voices','voices'],['listen to the voices','voices'],['听人声','voices'],
]);
export function parseShedSound(s,text){
  if(s.room!==ROADSIDE_SHED||!listenTargets.has(text))return null;
  return {type:'simple',verb:'roadside_listen',noun:listenTargets.get(text)};
}

export function roadsideShedRoom(northExit,roadEvents){
  return {
    name:'Behind the Shed',cn:'储物棚后方',
    desc:()=>"You're hiding behind a small storage shed. Peeking around the corner, you see a large earth-covered shelter immediately to the northeast. Muted voices and crackling radios can be heard inside the shelter.\n\n你藏身在一间小储物棚后。从棚角望出去，东北方近处有一座覆着泥土的大掩体。里面隐约传来低低的人声和无线电的噼啪声。",
    exits:()=>({n:northExit,se:enterSouthernDirtRoad(ROADSIDE_SHED)}),
    events:[...roadEvents,
      {id:'roadside_shed_structure',match:{verb:['examine'],noun:['shed','storage shed','棚屋','储物棚','铁皮棚']},
        text:"It's a nondescript metal structure, just large enough to hide behind.\n\n这是一间不起眼的金属棚屋，大小刚好能挡住一个人。"},
      {id:'roadside_shed_sounds',match:{verb:['roadside_listen'],noun:['outside']},
        text:'You hear the mutter of idling engines.\n\n你听见引擎空转的低沉声响。'},
      {id:'roadside_shed_silent',match:{verb:['roadside_listen'],noun:['shed']},
        text:'At the moment, the shed is silent.\n\n此刻，棚屋里没有动静。'},
      {id:'roadside_shed_road_silent',match:{verb:['roadside_listen'],noun:['road']},
        text:'At the moment, the south road is silent.\n\n此刻，南面的公路上没有动静。'}],
  };
}
