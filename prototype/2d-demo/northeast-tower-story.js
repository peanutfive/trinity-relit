import {towerSideRidgeEntrance} from './southern-foothills-story.js';
import {towerWalkText} from './eastern-foothills-story.js';

const northeast='ne_of_tower',east='east_of_tower';
const walk=to=>({to,walkTurns:20,text:towerWalkText});

function outlook(room,prefix,towerDirection,horizonEvents){
  return [
    ...horizonEvents(room),
    {id:prefix+'_look_tower',match:{verb:['southern_look_direction'],noun:[towerDirection]},
      text:'You see the tower that way.\n\n朝那个方向能望见高塔。'},
    {id:prefix+'_look_desert',match:{verb:['southern_look_direction']},
      text:'You see the desert that way.\n\n往那边看去，是一片荒漠。'},
    {id:prefix+'_observe_ground',match:{verb:['examine'],noun:['road','trail','desert','公路','土路','沙漠','荒地']},
      act(s,e){e.describeRoom();},text:''},
  ];
}

export function easternTowerRooms({enterEasternDesert,enterFoothills,horizonEvents}){
  return {[northeast]:{
    name:'Northeast of Tower',cn:'塔东北',
    desc:()=>'The tower on the southwest horizon stands alone against the surrounding desert.\n\n西南方的地平线上，高塔孤零零地立在荒漠中。',
    exits:()=>({s:walk(east),sw:walk('base_of_tower'),w:walk('north_of_tower'),n:enterFoothills(northeast),
      ne:enterFoothills(northeast),nw:enterEasternDesert(northeast),e:towerSideRidgeEntrance,se:towerSideRidgeEntrance}),
    events:outlook(northeast,'tower_northeast','sw',horizonEvents),
  },[east]:{
    name:'East of Tower',cn:'塔东',
    desc:()=>'This bleak stretch of desert lies between the tower to the west, and a range of mountains to the east.\n\n这片荒凉的沙漠向两侧伸展，西边是高塔，东边是绵延的群山。',
    exits:()=>({n:walk(northeast),nw:walk('north_of_tower'),w:walk('base_of_tower'),s:walk('shallow_crater'),sw:walk('south_of_tower'),
      ne:towerSideRidgeEntrance,e:towerSideRidgeEntrance,se:towerSideRidgeEntrance}),
    events:[...outlook(east,'tower_east','w',horizonEvents),
      {id:'tower_east_horizon',match:{verb:['examine'],noun:['horizon','地平线']},
        text:"Little can be seen from where you're standing.\n\n从你站的地方望去，看不清多少东西。"}],
  }};
}
