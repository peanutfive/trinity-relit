import {towerSideRidgeEntrance} from './southern-foothills-story.js';
import { ROOMS as DESERT } from '../js/data/desert.js';
import { TOWER_WEST_ROOMS } from './tower-west-story.js';
import {SOUTH_OF_TOWER,westFromCrater,hasLegacyCraterEast} from './south-tower-story.js';
import {craterDesertEntrance} from './highway-desert-story.js';
import {platformDescription,towerWatch} from './tower-watch.js';
import {bulbOn} from './shack-bulb.js';
import {garments} from './cemetery-story.js';
import {shallowCraterDescription} from './shallow-crater.js';
import {mountainOpticsEvents} from './mountain-optics.js';

import {shackDoorOpen,approachShackDoor} from './shack-door.js';
export {shackDoorOpen,approachShackDoor};

// Keep the same cloth when it comes through the door in a pocket or worn.
// In the shack, wearing it straight from the pocket is a single action.
const shackCloth=garments.filter(event=>['wear_bandage','remove_bandage','inspect_bandage'].includes(event.id))
  .map(event=>event.id!=='wear_bandage'?event:{...event,act(s,e){
    if(s.inPocket('bandage')){
      e.print('[taking the bandage out of your pocket first]\n\n[你先从口袋里取出了绷带。]');
      s.take('bandage');
    }
    event.act(s,e);
  }});

const whiteDoor = ['door','white door','门','白门'];
const refuses = "The white door won't budge.\n\n白门纹丝不动。";

export const DESERT_ROOMS = {
  ...DESERT,
  ...TOWER_WEST_ROOMS,
  // The older painted junction keeps its save ID. It is not original room 109
  // and its southeast edge never led to a playable scene before the tower work.
  paved_road_1:{...DESERT.paved_road_1,exits(s){
    const exits={...DESERT.paved_road_1.exits(s)};
    delete exits.se;
    return exits;
  }},
  paved_road_6:{...DESERT.paved_road_6,exits:()=>({s:'paved_road_5'})},
  crossroads:{...DESERT.crossroads,exits(s){
    const exits={...DESERT.crossroads.exits(s)};
    delete exits.e;
    delete exits.n;
    return exits;
  }},
  shack:{
    name:'Shack',cn:'金属棚屋',
    desc(state) {
      const door=shackDoorOpen(state);
      const on=bulbOn(state);
      const lamp=on?'A dim light bulb hangs from the ceiling, filling the shadows with a sullen glow':'A dark light bulb hangs from the ceiling';
      const lit=towerWatch(state)?.beat>4;
      const west=lit?'; harsh light streams in through an exit in the west wall.':'. You can see an exit in the west wall.';
      const light=on?'天花板上垂着一只昏暗的灯泡，阴影里泛着一层黯淡的光。':'天花板上垂着一只熄灭的灯泡。';
      return "You're in a metal shack, barely twelve feet square. The oak floor is littered with discarded bits of rope, pulleys and other hardware. "+lamp+
        west+"\n\n你身处一间边长仅十二英尺的金属棚屋。橡木地板上散落着碎绳、滑轮和零星的五金件。"+light+
        (lit?'刺眼的强光从西墙的出口照了进来。':'西墙上有个出口。')+'\n\n'+
        'A five-foot sphere rests on a bracket in the middle of the floor. Its surface is studded with bolts and crossed with electrical cables, all converging in a boxlike enclosure nearby.\n\n地板中央的支架上架着一个直径五英尺的球体。球面布满螺栓，纵横交错的电缆汇入旁边的接线箱。\n\n'+
        (door?'An open white door is set into the east wall.\n\n东墙上嵌着一扇敞开的白门。':'A closed white door is set into the east wall.\n\n东墙上嵌着一扇关闭的白门。');
    },
    exits:()=>({w:'tower_platform'}),
    events:[
      ...shackCloth,
      {id:'shack_inspect_door',match:{verb:['examine'],noun:whiteDoor},text:s=>shackDoorOpen(s)?'The open white door is of stately residential design.\n\n这扇敞开的白门庄重气派，像是大宅的正门。':'The closed white door is of stately residential design.\n\n这扇关着的白门庄重气派，像是大宅的正门。'},
      {id:'shack_enter_door',match:{verb:['enter'],noun:whiteDoor},act:approachShackDoor,text:''},
      {id:'shack_open_door',match:{verb:['open'],noun:whiteDoor},act(s,eng){if(shackDoorOpen(s))approachShackDoor(s,eng);else eng.print(refuses);},text:''},
    ],
  },
  tower_platform:{
    name:'Tower Platform',cn:'塔顶平台',
    desc:platformDescription,
    exits:()=>({e:'shack',d:'tower_landing'}),events:[],
  },
  tower_landing:{
    name:'Tower Landing',cn:'塔梯中段',
    desc:()=>'A spiderweb of steel rises from the desert floor below, tapering up to the platform fifty feet overhead. Thick ropes and cables dangle around the ladder that continues downward.\n\n钢架像蛛网一般从沙地升起，越往上越窄，一直延伸到头顶五十英尺高的平台。粗绳和缆线悬在梯子旁，梯子继续向下。',
    exits:()=>({u:'tower_platform',d:'base_of_tower'}),events:mountainOpticsEvents('tower_landing'),
  },
  base_of_tower:{
    name:'Base of Tower',cn:'塔底',
    desc:()=>'A steel tower rises overhead, black against the cloudy sky. Your eyes follow the tapered frame up the ladder, past dangling ropes and cables, to the platform at its summit.\n\n钢塔高耸，在阴云下勾出黑色的轮廓。你的目光沿着逐渐变窄的塔架和梯子，越过垂下的绳缆，一直望到塔顶的平台。',
    exits:()=>({u:'tower_landing',n:{to:'north_of_tower',walkTurns:20},ne:{to:'ne_of_tower',walkTurns:20},
      e:{to:'east_of_tower',walkTurns:20},se:'shallow_crater',s:{to:SOUTH_OF_TOWER,walkTurns:20},w:'west_of_tower',nw:'nw_of_tower',sw:'sw_of_tower'}),
    events:mountainOpticsEvents('base_of_tower'),
  },
  shallow_crater:{...DESERT.shallow_crater,desc:shallowCraterDescription,exits:s=>({...DESERT.shallow_crater.exits(s),w:westFromCrater(s),
    e:hasLegacyCraterEast(s)?'desert_6':towerSideRidgeEntrance,
    nw:'base_of_tower',n:{to:'east_of_tower',walkTurns:20},ne:towerSideRidgeEntrance,s:craterDesertEntrance,sw:craterDesertEntrance})},
};

export const ROOMS = DESERT_ROOMS;
