import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {drawHeldCage} from '../cottage-cage-layout.js';
import {lanternView} from '../lantern-story.js';
import {reservoirLanternLit} from '../ranch-story.js';
import {drawTravellingLamp,travellingLamp} from '../travel-lantern.js';

const lamp='lantern';
function outdoorState(charge,room='herb_garden'){
  return {chapter:'wabe',room,itemLoc:{lantern:'inventory'},
    flags:['lantern_on','lantern_switch_on'],counters:{lantern_charge:charge}};
}

// Observe the drawing origin, the local light pass and the prop independently.
function draw(state,held,face='right'){
  const player={x:140,y:160,face,walk:0};
  const light=[],props=[],cages=[];
  const ctx={globalAlpha:1,save(){},restore(){},scale(){},
    translate(x,y){this.origin=[x,y];},
    createRadialGradient(){return {addColorStop(){}};},
    fillRect(...rect){light.push({rect,alpha:this.globalAlpha});},
    drawImage(image,x,y,w,h){cages.push({image,x,y,w,h});},
  };
  drawTravellingLamp(ctx,state,player,held,1,0,(context,object)=>{
    props.push({kind:object.kind,at:context.origin});
  });
  if(held==='cage')drawHeldCage(ctx,state,player,0,false,
    src=>({src,naturalWidth:21,naturalHeight:23}));
  return {props,light,cages};
}

test('从药草园经冻原、河岸到塔下，日光中也能看见并关掉随身亮灯',()=>{
  for(const [chapter,room] of [['wabe','herb_garden'],['tundra','cliff_edge'],
    ['islet','sand_bar'],['desert','base_of_tower'],['ranch','south_reservoir']]){
    const state={...outdoorState(20),chapter,room};
    const view=travellingLamp(state,'cage');
    assert.equal(view.visible,true);assert.equal(view.selected,false);
    assert.equal(view.action,'turn off lantern');
    const {props,light}=draw(state,'cage');
    assert.equal(props[0].kind,lamp);
    assert.equal(light.length,1);
    assert.ok(light[0].rect[2]<60&&light[0].rect[3]<60,'照亮腰边一小片');
  }
});

test('开关、电量和可见亮度分别随实际回合变化，暂停耗电可存读',async()=>{
  const game=createPrologueSession();
  await game.transitionChapter({to:'wabe',roomCandidates:['cottage']});
  const s=game.state;
  s.take(lamp);s.setCnt('lantern_charge',11);
  await game.processInput('turn on lantern');
  const check=(strength,status)=>{
    const view=travellingLamp(s,lamp);
    assert.equal(view.strength,strength);assert.equal(view.status,status);
    assert.equal(draw(s,lamp).light[0]?.alpha??0,strength);
  };
  assert.equal(lanternView(s).remaining,10);check(1,'亮着');
  await game.processInput('examine lantern');check(.65,'光线微弱');
  await game.processInput(travellingLamp(s,lamp).action);
  assert.equal(travellingLamp(s,null),null);
  assert.equal(travellingLamp(s,lamp).action,'turn on lantern');
  assert.equal(draw(s,lamp).props.length,1);assert.equal(draw(s,lamp).light.length,0);
  await game.processInput('examine lantern');
  const restored=createPrologueSession();await restored.deserialize(game.serialize());
  assert.equal(lanternView(restored.state).remaining,9);
  assert.equal(travellingLamp(restored.state,lamp).status,'未点亮');
  await game.processInput('turn on lantern');
  while(lanternView(s).remaining>5)await game.processInput('examine lantern');
  check(.65,'光线微弱');
  await game.processInput('examine lantern');check(.35,'即将熄灭');
  for(let n=0;n<3;n++)await game.processInput('examine lantern');
  check(.35,'即将熄灭');
  await game.processInput('examine lantern');check(0,'电量耗尽');
  assert.equal(travellingLamp(s,lamp).action,'turn off lantern');
  assert.equal(draw(s,'cage').props.length,0);
  await restored.deserialize(game.serialize());
  assert.deepEqual(travellingLamp(restored.state,lamp),travellingLamp(s,lamp));
  await restored.processInput('turn off lantern');
  assert.equal(travellingLamp(restored.state,lamp).action,'turn on lantern');
  await restored.processInput('turn on lantern');
  assert.equal(travellingLamp(restored.state,lamp).lit,false);
});

test('地面、口袋或水中的灯不画在腰间；亮灯沉到水底仍提供水下照明',()=>{
  const state=outdoorState(4);
  for(const location of ['herb_garden','pocket','cupboard','destroyed']){
    state.itemLoc.lantern=location;
    assert.equal(travellingLamp(state,lamp),null);
    assert.deepEqual(draw(state,lamp).props,[]);
  }
  state.chapter='ranch';
  for(const room of ['reservoir','underwater']){
    state.room=room;
    for(const location of ['inventory','underwater','south_reservoir']){
      state.itemLoc.lantern=location;
      assert.equal(travellingLamp(state,lamp),null);
      assert.deepEqual(draw(state,lamp).light,[]);
      assert.equal(reservoirLanternLit(state),location!=='south_reservoir');
    }
  }
});

test('四个面向都将亮灯挂在活物笼另一侧；换手不会移动笼内旅鼠和口袋石龙子',()=>{
  const state=outdoorState(9);
  Object.assign(state.itemLoc,{cage:'inventory',lemming:'cage',skink:'pocket'});
  const original=structuredClone(state);
  for(const face of ['left','right','up','down']){
    const {props,cages}=draw(state,'cage',face);
    const cage=cages[0];
    assert.match(cage.image.src,/lemming-closed/);
    const x=props[0].at[0];
    assert.ok(x+4.5<cage.x||x-4.5>cage.x+cage.w);
    const selected=draw(state,lamp,face).props[0].at[0];
    assert.ok((selected-140)*(x-140)<0);
  }
  assert.deepEqual(state,original);
});
