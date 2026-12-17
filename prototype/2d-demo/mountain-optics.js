import {opticActions} from './binocular-strap.js';

// The reservoir and ranch yard use values 1–9. A change of room does not
// change the optical focus, so keep using the existing saved counter.
export const MOUNTAIN_FOCUS=Object.freeze({mountains:10,foothills:11});
export const TRAIL_FOCUS=Object.freeze({...MOUNTAIN_FOCUS,tower:18,road:61});
const labels={mountains:'远山',foothills:'山麓',road:'土路',tower:'远塔'};
const dirt='southern_dirt_road';
const ridges=new Set(['southern_foothills','ranch_foothills','tower_eastern_foothills']);
const flats=new Set(['highway_eastern_desert','southern_dirt_road']);
export const usesTrailGround=room=>ridges.has(room)||flats.has(room);
function targets(room){
  if(room===dirt)return ['mountains','road','tower'];
  return ridges.has(room)?['mountains','foothills']:flats.has(room)?['mountains']:[];
}
const ready=s=>s.carrying('binoculars')||s.wearing('binoculars');

export function mountainOpticsCommand(s,noun,held){
  if(held!=='binoculars'||!targets(s.room).includes(noun)||!ready(s))return null;
  return 'look at '+noun+' through binoculars';
}

export function parseMountainOptics(s,input){
  if(!usesTrailGround(s.room))return null;
  if(s.room===dirt){
    const t=input.replace(/\bthe /g,'');
    if(/^(?:follow|(?:walk|go) down) (?:dirt )?(?:road|trail)$/.test(t)||/^(?:沿着?|顺着?)土路(?:走|前进)$/.test(t))
      return {type:'direction',dir:'nw'};
    const subject=/^(?:(?:look at|observe|examine) ((?:dirt )?road|tower|ground) (?:with|through) (?:pair of )?binoculars|look through binoculars at ((?:dirt )?road|tower|ground))$/.exec(t);
    const noun=subject?.[1]||subject?.[2]||/^(?:用|透过)(?:双筒)?望远镜(?:看|观察)(远塔|塔|高塔|土路|地面)$/.exec(t)?.[1];
    if(noun)return {type:'simple',verb:'mountain_focus',noun:/塔|tower/.test(noun)?'tower':/ground|地面/.test(noun)?'ground':'road'};
  }
  const match=/^(?:look at|observe|examine) (?:the )?(mountains?|foothills?) (?:through|with) (?:the )?(?:pair of )?binoculars$/.exec(input)
    ||/^look through (?:the )?(?:pair of )?binoculars at (?:the )?(mountains?|foothills?)$/.exec(input)
    ||/^(?:用|透过)(?:双筒)?望远镜(?:观察|看)(远山|山脊|群山|山脉|山麓|山脚)$/.exec(input);
  if(!match)return null;
  const noun=/^(?:foothills?|山麓|山脚)$/.test(match[1])?'foothills':'mountains';
  return {type:'simple',verb:'mountain_focus',noun};
}

export function missingMountainOptics(s,cmd){
  if(cmd?.verb!=='mountain_focus')return null;
  const present=s.has('binoculars')||s.inRoom('binoculars');
  if(!targets(s.room).includes(cmd.noun)&&!(s.room===dirt&&cmd.noun==='ground')){
    return present?"You can't see any foothills here.\n\n这里看不到山麓。":"Those things aren't here.\n\n那两样东西都不在这里。";
  }
  return present?null:"You can't see any binoculars here.\n\n这里看不到望远镜。";
}

export function mountainOpticsEvents(room){
  const list=targets(room);
  const views=(room===dirt?[...list,'ground']:list).map(target=>({
    id:room+'_optics_'+target,match:{verb:['mountain_focus'],noun:[target]},
    when:s=>s.has('binoculars')||s.inRoom('binoculars'),
    act(s,eng){
      if(!ready(s)){
        eng.print("You'd have to be holding the pair of binoculars to do that.\n\n得先把那副望远镜拿在手里，才能这么做。");
        return;
      }
      if(target==='ground'){
        eng.print("The pair of binoculars won't focus that closely.\n\n望远镜没法在这么近的距离对焦。");
        return;
      }
      const name=labels[target],focus=TRAIL_FOCUS[target];
      const changed=s.cnt('binoculars_shore_target')!==focus||s.hasFlag('binoculars_focused_on_roadrunner');
      s.setCnt('binoculars_shore_target',focus);
      s.clearFlag('binoculars_focused_on_roadrunner');
      const en=changed?'You focus the binoculars on the '+(target==='road'?'dirt road':target)+'. ':'';
      const cn=changed?'你把望远镜对准'+name+'，调好焦距。':'';
      if(target==='road')eng.print(en+'It appears much closer now.\n\n'+cn+'土路仿佛一下子近了许多。');
      else if(target==='tower')eng.print(en+'Peering closely, you can see that the searchlight is still shining on the tower.\n\n'+cn+'仔细望去，探照灯仍照在塔身上。');
      else eng.print(en+'Peering closely, you can see that the '+target+' are barren and featureless.\n\n'+cn+'仔细望去，'+name+'一片荒芜，看不出有什么特别之处。');
    },text:'',
  }));
  return views.length?[...opticActions,...views]:views;
}
