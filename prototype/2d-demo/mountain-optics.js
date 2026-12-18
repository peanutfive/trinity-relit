import {opticActions} from './binocular-strap.js';
import {towerHandoffReply} from './tower-bird-wait.js';
import {roadrunnerView} from './roadrunner-story.js';

// The reservoir and ranch yard use values 1–9. A change of room does not
// change the optical focus, so keep using the existing saved counter.
export const MOUNTAIN_FOCUS=Object.freeze({mountains:10,foothills:11});
export const TRAIL_FOCUS=Object.freeze({...MOUNTAIN_FOCUS,tower:18,road:61});
// The dirt road continues out of the fork to the southeast. There the
// unqualified "road" refers to the paved arm instead.
export const FORK_FOCUS=Object.freeze({mountains:10,tower:18,trail:61,road:62,'south road':63,lines:64});
// The main road is the same target when viewed from either end. At the
// fork "road" by itself refers to the other paved arm.
export const HIGHWAY_FOCUS=Object.freeze({mountains:10,tower:18,road:FORK_FOCUS['south road'],lines:FORK_FOCUS.lines});
// The dirt trail bends past the frame and the northwest junction. It
// isn't the dirt road farther south. The two paved-road views do match.
const northwest={mountains:10,tower:18,road:FORK_FOCUS.road,lines:FORK_FOCUS.lines};
const southwest={...northwest,road:75};
const westernFlat={tower:18,mountains:10,path:78};
const lampFocus=69;
const wall='desert_blockhouse';
export const WEST_FOCUS={
  [wall]:{...southwest,blockhouse:79,searchlight:lampFocus},
  highway_western_desert:westernFlat,
  junction_western_desert:westernFlat,
  west_of_tower:{mountains:10,tower:18,framework:72,barrel:73,trail:74},
  nw_of_tower:{...northwest,trail:74},
  tower_nw_road:northwest,
  sw_of_tower:{...southwest,trail:74},
  tower_southwest_road:southwest,
  tower_southern_desert:{mountains:10,tower:18,'dirt road':TRAIL_FOCUS.road},
  tower_southwest_desert:{mountains:10,tower:18},
  tower_desert_crossroads:{mountains:10,tower:18,lines:southwest.lines,
    'dirt road':TRAIL_FOCUS.road,'southwest road':southwest.road,'southeast road':76},
  // Between the two junctions the pavement is a separate focus from
  // either named arm, even when the traveller has followed that arm here.
  tower_crossroads_highway:{mountains:10,tower:18,road:77},
};
const roadSubjects={
  [northwest.road]:['northwest road','西北公路'],
  [southwest.road]:['southwest road','西南公路'],
  [WEST_FOCUS.tower_desert_crossroads['southeast road']]:['southeast road','东南公路'],
  [WEST_FOCUS.tower_crossroads_highway.road]:['paved road','铺面公路'],
  [HIGHWAY_FOCUS.road]:['south road','南北公路'],
};
// The tower seen from its foot is a different subject from the distant
// silhouette. The line of posts is the same one seen from the highway.
const base='base_of_tower';
const landing='tower_landing';
const frameFocus=Object.freeze({tower:66,ropes:67,ladder:68,lines:FORK_FOCUS.lines,box:70,padlock:71,ruby:40});
const landingFocus=Object.freeze({ropes:frameFocus.ropes,searchlight:lampFocus});
const frameNames={tower:'钢塔',ropes:'绳索和缆线',ladder:'梯子',searchlight:'探照灯',box:'木箱',padlock:'挂锁',ruby:'红宝石'};
const subjectNames={road:'dirt road',trail:'dirt road',lines:'instrument lines',ropes:'ropes and cables'};
const fork='tower_far_south_highway';
const onHighway=room=>room==='tower_south_highway'||room==='south_of_tower';
export function trailFocus(room,target){
  if(WEST_FOCUS[room])return WEST_FOCUS[room][target];
  if(room===base)return frameFocus[target];
  if(room===landing)return landingFocus[target];
  if(room===fork)return FORK_FOCUS[target];
  return (onHighway(room)?HIGHWAY_FOCUS:TRAIL_FOCUS)[target];
}
const labels={mountains:'远山',foothills:'山麓',road:'土路',tower:'远塔',trail:'土路',path:'小径','dirt road':'土路','south road':'南北公路',lines:'线缆'};
const dirt='southern_dirt_road';
export const roadside=room=>room===fork||room===dirt||onHighway(room);
const closeGround=room=>roadside(room)||room===base||room===landing||room===wall||room==='tower_crossroads_highway'||WEST_FOCUS[room]===westernFlat;
const ridges=new Set(['southern_foothills','ranch_foothills','tower_eastern_foothills']);
const flats=new Set(['highway_eastern_desert','southern_dirt_road']);
// Only horizon subjects are reachable here. Don't enable the dirt trail's
// ground actions or its dropped-item layout on these open flats.
const horizon=new Set(['north_of_tower','ne_of_tower','east_of_tower','tower_eastern_desert']);
export const usesTrailGround=room=>ridges.has(room)||flats.has(room)||roadside(room);
function targets(room){
  if(WEST_FOCUS[room])return Object.keys(WEST_FOCUS[room]);
  if(horizon.has(room))return ['mountains','tower'];
  if(room===base)return Object.keys(frameFocus);
  if(room===landing)return Object.keys(landingFocus);
  if(onHighway(room))return Object.keys(HIGHWAY_FOCUS);
  if(room===fork)return Object.keys(FORK_FOCUS);
  if(room===dirt)return ['mountains','road','tower'];
  return ridges.has(room)?['mountains','foothills']:flats.has(room)?['mountains']:[];
}
const ready=s=>s.carrying('binoculars')||s.wearing('binoculars');

