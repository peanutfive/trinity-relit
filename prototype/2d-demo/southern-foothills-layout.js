export const SOUTHERN_FOOTHILLS_LAYOUT={
  southern_foothills:{
    chapter:'desert',objectId:222,image:'./assets/desert-southern-foothills-v1.webp',
    spawn:[196,211],looseAnchor:[220,215],
    // The line follows the bases of the successive scree fans, rising from
    // the distant plain at the left to the boulders in the right foreground.
    walkablePolygons:[[[0,151],[193,151],[220,160],[251,170],[305,181],[343,195],
      [372,210],[420,220],[480,238],[480,288],[0,288]]],
    blockedPolygons:[
      [[0,240],[15,242],[32,244],[48,249],[68,257],[83,269],[95,280],[92,288],[0,288]],
      [[389,247],[399,240],[413,231],[434,228],[455,235],[474,245],[465,257],[438,263],[405,259]],
    ],
    exitPointerPolygons:{
      nw:[[48,151],[87,151],[100,171],[62,171]],
      n:[[164,151],[193,151],[201,170],[165,170]],
      ne:[[216,160],[240,167],[225,184],[203,177]],
      w:[[0,183],[27,183],[27,222],[0,222]],
      s:[[207,265],[269,265],[276,288],[203,288]],
      sw:[[91,253],[118,251],[143,288],[95,288]],
    },
    exitAnchors:{n:[181,159],ne:[225,168],e:[329,194],se:[389,222],
      s:[237,273],sw:[104,262],w:[18,205],nw:[74,161]},
    // The lower rock face runs along the screen edge of the fan. Walking
    // into the rocks or following the wash uphill gives the same refusal.
    exitApproaches:{se:[1,-.4]},
    exitSpans:{se:[[389,222],[386,242]]},
    alternateApproaches:{se:[1,1]},
    exitLabelClearance:[
      {left:282,right:446,top:179,bottom:264},
      {left:203,right:282,top:216,bottom:288},
      {left:88,right:156,top:223,bottom:288},
    ],
    exitLabelAnchors:{w:[88,186],ne:[224,143],e:[332,164],se:[389,189]},
    forkLabel:'山间岔路',
    lockedExitLabels:{ne:'东北 · 陡坡',e:'东 · 陡坡',se:'东南 · 陡坡'},
    unfinishedDirections:['n','nw'],
    sourceArrivals:{
      sw_ranch:{x:103,y:184,face:'down',entrance:'nw'},
      se_ranch:{x:180,y:195,face:'down',entrance:'n',byDirection:{
        se:{x:103,y:184,face:'down',entrance:'nw'},
      }},
      southern_dirt_road:{x:56,y:207,face:'right',entrance:'w',byDirection:{
        ne:{x:132,y:236,face:'up',entrance:'sw'},
      }},
      highway_eastern_desert:{x:52,y:205,face:'right',entrance:'w',byDirection:{
        se:{x:103,y:184,face:'down',entrance:'nw'},
      }},
      ranch_foothills:{x:179,y:209,face:'down',entrance:'n'},
      under_windmill:{x:180,y:195,face:'down',entrance:'n',byDirection:{
        se:{x:103,y:184,face:'down',entrance:'nw'},
      }},
      south_reservoir:{x:180,y:195,face:'down',entrance:'n',byDirection:{
        // The western plain is visible on arrival; its northwest shoulder leads back to the bank.
        e:{x:73,y:195,face:'right',entrance:'nw'},
        se:{x:103,y:184,face:'down',entrance:'nw'},
        sw:{x:242,y:197,face:'down',entrance:'ne'},
      }},
    },
    lookouts:{
      foothills:{approach:[296,208],points:[[278,148],[311,122],[361,104],[415,90],
        [475,87],[475,174],[378,182],[316,171]]},
      mountains:{approach:[251,192],points:[[275,106],[306,80],[328,67],[341,78],
        [356,65],[374,47],[386,55],[399,47],[414,36],[425,27],[442,17],
        [453,33],[464,29],[479,38],[479,57],[410,70],[350,100],[283,122]]},
      tower:{approach:[58,176],points:[[18,134],[30,134],[31,146],[17,146]]},
    },
  },
};
