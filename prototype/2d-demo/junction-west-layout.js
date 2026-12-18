export const JUNCTION_WEST_LAYOUT={
  junction_western_desert:{
    chapter:'desert',objectId:132,image:'./assets/desert-junction-west-v1.webp',
    spawn:[235,178],looseAnchor:[245,188],gravel:[306,211],
    walkablePolygons:[[[0,109],[480,109],[480,288],[0,288]]],
    blockedPolygons:[
      // Feet may pass behind the boulders or around their apron of loose rock.
      [[0,155],[20,152],[28,149],[41,146],[56,145],[72,149],[85,157],
        [104,160],[120,167],[132,173],[126,181],[104,182],[83,178],[69,189],
        [50,196],[24,194],[3,188],[0,184]],
      [[352,180],[368,177],[386,178],[403,175],[417,176],[434,169],
        [456,168],[478,175],[480,200],[465,209],[440,207],[420,202],[397,202],
        [385,195],[361,195],[350,189]],
      [[4,232],[12,227],[26,229],[37,234],[41,243],[32,248],[14,246],[4,241]],
    ],
    exitAnchors:{n:[224,117],ne:[377,117],e:[462,140],se:[395,268],
      s:[237,274],sw:[70,270],w:[17,132],nw:[93,117]},
    exitApproaches:{n:[0,-1],ne:[.8,-1],e:[1,0],se:[.8,1],s:[0,1],sw:[-1,.65],
      w:[-1,0],nw:[-.8,-1]},
    exitLabels:{s:'南 · 荒漠',sw:'西南 · 荒漠'},
    sourceArrivals:{
      desert_blockhouse:{x:54,y:131,face:'right',entrance:'w',byDirection:{
        se:{x:125,y:137,face:'down',entrance:'nw'},
      }},
      tower_roadside_shed:{x:423,y:140,face:'left',entrance:'e',byDirection:{
        sw:{x:351,y:142,face:'down',entrance:'ne'},
        nw:{x:365,y:239,face:'up',entrance:'se'},
      }},
      // The south-western approach clears the boulders; the only possible
      // route back to that flat is now the west exit, not the blocked SW.
      crossroads_southern_desert:{x:75,y:209,face:'right',entrance:'w',byDirection:{
        ne:{x:132,y:246,face:'up',entrance:'sw',matchTarget:true},
      }},
      tower_far_south_highway:{x:423,y:140,face:'left',entrance:'e',byDirection:{
        sw:{x:351,y:142,face:'down',entrance:'ne'},
      }},
      tower_crossroads_highway:{x:224,y:153,face:'down',entrance:'n',byDirection:{
        sw:{x:351,y:142,face:'down',entrance:'ne'},
        w:{x:423,y:140,face:'left',entrance:'e'},
      }},
      tower_desert_crossroads:{x:224,y:153,face:'down',entrance:'n'},
    },
    lookouts:{
      path:{label:'小径',approach:[207,207],closeReach:11,points:[[175,182],[197,186],[235,200],[239,211],[206,202],[179,193]]},
      tower:{approach:[282,142],points:[[281,95],[286,95],[286,99],[288,107],[279,107],[282,99]]},
      mountains:{approach:[386,142],points:[[309,105],[329,102],[345,102],[366,99],
        [379,96],[394,98],[411,95],[424,94],[437,95],[450,92],[463,93],[479,91],[479,108],[309,108]]},
    },
  },
};