export function mountainOpticsCommand(s,noun,held){
  if(held!=='binoculars'||!ready(s))return null;
  if(!targets(s.room).includes(noun)&&!(noun==='ground'&&closeGround(s.room)))return null;
  return 'look at '+noun+' through binoculars';
}

export function parseMountainOptics(s,input,roads){
  const west=WEST_FOCUS[s.room];
  if(!west&&!usesTrailGround(s.room)&&!horizon.has(s.room)&&s.room!==base&&s.room!==landing)return null;
  if(west){
    const text=input.replace(/\bthe /g,'');
    const match=/^(?:look at|observe|examine) (.+) (?:through|with) (?:pair of )?binoculars$/.exec(text)
      ||/^look through (?:pair of )?binoculars at (.+)$/.exec(text)
      ||/^(?:用|透过)(?:双筒)?望远镜(?:观察|看)(.+)$/.exec(text);
    if(!match)return null;
    if(roads){
      const entry=Object.values(roads).find(names=>names.includes(match[1]));
      if(entry){
        // Only the named arms identify a focus. The generic nouns use
        // the same free clarification as a bare-eye look at the junction.
        const noun=entry[0];
        return {type:'simple',verb:Object.hasOwn(west,noun)?'mountain_focus':'examine',noun};
      }
    }
    if(s.room==='tower_southern_desert'||s.room==='tower_southwest_desert'){
      const name=match[1];
      if(['dirt road','土路','土道'].includes(name)||(s.room==='tower_southern_desert'&&name==='road'))
        return {type:'simple',verb:'mountain_focus',noun:'dirt road'};
      if(['lines','线缆'].includes(name))return {type:'simple',verb:'mountain_focus',noun:'lines'};
    }
    if(s.room===wall){
      const name=match[1];
      if(['ground','地面','脚下'].includes(name))return {type:'simple',verb:'mountain_focus',noun:'ground'};
      const noun=missingRoadSubjects.get(name);
      if(noun&&['dirt road','southeast road','south road','northwest road'].includes(noun))
        return {type:'simple',verb:'mountain_focus',noun};
    }
    if(s.room==='tower_crossroads_highway'||west===westernFlat){
      if(['ground','地面','脚下'].includes(match[1]))return {type:'simple',verb:'mountain_focus',noun:'ground'};
      if(west===westernFlat&&['path','trail','road','小径','路','道路'].includes(match[1]))
        return {type:'simple',verb:'mountain_focus',noun:'path'};
      const noun=missingRoadSubjects.get(match[1]);
      if(noun&&!(noun==='paved road'&&west.road))return {type:'simple',verb:'mountain_focus',noun};
    }
    const road=roadSubjects[west.road];
    const subject=road?.includes(match[1])?'road':westNames.get(match[1]);
    return subject&&Object.hasOwn(west,subject)?{type:'simple',verb:'mountain_focus',noun:subject}:null;
  }
  if(closeGround(s.room)){
    const t=input.replace(/\bthe /g,'');
    if(s.room===fork||s.room===dirt){
      if(/^(?:follow|(?:walk|go) down) (?:dirt road|(?:dirt )?trail)$/.test(t)||/^(?:沿着?|顺着?)土路(?:走|前进)$/.test(t))
        return {type:'direction',dir:s.room===fork?'se':'nw'};
      if(/^(?:follow|(?:walk|go) down) (?:paved )?road$/.test(t)||t==='沿公路走')
        return {type:'direction',dir:'nw'};
    }
    const subject=/^(?:(?:look at|observe|examine) (.+) (?:with|through) (?:pair of )?binoculars|look through binoculars at (.+))$/.exec(t);
    const noun=subject?.[1]||subject?.[2]||/^(?:用|透过)(?:双筒)?望远镜(?:看|观察)(.+)$/.exec(t)?.[1];
    const focus=noun=>({type:'simple',verb:'mountain_focus',noun});
    if(s.room===landing){
      if(['ground','地面','下方'].includes(noun))return focus('ground');
      if(['ropes','ropes and cables','cables','缆绳','悬绳','绳索和缆线'].includes(noun))return focus('ropes');
      if(['searchlight','探照灯'].includes(noun))return focus('searchlight');
      return null;
    }
    if(['塔','高塔','远塔','钢塔','tower'].includes(noun))return focus('tower');
    if(['ground','地面'].includes(noun))return focus('ground');
    if(s.room!==dirt&&['lines','instrument lines','仪器线缆','线缆'].includes(noun))return focus('lines');
    if(s.room===base){
      if(['box','lid','box lid','木箱','箱子','箱盖'].includes(noun))return focus('box');
      if(['padlock','steel padlock','lock','钢挂锁','挂锁'].includes(noun))return focus('padlock');
      if(['ruby','gem','红宝石'].includes(noun))return focus('ruby');
      if(['ropes','ropes and cables','悬绳','绳索','绳索和缆线'].includes(noun))return focus('ropes');
      if(['ladder','梯子','爬梯'].includes(noun))return focus('ladder');
      return null;
    }
    if(onHighway(s.room)){
      if(['south road','paved road','公路','南路','南北公路','铺面公路'].includes(noun))return focus('road');
      if(noun==='north road')return focus('north road');
    }else if(['dirt road','trail','dirt trail','土路','土径','东南土路'].includes(noun))return focus(s.room===fork?'trail':'road');
    if(noun==='road')return focus('road');
    if(s.room===fork){
      if(['paved road','northwest road','西北公路','公路'].includes(noun))return focus('road');
      if(['south road','南北公路','南路'].includes(noun))return focus('south road');
      if(noun==='north road')return focus('north road');
    }
  }
  const match=/^(?:look at|observe|examine) (?:the )?(mountains?|foothills?|(?:distant )?tower) (?:through|with) (?:the )?(?:pair of )?binoculars$/.exec(input)
    ||/^look through (?:the )?(?:pair of )?binoculars at (?:the )?(mountains?|foothills?|(?:distant )?tower)$/.exec(input)
    ||/^(?:用|透过)(?:双筒)?望远镜(?:观察|看)(远山|山脊|群山|山脉|山麓|山脚|远塔|高塔|钢塔|塔)$/.exec(input);
  if(!match)return null;
  if(/(?:tower|塔)$/.test(match[1]))return horizon.has(s.room)?{type:'simple',verb:'mountain_focus',noun:'tower'}:null;
  const noun=/^(?:foothills?|山麓|山脚)$/.test(match[1])?'foothills':'mountains';
  return {type:'simple',verb:'mountain_focus',noun};
}

