import test from 'node:test';
import assert from 'node:assert/strict';
import {ranchClue,sandForecast,needsSprint} from '../ranch-exploration.js';

const shed='tower_roadside_shed',fork='tower_far_south_highway',road='tower_south_highway';
function clue(room,left,loc='inventory',watch='worn'){
  return ranchClue({room,turns:124-left,counters:{desert_clock_arrival_turn:0},
    itemLoc:{watch,key_padlock:loc},chapter:'desert',hasFlag:()=>false});
}

test('钢钥匙北返按整段计算，岔口到塔南仍有两程',()=>{
  assert.match(clue(shed,27),/四段.*只能到塔南公路/);
  assert.match(clue(shed,19),/只能到南部公路岔口/);
  assert.match(clue(fork,17,'pocket'),/三段.*只能到塔南公路/);
  assert.match(clue(road,7),/两段.*时间都不够/);
  assert.match(clue(fork,29),/只能到塔南。/);
  assert.match(clue(road,20),/每段都得赶路/);
  assert.doesNotMatch(clue(road,30),/每段都得赶路|只能到/);
  assert.match(clue('south_of_tower',10),/一段.*每段都得赶路/);
});
test('没捡到钥匙不预告返塔，未戴表不推测余时',()=>{
  assert.doesNotMatch(clue(shed,27,shed),/四段|只能到/);
  assert.doesNotMatch(clue(fork,17,null),/三段|只能到/);
  assert.doesNotMatch(clue(shed,27,'pocket','inventory'),/只能到|赶路|来不及/);
  assert.match(clue(road,7,'pocket','inventory'),/两段/);
});

test('持钥匙北返仅预报当前一程，移走表、南行或时限不足不预报抵达',()=>{
  const s={chapter:'desert',room:shed,turns:94,counters:{desert_clock_arrival_turn:0},
    itemLoc:{watch:'worn',key_padlock:'inventory'}};
  const exit={dir:'n',target:fork,walkTurns:20};
  assert.equal(sandForecast(s,exit,false,false),'跑至 05:24:45');
  assert.ok(needsSprint(s,exit));
  s.room=fork;s.turns+=10;s.itemLoc.key_padlock='pocket';
  assert.equal(sandForecast(s,{...exit,target:road},false,true),'长按跑至 05:27:15');
  assert.doesNotMatch(sandForecast(s,{...exit,dir:'s',target:shed},true,true),/跑至/);
  s.room=road;s.turns+=10;exit.target='south_of_tower';
  assert.equal(sandForecast(s,exit,false,true),'长按跑至 05:29:45');
  s.turns++;
  assert.equal(sandForecast(s,exit,false,true),'赶路也来不及');
  s.turns--;s.itemLoc.watch='inventory';
  assert.equal(sandForecast(s,exit,false,false),'');
  s.itemLoc.watch='worn';s.itemLoc.key_padlock=shed;
  assert.doesNotMatch(sandForecast(s,exit,true,false),/跑至/);
});
