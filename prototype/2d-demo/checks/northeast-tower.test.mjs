import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';

test('塔东北以西南地平线上的塔为地标，两条山脚路线与西北荒地均可按来路折回',async()=>{
  const game=createPrologueSession(),lines=[];
  game.ui.text=line=>lines.push(line);
  const base='base_of_tower',east='ne_of_tower',north='north_of_tower',foot='tower_eastern_foothills',sand='tower_eastern_desert';
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  const s=game.state;s.setFlag('river_ferry_crossed');setShadowSymbol(s,7);s.wear('watch');
  async function go(command,room,turns=1){
    const before=game.state.turns;lines.length=0;
    await game.processInput(command);
    assert.equal(game.state.room,room,command);assert.equal(game.state.turns-before,turns,command);
    assert.ok(!game.state.dead);return lines.join('\n');
  }
  await go('enter door','shack');await go('w','tower_platform');
  await go('d','tower_landing');await go('d',base);await go('ne',east,20);
  const onPlain=game.serialize();
  assert.match(await go('向西南看',east),/see the tower/);
  assert.match(await go('look south',east),/see the desert/);
  assert.match(await go('examine foothills',east,0),/see any foothills/);
  for(const [out,there,back,cost] of [['w',north,'e',20],['sw',base,'ne',20],
    ['n',foot,'s',30],['ne',foot,'sw',30],['nw',sand,'se',30]]){
    await game.deserialize(onPlain);
    await go(out,there,20);
    await game.deserialize(game.serialize());
    await go(back,east,cost);
    assert.equal(roadrunnerView(game.state).birdRoom,east);
  }
});
