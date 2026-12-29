// The returning road curves behind the shed. Its nearest usable shoulder is on the right.
export const ROADSIDE_SHED_LAYOUT={
  tower_roadside_shed:{
    chapter:'desert',objectId:437,image:'./assets/desert-roadside-shed-v1.webp',
    spawn:[204,177],looseAnchor:[216,188],
    // Players can walk along the front and right walls but never across the
    // building footprint. The distant silhouettes belong to the background.
    walkablePolygons:[[[0,141],[24,141],[24,174],[58,174],[121,175],[146,178],[159,174],[169,163],
      [169,144],[169,129],[183,125],[197,121],[204,118],[194,113],[184,111],
      [194,108],[208,111],[221,115],[229,119],[229,124],[224,129],[216,136],
      [270,136],[313,139],[371,140],[418,139],[480,136],[480,288],[0,288]]],
    blockedPolygons:[
      [[15,263],[17,258],[23,258],[30,263],[28,268],[15,268]],
      [[21,226],[23,218],[38,215],[54,219],[62,225],[56,231],[33,232]],
      [[414,240],[418,232],[436,229],[448,234],[448,241],[437,247],[417,246]],
    ],
    exitAnchors:{n:[213,120],ne:[431,151],e:[458,183],se:[367,264],s:[245,267],sw:[111,268],w:[15,242],nw:[15,148]},
    exitApproaches:{n:[1,-.47],ne:[.8,-1],e:[1,0],se:[.85,1],s:[0,1],sw:[-.85,1],w:[-1,0],nw:[-.32,-1]},
    exitPointerPolygons:{
      e:[[452,157],[480,157],[480,201],[451,201]],
      se:[[341,251],[393,251],[400,288],[334,288]],
    },
    exitSpans:{e:[[458,165],[458,198]],n:[[211,121],[216,121]]},
    exitLabelAnchors:{n:[213,76],ne:[411,66],e:[401,214],nw:[80,72],w:[78,218],sw:[138,268]},
    exitLabels:{ne:'东北 · 掩体入口',e:'东 · 绕到土路',se:'东南 · 南部土路',s:'南 · 走出棚后'},
    sourceArrivals:{
      tower_far_south_highway:{x:178,y:135,face:'down',entrance:'n'},
      junction_western_desert:{x:60,y:247,face:'right',entrance:'w',byDirection:{
        ne:{x:137,y:241,face:'up',entrance:'sw'},
        se:{x:15,y:189,face:'down',entrance:'nw'},
      }},
      southern_dirt_road:{x:338,y:236,face:'up',entrance:'se',byDirection:{
        w:{x:417,y:181,face:'left',entrance:'e'},
      }},
    },
    lookouts:{
      shed:{label:'储物棚',approach:[166,181],points:[[19,109],[50,89],[161,86],
        [170,102],[165,104],[164,163],[149,172],[27,170],[24,111]]},
      road:{approach:[199,146],points:[[174,129],[194,124],[204,123],[199,127],[182,134],[174,135]]},
      shelter:{label:'覆土掩体',approach:[370,157],faceAt:[405,120],
        points:[[377,128],[381,116],[395,109],[423,107],[441,115],[460,131],[384,131]],
        // Only the raised glass reaches the illuminated entrance below the bank.
        lensPoints:[[377,128],[381,116],[395,109],[423,107],[441,115],[460,131],
          [411,131],[409,136],[401,136],[399,131],[384,131]]},
      jeeps:{label:'吉普车',approach:[282,151],faceAt:[320,120],
        points:[[307,129],[310,119],[316,114],[334,115],[335,129]],
        // The window belongs to the jeep once the lookout is in cover.
        window:[[345,121],[348,114],[360,114],[362,121]]},
      mountains:{approach:[393,157],points:[[281,104],[308,101],[329,100],[344,96],
        [373,93],[397,98],[437,92],[461,97],[479,94],[479,109],[281,109]]},
      ambient:{label:'听听四周',command:'listen',approach:[316,164],
        points:[[337,121],[361,121],[363,129],[337,130]]},
    },
  },
};
