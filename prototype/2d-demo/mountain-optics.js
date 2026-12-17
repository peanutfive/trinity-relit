import {opticActions} from './binocular-strap.js';

// The reservoir and ranch yard use values 1–9. A change of room does not
// change the optical focus, so keep using the existing saved counter.
export const MOUNTAIN_FOCUS=Object.freeze({mountains:10,foothills:11});
const labels={mountains:'远山',foothills:'山麓'};
const ridges=new Set(['southern_foothills','ranch_foothills','tower_eastern_foothills']);
export const isRidge=room=>ridges.has(room);
const flats=new Set(['highway_eastern_desert','southern_dirt_road']);
function targets(room){
  return ridges.has(room)?['mountains','foothills']:flats.has(room)?['mountains']:[];
}
const ready=s=>s.carrying('binoculars')||s.wearing('binoculars');

export function mountainOpticsCommand(s,noun,held){
  if(held!=='binoculars'||!targets(s.room).includes(noun)||!ready(s))return null;
  return 'look at '+noun+' through binoculars';
}

export function parseMountainOptics(s,input){
  if(!ridges.has(s.room)&&!flats.has(s.room))return null;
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
  if(!targets(s.room).includes(cmd.noun)){
    return present?"You can't see any foothills here.\n\n这里看不到山麓。":"Those things aren't here.\n\n那两样东西都不在这里。";
  }
  return present?null:"You can't see any binoculars here.\n\n这里看不到望远镜。";
}

export function mountainOpticsEvents(room){
  const views=targets(room).map(target=>({
    id:room+'_optics_'+target,match:{verb:['mountain_focus'],noun:[target]},
    when:s=>s.has('binoculars')||s.inRoom('binoculars'),
    act(s,eng){
      if(!ready(s)){
        eng.print("You'd have to be holding the pair of binoculars to do that.\n\n得先把那副望远镜拿在手里，才能这么做。");
        return;
      }
      const name=labels[target],focus=MOUNTAIN_FOCUS[target];
      const changed=s.cnt('binoculars_shore_target')!==focus||s.hasFlag('binoculars_focused_on_roadrunner');
      s.setCnt('binoculars_shore_target',focus);
      s.clearFlag('binoculars_focused_on_roadrunner');
      const en=changed?'You focus the binoculars on the '+target+'. ':'';
      const cn=changed?'你把望远镜对准'+name+'，调好焦距。':'';
      eng.print(en+'Peering closely, you can see that the '+target+' are barren and featureless.\n\n'+cn+'仔细望去，'+name+'一片荒芜，看不出有什么特别之处。');
    },text:'',
  }));
  return views.length?[...opticActions,...views]:views;
}
