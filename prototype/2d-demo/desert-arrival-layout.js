import {RANCH_FOOTHILLS_LAYOUT} from './ranch-foothills-layout.js';
import {along, DESERT_TRAILS_LAYOUT} from './desert-trails-layout.js';
import {DESERT_ROAD_LAYOUT} from './desert-road-layout.js';
import {SHACK_ROUTE_LAYOUT} from './shack-route-layout.js';
import {TOWER_WEST_LAYOUT} from './tower-west-layout.js';
import {NORTHEAST_TOWER_LAYOUT} from './northeast-tower-layout.js';
import {EAST_TOWER_LAYOUT} from './east-tower-layout.js';
import {SOUTH_TOWER_LAYOUT} from './south-tower-layout.js';
import {SOUTH_HIGHWAY_LAYOUT} from './south-highway-layout.js';
import {JUNCTION_WEST_LAYOUT} from './junction-west-layout.js';
import {BLOCKHOUSE_LAYOUT} from './blockhouse-layout.js';
import {CROSSROADS_SOUTH_LAYOUT} from './crossroads-south-layout.js';
import {ROADSIDE_SHED_LAYOUT} from './roadside-shed-layout.js';
import {HIGHWAY_WESTERN_DESERT_LAYOUT} from './highway-western-desert-layout.js';
import {HIGHWAY_EASTERN_DESERT_LAYOUT} from './highway-eastern-desert-layout.js';
import {SOUTHERN_DIRT_ROAD_LAYOUT} from './southern-dirt-road-layout.js';
import {SOUTHERN_FOOTHILLS_LAYOUT} from './southern-foothills-layout.js';

