const northwest={x:110,y:146,face:'down',entrance:'nw'};
const west={x:57,y:177,face:'right',entrance:'w'};
const southwest={x:124,y:236,face:'up',entrance:'sw'};

export const HIGHWAY_EASTERN_DESERT_LAYOUT={
  highway_eastern_desert:{
    chapter:'desert',objectId:239,image:'./assets/desert-highway-eastern-flat-v1.webp',
    spawn:[244,186],looseAnchor:[253,194],
    walkablePolygons:[[[0,108],[480,108],[480,288],[0,288]]],
    blockedPolygons:[
      [[30,206],[40,199],[56,197],[70,200],[78,206],[68,213],[44,214],[30,211]],
      [[390,224],[397,218],[408,213],[421,214],[430,222],[420,229],[401,231]],
    ],
    exitPointerPolygons:{
      n:[[216,108],[258,108],[255,129],[219,129]],
      ne:[[378,108],[418,108],[402,132],[364,132]],
      s:[[212,264],[266,264],[270,288],[208,288]],
      se:[[372,258],[415,258],[433,288],[387,288]],
      sw:[[87,254],[121,254],[90,288],[51,288]],
      nw:[[52,108],[93,108],[102,131],[73,131]],
      w:[[0,156],[23,156],[23,198],[0,198]],
    },
    exitAnchors:{n:[237,118],ne:[392,120],e:[462,178],se:[396,268],s:[239,274],
      sw:[94,264],w:[17,177],nw:[79,119]},
    exitLabelAnchors:{nw:[113,72]},
    sourceArrivals:{
      south_of_tower:northwest,
      nw_ranch:{x:425,y:178,face:'left',entrance:'e',byDirection:{
        sw:{x:364,y:148,face:'down',entrance:'ne'},
      }},
      se_ranch:{x:364,y:148,face:'down',entrance:'ne'},
      sw_ranch:{x:425,y:178,face:'left',entrance:'e',byDirection:{
        s:{x:237,y:154,face:'down',entrance:'n'},
        sw:{x:364,y:148,face:'down',entrance:'ne'},
        nw:{x:367,y:239,face:'up',entrance:'se'},
      }},
      tower_south_highway:{...west,byDirection:{ne:southwest,se:northwest}},
      tower_far_south_highway:southwest,
      southern_dirt_road:{x:239,y:237,face:'up',entrance:'s'},
      shallow_crater:{x:237,y:154,face:'down',entrance:'n',byDirection:{
        sw:{x:364,y:148,face:'down',entrance:'ne'},
      }},
      southern_foothills:{x:367,y:239,face:'up',entrance:'se'},
    },
    lookouts:{
      tower:{approach:[82,149],points:[[71,92],[87,92],[88,105],[70,105]]},
      mountains:{approach:[404,146],points:[[343,100],[361,98],[374,95],[391,99],[401,97],
        [423,95],[441,92],[451,96],[470,93],[479,94],[479,104],[343,104]]},
    },
  },
};
