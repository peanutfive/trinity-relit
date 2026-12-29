import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {caseHit,caseLensHit,caseCamera} from '../tower-case-view.js';
import {caseChoices} from '../tower-case.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';

test('木箱随站位缩放，点中实际锁、箱盖或红宝石；天光页与背景不作物件',async()=>{
  for(const x of [152,174,204,214,266]){
    const {left,top,scale}=caseCamera(x,'box');
    const hit=(u,v,options,focus='box')=>caseHit({x:left+scale*u,y:top+scale*v},x,focus,options);
    assert.equal(hit(117,76,{gem:true}),'case-lock');
    assert.equal(hit(161,38,{gem:true}),'case-ruby');
    assert.equal(hit(161,38,{replace:true}),'case-replace');
    assert.equal(hit(161,38,{}),'case-open');
    assert.equal(hit(10,5,{gem:true}),undefined);
    assert.equal(hit(117,142,{gem:true}),undefined);
    assert.equal(hit(131,65,{gem:true},'ruby'),'case-take');
    assert.equal(hit(131,65,{gem:false},'ruby'),undefined);
    assert.equal(hit(131,35,{trial:true},'lock'),'case-pull');
    assert.equal(hit(131,70,{trial:true},'lock'),'case-try-item');
    assert.equal(hit(131,70,{},'lock'),'case-touch');
  }
  const {state:s}=await atTower();
  s.dead=true;
  assert.deepEqual(caseChoices(s,'examine box'),[]);
});

test('举镜时只能转向看得见的目标，不从镜中取物，也不能点空盖看宝石',()=>{
  const lens={from:'base_of_tower',target:'box',focusAt:[185,164],zoom:7};
  assert.equal(caseLensHit({x:224,y:154},lens,true),'case-lens-lock');
  assert.equal(caseLensHit({x:275,y:111},lens,true),'case-lens-ruby');
  for(const v of [lens,{...lens,target:'padlock'},null]){
    assert.equal(caseLensHit({x:275,y:111},v,false),undefined);
  }
  assert.equal(caseLensHit({x:275,y:111},{...lens,from:'tower_roadside_shed'},true),undefined);
});

test('红宝石近景和现场共享观察记录，拿走后空盖可放回，不重复计分',async()=>{
  const game=await atTower(),s=game.state;
  const score=s.score;
  const spot=kind=>getHotspots(s).find(o=>o.kind===kind);
  const examine=caseChoices(s,'examine box').find(o=>o.id==='case-ruby');
  const gem=spot('tower_ruby');
  assert.equal(examine.observe,gem.id);
  assert.equal(keyboardInteraction(s,gem).command,examine.command);
  await game.processInput(examine.command);
  const [pick]=caseChoices(s,'examine ruby');
  assert.equal(pick.approach,gem.kind);
  const cmd=keyboardInteraction(s,gem,{observed:new Set([gem.id])});
  assert.equal(cmd.command,pick.command);
  assert.match(cmd.hint,/拿起红宝石/);
  await game.processInput(pick.command);
  assert.equal(s.score,score+1);
  assert.ok(!spot('tower_ruby'));
  assert.deepEqual(caseChoices(s,'examine ruby'),[]);
  const replace=caseChoices(s,'examine box','ruby').find(o=>o.id==='case-replace');
  assert.equal(replace.approach,'ruby_box_lid');
  await game.processInput(replace.command);assert.ok(spot('tower_ruby'));
  await game.processInput(pick.command);assert.equal(s.score,score+1);
});

test('读回喙中物仍可开口索回或伸手取回，两者用时和落点不同',async()=>{
  for(const id of ['ruby','bandage']){
    const g=await atTower();
    const s=g.state;
    if(id==='ruby')await g.processInput('take ruby');
    else s.take('bandage');
    const find=(state,heldItem)=>getHotspots(state,{heldItem}).find(o=>o.kind==='companion_bird');
    const bird=find(s,id);
    const decision=(state,o,heldItem)=>keyboardInteraction(state,o,{heldItem}).command;
    const show=decision(s,bird.alternate,id);
    assert.equal(show,'show '+id+' to roadrunner');
    assert.equal(decision(s,bird,id),'give '+id+' to roadrunner');
    const turn=s.turns;
    await g.processInput(show);
    assert.ok(s.carrying(id));assert.equal(s.turns,turn+1);
    await g.processInput(decision(s,bird,id));
    assert.equal(s.itemAt(id),'roadrunner_beak');
    const entry=g.serialize();
    for(const ask of [false,true]){
      const game=await restore(entry),state=game.state;
      const now=find(state,null);
      assert.equal(find(state,'binoculars').alternate,undefined);
      const input=decision(state,ask?now.alternate:now);
      assert.equal(input,ask?'ask roadrunner for '+id:'take '+id+' from roadrunner');
      await game.processInput(input);
      assert.equal(state.turns,turn+(ask?2:3));
      assert.equal(state.itemAt(id),ask?'base_of_tower':'inventory');
      const empty=find(state,null);
      if(id==='bandage'){
        assert.equal(empty.alternate.id,'fetch:lid');
        assert.equal(decision(state,empty.alternate),'roadrunner, take ruby');
      }else assert.equal(empty.alternate,undefined);
    }
  }
});
