import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';

test('荒地走到山麓与折返各耗三十回合，试探陡坡、察看和攀爬各用原版耗时',async()=>{
  const game=createPrologueSession(),lines=[];
  game.ui.text=text=>lines.push(text);
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  const s=game.state;s.setFlag('river_ferry_crossed');setShadowSymbol(s,7);s.wear('watch');
  async function act(cmd,room,spent){
    lines.length=0;const before=game.state.turns;
    await game.processInput(cmd);
    assert.equal(game.state.room,room,cmd);assert.equal(game.state.turns-before,spent,cmd);
    assert.ok(!game.state.dead,cmd);
    return lines.join('\n');
  }
  const foot='tower_eastern_foothills',flat='tower_eastern_desert';
  await act('enter door','shack',1);await act('w','tower_platform',1);
  await act('d','tower_landing',1);await act('d','base_of_tower',1);
  await act('nw','nw_of_tower',20);await act('n',flat,20);
  assert.match(await act('e',foot,30),/trudge for several minutes/);
  assert.equal(roadrunnerView(game.state).birdRoom,foot);
  for(const dir of ['ne','e','se'])assert.match(await act(dir,foot,0),/too steep/);
  assert.match(await act('n',foot,0),/nothing but trackless desert/);
  await game.deserialize(game.serialize());
  assert.match(await act('nw',foot,0),/Nothing but trackless desert/);
  assert.match(await act('look east',foot,1),/see foothills/);
  assert.match(await act('朝北看',foot,1),/see the desert/);
  assert.match(await act('观察山麓',foot,1),/rugged and formidable/);
  assert.match(await act('climb foothills',foot,1),/too steep/);
  await act('w',flat,30);
  assert.equal(roadrunnerView(game.state).birdRoom,flat);
  assert.equal(game.state.cnt('eastern_desert_origin'),0);
});
