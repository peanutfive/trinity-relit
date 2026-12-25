import {TOME_FOOTPRINT} from './cottage-tome-layout.js';
import {barrowView} from './barrow-story.js';
import {OSSUARY_TOADSTOOL_ART} from './ossuary-toadstool-art.js';
import { CEMETERY_SCENE_ART } from './cemetery-assets.js';
// Delivered paintings were inspected before tracing these foot-level floors.
const strip=(points,width)=>{
  const left=[],right=[];points.forEach(([x,y],i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
    const nx=-(b[1]-a[1])/d,ny=(b[0]-a[0])/d;left.push([x+nx*width/2,y+ny*width/2]);right.push([x-nx*width/2,y-ny*width/2]);
  });return [...left,...right.reverse()];
};
export const UG_ROUTE_LAYOUT={
  bluff:{chapter:'wabe',objectId:213,image:'./assets/bluff-v2.webp',spawn:[240,170],
    walkablePolygons:[strip([[23,288],[48,259],[76,225],[103,196],[152,176],[214,159],[257,165],[310,166],[350,154],[389,144],[416,135],[419,127]],34),strip([[240,170],[285,174],[320,174],[349,177],[369,193],[382,222],[404,250],[431,275],[446,288]],33)],
    blockedPolygons:[],obstacles:[],occluders:[],exitAnchors:{se:[431,275],sw:[45,275],e:[416,135],in:[416,135]},exitApproaches:{se:[1,.8],sw:[-1,.8],e:[1,-.3],in:[1,-.3]},hiddenExitDirs:['in'],omitSelfExitDirs:['e','w'],exitRadii:{e:10},sourceArrivals:{cottage:{x:389,y:148,face:'left',entrance:'e',matchTarget:true}},showUnmadeExits:true},
  cottage:{chapter:'wabe',objectId:327,image:'./assets/cottage-v2.webp',spawn:[241,221],
    walkablePolygons:[[[15,128],[85,126],[143,122],[202,116],[283,116],[310,128],[415,128],[465,129],[480,157],[467,179],[421,194],[382,238],[296,244],[190,244],[103,242],[81,208],[13,170]],strip([[0,135],[50,147],[160,186],[300,188],[430,153],[480,135]],30)],
    blockedPolygons:[],obstacles:[{x:207,y:146,w:66,h:29},TOME_FOOTPRINT],
    occluders:[{depthY:173,points:[[204,136],[211,109],[228,102],[252,102],[270,111],[277,144],[268,162],[249,172],[224,173],[205,158]]}],
    exitAnchors:{w:[16,135],out:[16,135],e:[464,135]},exitApproaches:{w:[-1,-.2],out:[-1,-.2],e:[1,-.2]},hiddenExitDirs:['out'],omitSelfExitDirs:['e','w'],exitRadii:{e:10,w:10},sourceArrivals:{bluff:{x:60,y:150,face:'right',entrance:'w',matchTarget:true},herb_garden:{x:422,y:150,face:'left',entrance:'e',matchTarget:true}},showUnmadeExits:true},
  cemetery:{chapter:'wabe',objectId:414,image:'./assets/cemetery-v2.webp',preloadArt:CEMETERY_SCENE_ART,spawn:[260,219],sourceArrivals:{waterfall:{x:251,y:240,face:'up',entrance:'s'}},
    walkablePolygons:[[[193,288],[197,256],[205,231],[228,205],[212,181],[195,164],[215,143],[224,123],[221,104],[228,77],
        [260,77],[262,103],[278,123],[267,145],[260,161],[292,181],[302,202],[281,231],[275,257],[300,288]],
      [[232,146],[230,174],[213,171],[193,159],[172,153],[150,148],[124,140],[103,135],[107,122],[136,126],[158,134],[183,139],[202,136],[215,140]]],
    blockedPolygons:[[[150,126],[170,130],[205,123],[209,132],[186,141],[153,138]]],
    obstacles:[],occluders:[],exitAnchors:{n:[243,85],in:[243,85],s:[249,275]},exitApproaches:{n:[.4,-1],in:[.4,-1],s:[-.5,1]},hiddenExitDirs:['in','d'],interactionExitDirs:['n']},
  barrow:{chapter:'wabe',objectId:353,image:'./assets/barrow-v2.webp',spawn:[240,211],
    walkablePolygons:[[[226,92],[257,92],[272,109],[313,130],[352,156],[363,188],[327,214],[298,237],[281,288],[199,288],[191,246],[161,221],[125,195],[119,167],[160,134],[209,111]]],
    blockedPolygons:[],obstacles:[],occluders:[],exitAnchors:{s:[240,275],out:[240,275],n:[240,103],in:[240,103],d:[250,214]},exitApproaches:{s:[0,1],out:[0,1],n:[0,-1],d:[0,-1]},hiddenExitDirs:['in','out','d'],omitSelfExitDirs:['s'],interactionExitDirs:['n','d'],
    sourceArrivals:{cemetery:{x:242,y:232,face:'up',entrance:'s'},ossuary:{x:241,y:123,face:'down',entrance:'n'}}},
  ossuary:{chapter:'wabe',objectId:522,image:'./assets/ossuary-v2.png',preloadArt:[OSSUARY_TOADSTOOL_ART],spawn:[244,185],
    walkablePolygons:[strip([[240,288],[238,235],[240,195],[235,157],[292,123],[350,130],[375,133]],35),[[109,151],[151,140],[189,129],[224,135],[252,157],[251,192],[201,191],[162,180],[124,173]]],
    blockedPolygons:[],obstacles:[],occluders:[],exitAnchors:{s:[240,275],out:[240,275],in:[350,130]},exitApproaches:{s:[0,1],out:[0,1],in:[1,0]},hiddenExitDirs:['out'],interactionExitDirs:['in'],omitSelfExitDirs:['in'],sourceArrivals:{barrow:{x:239,y:245,face:'up',entrance:'s'},underground_3:{x:315,y:127,face:'left',entrance:'in'}}},
  underground_1:{mapLabel:'地下·裂隙',chapter:'underground',objectId:30,image:'./assets/ug-entry-v2.webp',spawn:[88,164],
    walkablePolygons:[[[38,146],[65,140],[102,149],[167,147],[247,148],[314,148],[396,147],[467,130],[480,159],[469,180],[391,183],[310,181],[235,181],[168,178],[90,179],[36,171]]],
    blockedPolygons:[],obstacles:[],occluders:[],exitAnchors:{e:[464,145],out:[464,145]},exitApproaches:{e:[1,-.3],out:[1,-.3]},hiddenExitDirs:['out','in','w'],
    exitPointerPolygons:{e:[[441,146],[444,113],[450,100],[459,97],[468,105],[474,127],[472,155]]}},
  underground_2:{mapLabel:'地下·电缆通道',chapter:'underground',objectId:87,image:'./assets/ug-middle-v1.png',spawn:[92,171],
    walkablePolygons:[[[15,110],[51,123],[82,148],[136,156],[220,155],[308,155],[394,147],[435,116],[466,109],[480,128],[465,157],[420,183],[360,204],[291,212],[220,212],[141,202],[72,185],[12,145]]],
    blockedPolygons:[],obstacles:[],occluders:[],exitAnchors:{w:[24,126],in:[24,126],e:[458,126]},exitApproaches:{w:[-.6,-1],in:[-.6,-1],e:[.6,-1]},hiddenExitDirs:['in'],
    // The painted bends begin well above the floor contact points.
    exitPointerPolygons:{
      w:[[10,79],[22,43],[38,32],[50,56],[44,89],[67,111],[47,132],[19,119]],
      e:[[426,130],[440,99],[453,66],[477,43],[479,124],[461,147]],
    }},
  underground_3:{mapLabel:'地下·圆筒室',chapter:'underground',objectId:131,image:'./assets/ug-inner-v2.webp',spawn:[100,165],
    walkablePolygons:[[[12,122],[51,142],[96,137],[124,119],[215,112],[276,117],[331,126],[377,137],[405,177],[378,213],[301,248],[217,263],[147,248],[105,216],[59,197],[12,159]],strip([[370,187],[392,174],[402,156],[411,140],[407,119],[406,111]],28)],
    // The cylinder and its rubble fill the strip up to the rear wall.
    // Keep the southeast apron open from the western passage to the lamp.
    blockedPolygons:[[[323,115],[374,115],[374,158],[366,168],[343,171],[324,164]]],
    obstacles:[],occluders:[],exitAnchors:{w:[24,141],e:[407,119]},exitLabelAnchors:{e:[408,59]},exitApproaches:{w:[-1,-.2],e:[-.2,-1]},
    exitPointerPolygons:{w:[[6,130],[9,90],[20,69],[35,63],[48,81],[46,121],[33,142]],e:[[394,91],[397,80],[405,74],[414,79],[418,89],[418,119],[394,119]]},
    hiddenExitDirs:['out','in'],omitSelfExitDirs:['e'],sourceArrivals:{ossuary:{x:403,y:148,face:'left',entrance:'e'}}},
};
for(const scene of Object.values(UG_ROUTE_LAYOUT))scene.pathResolution=.5;

export function barrowObstacles(state){
  const view=barrowView(state),bodies=[];
  if(view.gateClosed)bodies.push({x:186,y:263,w:108,h:25});
  if(view.slopeOpen)bodies.push({x:192,y:144,w:94,h:45});
  return bodies;
}
