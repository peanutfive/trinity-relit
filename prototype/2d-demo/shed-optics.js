import {roadrunnerView} from './roadrunner-story.js';

const focus=65; // 61–64 are the roads and instrument lines at the fork.
export const shelterView='look at shelter through binoculars';
export const sawCase='shelter_case_seen';
const bil=(en,cn)=>en+'\n\n'+cn;
const ready=s=>s.carrying('binoculars')||s.wearing('binoculars');
export function shelterLensCommand(s,noun,item){
  return s.room==='tower_roadside_shed'&&['shelter','entrance'].includes(noun)&&item==='binoculars'&&ready(s)?shelterView:null;
}
export function throughShelterLens(text){
  if(!text)return false;
  const t=text.replace(/\bthe /g,'').replace(/\bbunker\b/g,'shelter');
  return /^(?:(?:(?:look at|examine|observe) (?:shelter|entrance)|look in(?:side)? shelter) (?:through|with) (?:pair of )?binoculars|look through binoculars at (?:shelter|entrance)|(?:用|透过)(?:双筒)?望远镜(?:看|观察)(?:(?:覆土)?掩体(?:入口|里面)?|入口))$/.test(t);
}
export const shelterLensEvent={
  id:'shelter_binoculars',match:{verb:['shed_lens'],noun:['shelter']},text:'',
  act(s,e){
    if(!ready(s)){
      e.print(s.inRoom('binoculars')||s.inPocket('binoculars')?
        bil("You'd have to be holding the pair of binoculars to do that.",'得先把那副望远镜拿在手里，才能这么做。'):
        bil("You can't look through that.",'你没法透过它观察。'));
      return;
    }
    const refocus=s.cnt('binoculars_shore_target')!==focus||s.hasFlag('binoculars_focused_on_roadrunner');
    const first=!s.hasFlag(sawCase);
    s.setCnt('binoculars_shore_target',focus);s.clearFlag('binoculars_focused_on_roadrunner');
    const aim=refocus?'You focus the binoculars on the shelter. ':'';
    const cn=refocus?'你把望远镜对准掩体，调好焦距。':'';
    e.print(bil(aim+'The inside of the shelter is only about twenty feet square. Every inch is crowded with technicians, tending racks filled with electrical equipment. One technician is hunched over a stool, clutching a microphone. The tension in his grasp is reflected on every face.',
      cn+'掩体里面长宽各约二十英尺，挤满了照看一架架电气设备的技术员。其中一人弓着背坐在凳子上，紧攥着麦克风。每张脸上都写着同样的紧张。'));
    const chest=first?'As your eyes take in the maze of equipment, you notice a long wooden box, similar to the one you saw under the tower.':"There's a long wooden box lying across the floor.";
    const box=first?'目光扫过密密麻麻的设备，你注意到一只长木箱，跟塔下那只很像。':'地上横放着一只长木箱。';
    const empty=s.hasFlag('shelter_key_delivered')||s.itemAt('key_padlock');
    e.print(empty?bil(chest,box):bil(chest+' A steel key is visible in its open padlock.',box+'敞开的挂锁上插着一把钢钥匙。'));
    if(roadrunnerView(s).visible)e.print(bil('The roadrunner cranes its neck and peers into the shelter, its sharp eyes keen with interest.',
      '走鹃伸长脖子朝掩体里张望，锐利的双眼透着浓厚的兴趣。'));
    if(first){
      s.setFlag(sawCase);s.addScore(3);
      e.print(bil('[Your score just went up by 3 points. The total is now '+s.score+' out of 100.]','[你得了3分，现在共'+s.score+'分，满分100分。]'));
    }
  },
};
