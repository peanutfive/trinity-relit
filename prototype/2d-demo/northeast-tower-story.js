import {towerWalkText} from './eastern-foothills-story.js';

const room='ne_of_tower';
const walk=to=>({to,walkTurns:20,text:towerWalkText});

export function northeastTowerRooms({enterEasternDesert,enterFoothills,horizonEvents}){
  return {[room]:{
    name:'Northeast of Tower',cn:'塔东北',
    desc:()=>'The tower on the southwest horizon stands alone against the surrounding desert.\n\n西南方的地平线上，高塔孤零零地立在荒漠中。',
    exits:()=>({sw:walk('base_of_tower'),w:walk('north_of_tower'),n:enterFoothills(room),
      ne:enterFoothills(room),nw:enterEasternDesert(room)}),
    events:[
      ...horizonEvents(room),
      {id:'tower_northeast_look_tower',match:{verb:['southern_look_direction'],noun:['sw']},
        text:'You see the tower that way.\n\n朝那个方向能望见高塔。'},
      {id:'tower_northeast_look_desert',match:{verb:['southern_look_direction']},
        text:'You see the desert that way.\n\n往那边看去，是一片荒漠。'},
      {id:'tower_northeast_observe_ground',match:{verb:['examine'],noun:['road','trail','desert','公路','土路','沙漠','荒地']},
        act(s,e){e.describeRoom();},text:''},
    ],
  }};
}
