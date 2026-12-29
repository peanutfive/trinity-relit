import {shepherdPresent} from './desert-clock.js';

const emptyWall=new WeakMap();
export function blockhouseLayout(scene,state){
  if(!scene?.birdPerch||shepherdPresent(state))return scene;
  if(!emptyWall.has(scene)){
    const {dog,muzzle,voice,breathing,...lookouts}=scene.lookouts;
    const [wall]=scene.blockedPolygons;
    // Keep the building's footprint but remove the bulge at the dog's paws.
    emptyWall.set(scene,{...scene,birdPerch:null,lookouts,blockedPolygons:[[...wall.slice(0,3),wall.at(-1)]]});
  }
  return emptyWall.get(scene);
}

export const BLOCKHOUSE_LAYOUT={
  desert_blockhouse:{
    chapter:'desert',objectId:174,image:'./assets/desert-blockhouse-v1.webp',
    preloadArt:['./assets/shepherd-lying-v1.png','./assets/shepherd-alert-v1.png',
      './assets/shepherd-hand-v1.png','./assets/shepherd-yawn-v1.png'],
    spawn:[251,199],looseAnchor:[239,218],gravel:[304,216],
    walkablePolygons:[[[0,116],[480,116],[480,288],[0,288]]],
    blockedPolygons:[
      [[43,118],[208,118],[209,153],[161,158],[160,165],[131,166],[124,161],[102,161],[43,154]],
    ],
    birdPerch:{stand:[169,183],feet:[153,154]},
    // The bird used to land over the last pole. Keep the line selectable
    // on both new arrivals and saves from before the poles were drawn.
    companionExclusion:{left:318,right:378,top:117,bottom:166,rest:[338,179]},
    companionApproach:{entrance:'ne',offsets:[[-26,42]]},
    exitPointerPolygons:{
      n:[[232,102],[282,102],[282,130],[232,130]],
      nw:[[0,108],[40,109],[39,144],[0,155]],
      s:[[216,256],[264,256],[271,288],[210,288]],
      sw:[[0,249],[48,242],[69,270],[48,288],[0,288]],
      w:[[0,169],[29,172],[29,209],[0,219]],
      e:[[450,170],[480,166],[480,222],[450,217]],
      se:[[380,253],[409,245],[437,288],[393,288]],
      ne:[[357,127],[420,104],[437,115],[379,144]],
    },
    exitAnchors:{n:[260,123],ne:[399,123],e:[460,194],se:[395,264],
      s:[240,268],sw:[29,263],w:[18,192],nw:[18,127]},
    // At the wall corner the western road used to win by a
    // single pixel. Leave the southern arrival outside both trigger radii.
    exitSpans:{nw:[[18,127],[18,133]]},
    exitApproaches:{n:[0,-1],ne:[1,-.46],e:[1,0],se:[.9,1],sw:[-1,.4],nw:[-.36,-1],w:[-1,0],s:[0,1]},
    exitLabelAnchors:{n:[260,38],ne:[403,38],nw:[74,38],sw:[92,38],e:[389,40],se:[368,40],s:[265,32],w:[96,30]},
    exitLabels:{sw:'西南 · 公路',nw:'西北 · 绕过碉堡'},
    sourceArrivals:{
      crossroads_southern_desert:{x:240,y:231,face:'up',entrance:'s',byDirection:{
        e:{x:56,y:192,face:'right',entrance:'w'},
        ne:{x:76,y:209,face:'right',entrance:'w'},
      }},
      tower_desert_crossroads:{x:364,y:137,face:'left',entrance:'ne'},
      tower_southern_desert:{x:260,y:158,face:'down',entrance:'n',byDirection:{
        se:{x:19,y:158,face:'down',entrance:'nw'},
      }},
      junction_western_desert:{x:414,y:194,face:'left',entrance:'e',byDirection:{
        nw:{x:363,y:235,face:'up',entrance:'se'},
      }},
    },
    lookouts:{
      dog:{label:'牧羊犬',approach:[177,201],faceAt:[150,159],
        points:[[132,152],[136,148],[148,150],[152,157],[150,166],[132,165]]},
      muzzle:{label:'轻抚牧羊犬',verb:'轻抚',command:'touch dog',approach:[175,165],faceAt:[158,161],
        points:[[151,157],[159,157],[163,162],[162,165],[151,165]]},
      voice:{label:'轻唤牧羊犬',command:'talk to dog',verb:'轻唤',approach:[191,184],radius:11,faceAt:[156,155],
        points:[[152,154],[164,152],[168,157],[163,161],[159,157],[152,157]]},
      breathing:{label:'听呼吸声',command:'listen to dog',verb:'倾听',approach:[113,178],radius:7,faceAt:[131,157],
        points:[[122,153],[132,151],[132,165],[122,165]]},
      blockhouse:{label:'碉堡',approach:[92,179],faceAt:[102,126],
        points:[[44,101],[98,94],[208,102],[208,149],[167,153],[129,146],[122,159],[43,151]]},
      searchlight:{label:'探照灯',approach:[204,175],faceAt:[161,75],
        points:[[141,92],[140,74],[156,63],[167,67],[168,82],[153,94]]},
      road:{label:'公路',approach:[268,174],closeReach:11,points:[[213,182],[290,151],[342,143],[244,192],[217,197]]},
      lines:{approach:[313,167],faceAt:[338,132],points:[[330,121],[345,121],[345,140],[333,142],[330,138]]},
      tower:{approach:[405,165],faceAt:[405,109],points:[[400,101],[410,101],[410,116],[400,116]]},
      mountains:{approach:[279,136],faceAt:[284,106],points:[[219,105],[271,101],[302,105],[320,101],[353,107],[378,104],[378,115],[219,115]]},
    },
  },
};