const westNames=new Map([
  ['blockhouse',['blockhouse','roof','碉堡','屋顶']],
  ['searchlight',['searchlight','light','beam','探照灯','光束']],
  ['framework',['framework','frame','钢架','框架']],
  ['barrel',['barrel','悬筒','巨筒']],
  ['tower',['tower','distant tower','塔','高塔','远塔']],
  ['mountains',['mountains','mountain','山脊','远山','群山','山脉']],
  ['trail',['trail','dirt trail','土路','土径']],
  ['road',['road','paved road','公路','铺面公路']],
  ['lines',['lines','instrument lines','线缆','仪器线缆','poles','矮杆']],
].flatMap(([key,names])=>names.map(name=>[name,key])));

const missingNames={
  'paved road':'铺面公路',
  'southeast road':'东南公路','southwest road':'西南公路','northwest road':'西北公路',
  'dirt road':'土路','dirt trail':'土径',lines:'线缆','instrument lines':'仪器线缆',
  'south road':'南面的公路',poles:'矮杆',foothills:'山麓',sand:'沙子',canyon:'峡谷',
};
const missingRoadSubjects=new Map(Object.entries(missingNames).flatMap(([en,cn])=>[[en,en],[cn,en]]));

export function missingMountainOptics(s,cmd){
  if(cmd?.verb!=='mountain_focus')return null;
  const present=s.has('binoculars')||s.inRoom('binoculars');
  if(cmd.noun==='ruby'&&!s.has('ruby')&&!s.inRoom('ruby')){
    const bird=roadrunnerView(s);
    if(!bird.rubyOnBox&&!(bird.visible&&bird.rubyInBeak))return "You can't see any ruby here.\n\n这里看不到红宝石。";
  }
  if(cmd.noun==='north road'&&present)return "You can't see any north road here.\n\n这里看不到北路。";
  const checkMissing=s.room==='tower_crossroads_highway'||WEST_FOCUS[s.room]===westernFlat||s.room===wall;
  if(present&&checkMissing&&Object.hasOwn(missingNames,cmd.noun)&&!targets(s.room).includes(cmd.noun))
    return "You can't see any "+cmd.noun+" here.\n\n这里看不到"+missingNames[cmd.noun]+"。";
  if(present&&cmd.noun==='lines'&&!targets(s.room).includes('lines'))return "You can't see any lines here.\n\n这里看不到线缆。";
  if(present&&cmd.noun==='dirt road'&&s.room==='tower_southwest_desert')return "You can't see any dirt road here.\n\n这里看不到土路。";
  if(!targets(s.room).includes(cmd.noun)&&!(closeGround(s.room)&&cmd.noun==='ground')){
    return present?"You can't see any foothills here.\n\n这里看不到山麓。":"Those things aren't here.\n\n那两样东西都不在这里。";
  }
  return present?null:"You can't see any binoculars here.\n\n这里看不到望远镜。";
}

