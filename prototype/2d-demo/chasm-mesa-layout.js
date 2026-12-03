import {CHASM_MESA_ART} from './chasm-mesa-art.js';

export const MESA_DOOR_FOOT=Object.freeze([223,116]);
export const MESA_DOOR_SHAPE=Object.freeze({
  kind:'polygon',points:[[211,82],[216,78],[224,76],[230,81],[231,100],[218,106],[211,102]],
});

// The historical Pacific scene uses this same terrain plate. The Wabe has its
// own two thresholds, the southern bridge and the conditional white doorway.
export const WABE_MESA_LAYOUT={
  wabe_mesa:{
    chapter:'wabe',objectId:76,image:'./assets/pacific-mesa-v1.png',
    spawn:[245,151],footprint:{rx:6,ry:3},pathResolution:.25,
    sourceArrivals:{
      chasms_brink:{x:246,y:152,face:'up',entrance:'s'},
      scaffold:{x:223,y:118,face:'down',entrance:'in'},
    },
    preloadArt:[CHASM_MESA_ART.open,CHASM_MESA_ART.gone],
    walkablePolygons:[
      [[107,95],[135,79],[177,68],[209,62],[254,60],[284,66],[320,83],[347,105],
       [366,128],[369,145],[341,153],[295,159],[259,168],[242,174],[197,163],
       [159,157],[123,144],[107,126],[100,109]],
      [[228,161],[261,165],[253,184],[239,210],[224,233],[211,255],[191,288],
       [164,288],[183,254],[200,225],[214,197]],
    ],
    blockedPolygons:[[[200,91],[204,83],[218,78],[232,80],[239,91],[238,100],
                      [228,106],[212,105],[204,100]]],
    obstacles:[],
    occluders:[{depthY:104,points:[[171,65],[173,56],[187,44],[203,35],[218,32],
                                  [235,34],[249,41],[261,51],[263,58],[261,63],
                                  [249,68],[231,71],[206,74],[187,75],[177,73]]}],
    exitAnchors:{s:[190,263],in:MESA_DOOR_FOOT},
    exitApproaches:{s:[-.46,1],in:[0,-1]},
    interactionExitDirs:['in'],
    passageVisuals:{
      s:{label:'倒木桥',pointerShape:{kind:'polygon',points:[[245,159],[258,168],[249,187],
         [224,232],[194,278],[178,274],[204,230],[224,193]]}},
      in:{label:'白门',pointerShape:MESA_DOOR_SHAPE},
    },
  },
};
