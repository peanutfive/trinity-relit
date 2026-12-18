import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go,restore,retrieveGlasses} from './desert-road-fixture.mjs';
import {canRunRanchDirection} from '../ranch-running.js';
import {desertClockView} from '../desert-clock.js';

const base='base_of_tower',n='north_of_tower',ne='ne_of_tower',e='east_of_tower',se='shallow_crater',
  s='south_of_tower',sw='sw_of_tower',w='west_of_tower',nw='nw_of_tower',road='tower_nw_road';
const pairs=[
  [base,'n',n,'s'],[base,'ne',ne,'sw'],[base,'e',e,'w'],[base,'nw',nw,'se'],
  [s,'ne',e,'sw'],[s,'e',se,'w'],[s,'w',sw,'e'],[s,'nw',w,'se'],
  [w,'n',nw,'s'],[w,'ne',n,'sw'],[se,'n',e,'s'],[e,'nw',n,'se'],
  [e,'n',ne,'s'],[ne,'w',n,'e'],[n,'w',nw,'e'],
  [nw,'nw',road,'se'],[road,'nw','tower_outer_road','se'],
];

test('塔周与西北公路 17 对固定道路两向都能快跑，步行仍为二十拍',async()=>{
  const tower=(await atTower()).serialize();
  const saves=new Map([[base,tower]]);
  for(const [dir,room] of Object.entries({n,ne,e,se,s,sw,w,nw})){
    const game=await restore(tower);
    await go(game,'run '+dir,room,10);
    saves.set(room,game.serialize());
  }
  for(const [from,dir,to,back] of pairs){
    for(const running of [true,false]){
      const game=await restore(saves.get(from));
      const travel=async(dir,to)=>{
        assert.equal(canRunRanchDirection(game.state,game.currentRoom(),dir),true,from+' '+dir);
        await go(game,(running?'run ':'')+dir,to,running?10:20);
      };
      await travel(dir,to);
      if(running)saves.set(to,game.serialize());
      await travel(back,from);
    }
  }
});

test('水库取镜后从浅坑向西走到塔南再回塔脚，旧档西路仍回沙地',async()=>{
  const g=await retrieveGlasses();
  for(const cmd of ['nw','n','run w','run nw'])await g.processInput(cmd);
  assert.equal(g.state.room,se);
  const save=g.serialize(),start=desertClockView(g.state).seconds;
  const fresh=await restore(save);
  await fresh.processInput('向西跑');
  assert.equal(fresh.state.room,s);
  await fresh.processInput('run n');
  assert.equal(fresh.state.room,base);
  assert.equal(desertClockView(fresh.state).seconds-start,300);
  assert.ok(fresh.state.carrying('binoculars'));
  delete save.state.counters.crater_west_route;
  const old=await restore(save);
  assert.equal(canRunRanchDirection(old.state,old.currentRoom(),'w'),false);
  await old.processInput('w');
  assert.equal(old.state.room,'desert_5');
  assert.equal(desertClockView(old.state).seconds-start,15);
});