export function mountainOpticsEvents(room){
  const list=targets(room);
  const views=(closeGround(room)?[...list,'ground']:list).map(target=>({
    id:room+'_optics_'+target,match:{verb:['mountain_focus'],noun:[target]},
    when:s=>s.has('binoculars')||s.inRoom('binoculars'),
    act(s,eng){
      const reply=text=>eng.print(towerHandoffReply(s,text));
      if(!ready(s)){
        eng.print("You'd have to be holding the pair of binoculars to do that.\n\n得先把那副望远镜拿在手里，才能这么做。");
        return;
      }
      if(target==='ground'||(target==='ruby'&&s.has('ruby'))){
        reply("The pair of binoculars won't focus that closely.\n\n望远镜没法在这么近的距离对焦。");
        return;
      }
      const focus=trailFocus(room,target);
      const road=roadSubjects[focus];
      const nearName=room===wall?({blockhouse:'碉堡',searchlight:'探照灯'})[target]:
        room==='west_of_tower'?({framework:'钢架',barrel:'悬筒'})[target]:(room===base||room===landing)&&frameNames[target];
      const name=nearName||road?.[1]||labels[target];
      const changed=s.cnt('binoculars_shore_target')!==focus||s.hasFlag('binoculars_focused_on_roadrunner');
      s.setCnt('binoculars_shore_target',focus);
      s.clearFlag('binoculars_focused_on_roadrunner');
      const noun=road?.[0]??(WEST_FOCUS[room]&&target==='trail'?'dirt trail':subjectNames[target]??target);
      const en=changed?'You focus the binoculars on the '+noun+'. ':'';
      const cn=changed?'你把望远镜对准'+name+'，调好焦距。':'';
      if(target==='searchlight')reply(en+'The searchlight appears very bright.\n\n'+cn+'探照灯看起来格外刺眼。');
      else if(target==='lines'||target==='ropes')reply(en+'They appear much closer now.\n\n'+cn+name+'仿佛一下子近了许多。');
      else if(nearName||road||['road','trail','dirt road','path'].includes(target))reply(en+'It appears much closer now.\n\n'+cn+name+'仿佛一下子近了许多。');
      else if(target==='tower')eng.print(en+'Peering closely, you can see that the searchlight is still shining on the tower.\n\n'+cn+'仔细望去，探照灯仍照在塔身上。');
      else eng.print(en+'Peering closely, you can see that the '+target+' are barren and featureless.\n\n'+cn+'仔细望去，'+name+'一片荒芜，看不出有什么特别之处。');
    },text:'',
  }));
  return views.length?[...opticActions,...views]:views;
}
