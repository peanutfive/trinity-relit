import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {dialBox,dialPoint,markAt,inspectDial,stepMark,confirmMark} from '../dial-inspection.js';
import {vertexShadowView} from '../islet-shadow.js';
import {wabeClue} from '../wabe-exploration.js';
import {arborLetters} from '../arbor-light-state.js';
import {readingInscription} from '../arbor-light-art.js';
import {installCarriedGnomon} from './vertex-install-fixture.mjs';

test('七处刻度的绘制位置和点按范围相合，盘心与盘外不会误转',()=>{
  for(const flipped of [false,true])for(const bottom of [115,155,211,288,322]){
    const box=dialBox(bottom,flipped);
    assert.ok(box.y+box.radius<bottom);
    assert.equal(markAt(box,box),0);
    assert.equal(markAt(box,{x:0,y:0}),null);
    for(let i=0;i<7;i++){
      const offset=dialPoint(i,.77*box.radius,flipped);
      if(i===1)assert.equal(offset.x<0,flipped);
      assert.equal(markAt(box,{x:box.x+offset.x,y:box.y+offset.y}),i+1);
    }
  }
});
test('有指针才能精调。预选、撤销均不走时，确认才交给原有转环事件',async()=>{
  const e=createPrologueSession();
  await e.transitionChapter({to:'wabe',roomCandidates:['vertex']});
  const s=e.state;
  assert.equal(inspectDial(s,'examine ring'),null);
  s.take('gnomon');
  await installCarriedGnomon(e);
  assert.equal(inspectDial(s,'look'),null);
  await e.processInput('push lever');
  for(let i=1;i<=7;i++){
    const before=s.serialize(),view=inspectDial(s,'examine sundial');
    assert.equal(confirmMark(view),null);
    view.selection=i;
    assert.equal(stepMark(view,1),i%7+1);
    assert.equal(stepMark(view,-1),(i+5)%7+1);
    view.selection=0;
    assert.equal(confirmMark(view),null);
    assert.deepEqual(s.serialize(),before);
    view.selection=i;
    const command=confirmMark(view);
    await e.processInput(command);
    assert.equal(s.turns,before.turns+1);
    assert.equal(vertexShadowView(s).symbol,i);
    assert.equal(inspectDial(s,command).selection,0);
    assert.equal(vertexShadowView(s).leverUp,false);
  }
  await e.processInput('unscrew gnomon');
  assert.equal(inspectDial(s,'examine shadow'),null);
});

test('查过雕塑才会看清铭文，同侧折返不翻转。异侧下坡可看出变化，暗处不泄露物品',async()=>{
  const e=createPrologueSession();
  await e.transitionChapter({to:'wabe',roomCandidates:['vertex']});
  const s=e.state,observed=new Set();
  const clue=()=>wabeClue(s,observed);
  const play=async(...steps)=>{for(const step of steps)await e.processInput(step);};
  s.take('gnomon');
  await play('put gnomon in hole','d');
  assert.doesNotMatch(clue(),/棚架/);
  observed.add('vertex:threads-mismatch');
  assert.match(clue(),/棚架/);
  await play('s','se','w');
  const first=arborLetters(false),reverse=arborLetters(true);
  assert.equal(readingInscription(s,first),false);
  await play('examine sculpture');
  assert.ok(readingInscription(s,first));
  await play('n','u');
  assert.match(clue(),/摸索/);
  assert.doesNotMatch(clue(),/银|斧/);
  await play('n','d');
  assert.equal(s.flipped,false);assert.ok(readingInscription(s,first));
  await play('n','u','s','d');
  assert.equal(s.flipped,true);
  assert.ok(!readingInscription(s,first)&&readingInscription(s,reverse));
  assert.match(clue(),/随身/);
  await play('e','nw','n');
  assert.match(clue(),/螺孔/);
});