// The saddles lie above the basin. The ranch trail follows a separate cut
// through its southeastern rim and reaches the bottom of the picture.
export const DESERT_ARRIVAL_LAYOUT = {
  ...NORTHEAST_TOWER_LAYOUT,
  ...EAST_TOWER_LAYOUT,
  ...SOUTH_TOWER_LAYOUT,
  ...SOUTH_HIGHWAY_LAYOUT,
  ...JUNCTION_WEST_LAYOUT,
  ...BLOCKHOUSE_LAYOUT,
  ...CROSSROADS_SOUTH_LAYOUT,
  ...ROADSIDE_SHED_LAYOUT,
  ...HIGHWAY_WESTERN_DESERT_LAYOUT,
  ...HIGHWAY_EASTERN_DESERT_LAYOUT,
  ...SOUTHERN_DIRT_ROAD_LAYOUT,
  ...SOUTHERN_FOOTHILLS_LAYOUT,
  ...RANCH_FOOTHILLS_LAYOUT,
  ...DESERT_TRAILS_LAYOUT,
  ...DESERT_ROAD_LAYOUT,
  ...SHACK_ROUTE_LAYOUT,
  ...TOWER_WEST_LAYOUT,
  tower_eastern_foothills: {
    chapter:'desert',objectId:180,image:'./assets/desert-eastern-foothills-v1.webp',
    spawn:[227,212],looseAnchor:[223,217],
    walkablePolygons:[[[0,154],[71,154],[132,152],[205,148],[278,145],[324,143],
      [365,149],[412,147],[450,153],[480,151],[480,288],[0,288]]],
    blockedPolygons:[
      [[0,221],[17,216],[49,219],[62,229],[45,236],[15,235],[0,232]],
      [[4,266],[37,251],[68,256],[91,270],[100,288],[0,288]],
      [[388,248],[401,232],[428,227],[468,235],[480,247],[480,288],[438,288],[412,274]],
    ],
    exitAnchors:{w:[16,185],nw:[78,162],n:[207,156],ne:[354,157],e:[462,180],se:[457,214],s:[235,274],sw:[129,268]},
    unfinishedDirections:['s'],
    exitLabels:{n:'北 · 荒漠',nw:'西北 · 荒漠',ne:'东北 · 陡坡',e:'东 · 陡坡',se:'东南 · 陡坡'},
    // Keep the short strip between the east and southeast slopes tappable.
    exitLabelAnchors:{e:[403,238]},
    exitApproaches:{nw:[-.8,-1],ne:[.9,-1],se:[1,.55]},
    sourceArrivals:{
      ranch_foothills:{x:235,y:237,face:'up',entrance:'s',byDirection:{
        // The wandering route arrives across the southeast apron. Only the south exit leads back.
        nw:{x:335,y:247,face:'left',entrance:'s'},
      }},
      tower_eastern_desert:{x:46,y:189,face:'right',entrance:'w'},
      north_of_tower:{x:156,y:238,face:'up',entrance:'sw'},
      ne_of_tower:{x:235,y:237,face:'up',entrance:'s',byDirection:{
        ne:{x:156,y:238,face:'up',entrance:'sw'},
      }},
    },
    lookouts:{
      tower:{approach:[86,184],points:[[40,129],[50,129],[51,145],[40,145]]},
      mountains:{approach:[278,169],points:[[234,125],[291,101],[364,76],[408,47],[447,35],[479,38],[479,64],[414,77],[350,101],[285,123],[245,131]]},
      foothills:{approach:[339,189],points:[[309,137],[336,117],[369,108],[394,110],[432,92],[479,83],[479,133],[446,143],[410,146],[382,152],[342,146]]},
    },
  },
  shallow_crater: {
    chapter: 'desert', objectId: 456, image: './assets/desert-shallow-crater-v5.webp',
    spawn: [232,169], looseAnchor: [238,177],
    lookouts:{
      crater:{label:'浅坑',approach:[168,154],faceAt:[165,117],
        points:[[115,117],[143,103],[187,97],[211,102],[218,116],[185,130],[139,139],[116,134]]},
      tower:{approach:[112,163],faceAt:[112,39],points:[[105,12],[119,12],[121,49],[103,49]]}
    },
    sourceArrivals: {
      islet: {x:222,y:174,face:'right',entrance:'door'},
      sand_bar: {x:222,y:174,face:'right',entrance:'door'},
      nw_ranch: {x:388,y:252,face:'left',entrance:'se'},
      base_of_tower: {x:42,y:140,face:'right',entrance:'nw'},
      east_of_tower: {x:285,y:118,face:'down',entrance:'n'},
      south_of_tower: {x:61,y:159,face:'right',entrance:'w'},
      ranch_foothills:{x:375,y:134,face:'down',entrance:'ne',byDirection:{
        w:{x:430,y:139,face:'left',entrance:'e',requiresReturn:true},
      }},
      highway_eastern_desert: {x:237,y:241,face:'up',entrance:'s',byDirection:{
        ne:{x:98,y:246,face:'up',entrance:'sw'},
      }},
      desert_5: {x:61,y:159,face:'right',entrance:'w'},
    },
    walkablePolygons: [[[0,137],[19,136],[35,137],[50,146],[78,152],[108,155],[138,148],
      [177,126],[219,119],[271,110],[307,114],[351,122],[385,131],[414,130],[437,124],[461,121],[480,118],
      [480,132],[460,133],[448,138],[430,152],[412,164],[425,173],[408,191],[375,201],[349,211],
      [340,224],[291,237],[248,237],[211,230],[172,226],[131,217],[113,203],[79,196],[56,180],[32,166],[16,154],[0,149]],
      along([[193,273,305],[205,281,328],[214,305,352],[222,329,365],[233,346,376],
        [244,360,392],[254,372,408],[267,384,430],[278,393,449],[288,400,466]]),
      along([[99,54,72],[105,43,68],[113,30,60],[122,20,52],[132,12,48],[144,12,56],[153,36,71]]),
      along([[68,290,307],[75,283,305],[83,282,306],[92,287,313],[100,287,313],
        [111,280,309],[121,267,299],[137,251,284],[155,232,272]]),
      // The new wash crosses the northeast rim, west of the old eastward valley.
      along([[83,408,427],[91,398,420],[100,390,416],[110,380,405],[117,371,398],
        [128,358,387],[137,344,378],[150,329,357],[164,313,348],[177,294,338]]),
      // The centre wash passes between two ledges. The western one curls
      // behind an outcrop before turning southwest at the bottom of the frame.
      [[203,213],[230,221],[250,219],[265,216],[274,218],[257,236],[249,245],
        [249,256],[266,288],[207,288],[225,257],[224,243],[212,232],[194,225]],
      [[94,185],[126,182],[139,186],[120,196],[101,202],[83,210],[77,218],
        [84,224],[104,234],[115,244],[107,258],[89,276],[78,288],[23,288],
        [53,268],[78,254],[84,246],[78,239],[65,234],[51,226],[50,217],[60,206],[78,196]],
    ],
    exitPointerPolygons:{
      n:[[288,68],[308,68],[306,93],[284,93],[282,82]],
      ne:[[408,83],[428,83],[415,103],[393,103]],
      e:[[453,122],[480,118],[480,133],[453,136]],
      w:[[0,136],[27,135],[32,163],[0,150]],
      nw:[[32,112],[53,98],[73,98],[59,116],[37,122]],
      se:[[384,267],[430,267],[466,288],[400,288]],
      s:[[222,265],[253,265],[264,288],[208,288]],
      sw:[[61,265],[99,265],[78,288],[25,288]],
    },
    exitLabelAnchors:{nw:[198,52],w:[93,203]},
    exitLabelClearance:[
      {left:23,right:114,top:230,bottom:288},
      {left:206,right:266,top:230,bottom:288},
    ],
    exitAnchors: { w:[16,144], nw:[55,110], n:[294,81], ne:[410,92], e:[464,126], se:[422,275],
      s:[239,274],sw:[68,275] },
    exitApproaches: { nw:[.6,-1], n:[0,-1], ne:[.8,-1],se:[1,0.6],s:[0,1],sw:[-1,.56] },
  },
  desert_5: {
    chapter: 'desert', image: './assets/desert-west-v1.png',
    spawn: [231,161], looseAnchor: [235,173],
    walkablePolygons: [[[0,165],[38,157],[80,152],[125,144],[160,141],[205,136],[250,130],
      [285,127],[327,121],[369,118],[420,111],[480,111],[480,161],[445,164],[408,175],
      [371,191],[348,201],[323,217],[300,215],[276,234],[240,243],[212,245],[179,249],
      [133,244],[96,242],[90,222],[65,211],[23,211],[0,216]]],
    exitAnchors: { w: [16,184], e: [464,136] }, showUnmadeExits: true,
  },
  desert_6: {
    chapter: 'desert', image: './assets/desert-east-v1.png',
    spawn: [243,164], looseAnchor: [243,175],
    walkablePolygons: [[[0,137],[43,137],[95,141],[140,141],[181,146],[218,149],[255,149],[292,154],
      [335,153],[371,157],[409,159],[450,160],[480,160],[480,196],[446,195],[402,192],
      [362,192],[327,194],[284,190],[251,186],[211,185],[177,182],[138,183],[93,178],[52,177],[0,169]]],
    exitAnchors: { w: [16,154], e: [464,177] }, showUnmadeExits: true,
  },
};

for (const layout of Object.values(DESERT_ARRIVAL_LAYOUT)) {
  Object.assign(layout, {
    footprint: { rx: 6, ry: 3 }, pathResolution: 0.25,
    exitApproaches: { e: [1,0], w: [-1,0], ...layout.exitApproaches },
    blockedPolygons: layout.blockedPolygons||[], obstacles: layout.obstacles||[], occluders: layout.occluders||[],
  });
}
