import {ROOMS as original} from '../js/data/pacific.js';
import {WABE_MESA,mesaDoorView,mesaDoorEvents,mesaThreshold} from './chasm-bridge.js';
import {withPacificShoreRoom} from './pacific-shore-story.js';
import {withPacificCoastRooms} from './pacific-coast.js';
export {TIMERS} from '../js/data/pacific.js';

const upper=original.scaffold;
const down={to:'bottom_scaffold',text:'You descend the stairway.\n\n你沿楼梯走了下去。'};
export const ROOMS=withPacificCoastRooms({...original,bottom_scaffold:withPacificShoreRoom(original.bottom_scaffold),scaffold:{...upper,
  desc(s){
    const v=mesaDoorView(s);
    if(!v.modern)return upper.desc(s);
    const [en,cn]=v.insideOpen
      ?['The only familiar equipment is the open white door set into one of the storage tanks. ','唯一眼熟的是嵌在一个储罐上的那扇敞开白门。']
      :v.insideClosed?['The only familiar equipment is the closed white door set into one of the storage tanks. ','一扇紧闭的白门嵌在一个储罐上。']:['',''];
    return "Whoever threw this place together wasn't too worried about permanence. Tin walls rise on flimsy studs to a ceiling that sags under its own weight. It reminds you of a prefab tool shed, several stories high.\n\n"
      +en+'A stairway leads downward.\n\n搭起这地方的人似乎没指望它能长久。薄铁皮墙靠单薄的立柱撑着，头顶的天花板在自身重量下向下弯垂。这里让你想起一座有好几层高的预制工具棚。\n\n'+cn+'一道楼梯通向下方。';
  },
  exits(s){
    if(!mesaDoorView(s).modern)return upper.exits(s);
    const exits={s:down,d:down};
    if(mesaDoorView(s).insideOpen)exits.in=mesaThreshold(WABE_MESA);
    return exits;
  },
  events:[...mesaDoorEvents('scaffold'),...upper.events],
}});
