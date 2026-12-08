// The northwest road leaves at the left horizon. Its southeast end fills the near shoulder.
export const CROSSROADS_HIGHWAY_LAYOUT={
  tower_crossroads_highway:{
    chapter:'desert',objectId:293,image:'./assets/desert-crossroads-highway-v1.webp',
    spawn:[238,186],looseAnchor:[244,195],
    walkablePolygons:[[[0,109],[480,109],[480,288],[0,288]]],
    blockedPolygons:[[[27,212],[37,204],[50,202],[67,208],[72,216],[56,222],[34,220]]],
    exitAnchors:{nw:[108,123],se:[426,271],n:[229,121],ne:[378,123],
      e:[463,171],s:[236,273],sw:[92,259],w:[17,173]},
    exitApproaches:{nw:[-.83,-.55],se:[.83,.55]},
    unfinishedDirections:['s','sw','w'],
    sourceArrivals:{
      highway_western_desert:{x:230,y:158,face:'down',entrance:'n',byDirection:{
        sw:{x:348,y:151,face:'down',entrance:'ne'},
        w:{x:424,y:171,face:'left',entrance:'e'},
      }},
      tower_desert_crossroads:{x:148,y:142,face:'right',entrance:'nw'},
      tower_far_south_highway:{x:382,y:247,face:'left',entrance:'se'},
    },
    lookouts:{
      tower:{approach:[291,147],points:[[286,90],[294,90],[295,105],[285,105]]},
      mountains:{approach:[378,145],points:[[326,102],[356,98],[374,95],[402,98],[446,92],[479,94],[479,106],[326,106]]},
      road:{approach:[272,203],points:[[251,190],[277,198],[295,207],[286,211],[259,201],[248,196]]},
    },
  },
};
