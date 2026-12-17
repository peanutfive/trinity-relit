import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {deckChoices,parseDeckSteps,drawRampDetail,wipePose} from '../deck-steps.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {ranchDoorDetailNoun,drawRanchDoorDetail} from '../ranch-door-inspection.js';
import {desertClockView} from '../desert-clock.js';

async function arrive(){
  const g=await atTower();
  for(const cmd of ['take ruby','run se','run se','run e','s','se','nw','w'])await g.processInput(cmd);
  assert.equal(g.state.room,'front_deck');
  return g;
}
async function play(g,cmd,room='front_deck'){
  const s=g.state,turn=s.turns,seconds=desertClockView(s).seconds,score=s.score;
  const rows=[];g.ui.text=line=>rows.push(line);
  await g.processInput(cmd);
  assert.equal(s.room,room,cmd);
  assert.equal(s.turns,turn+1,cmd);
  assert.equal(desertClockView(s).seconds,seconds+15,cmd);
  assert.equal(s.score,score,cmd);
  return rows.join(' ');
}
const doorFlag=side=>'front_deck_'+side+'_door_open';
const plate={naturalWidth:960,naturalHeight:576};
function canvas(){
  const images=[];
  const ctx=new Proxy({drawImage:(img,...args)=>images.push(args)},{get:(o,k)=>o[k]??(()=>{})});
  return {ctx,images};
}

for(const side of ['left','right']){
  test('平台 '+side+' 门，门后与门底近景、敲门和穿门分开，独立保存开合',async()=>{
    const g=await arrive(),s=g.state;
    const opposite=doorFlag(side==='left'?'right':'left'),other=s.hasFlag(opposite);
    const label=side+' door',choices=deckChoices(s,'look through '+label);
    assert.deepEqual(choices.map(o=>o.id),['behind','under','knock'].map(id=>side+'-'+id));
    for(const opened of [false,true]){
      if(opened)await play(g,'open '+label);
      const f=await restore(g.serialize());
      assert.equal(f.state.hasFlag(doorFlag(side)),opened);
      for(const {command} of choices){
        const text=await play(f,command);
        if(command.startsWith('knock'))assert.match(text,opened?/already open/:/no answer/);
        else{
          const behind=command.startsWith('look behind');
          assert.match(text,behind?(opened?/Little can be seen/:/door is closed/):new RegExp('under the '+label));
          const noun=ranchDoorDetailNoun(f.state,command);
          assert.equal(noun,label);
          const {ctx,images}=canvas();
          assert.ok(drawRanchDoorDetail(ctx,()=>plate,f.state,noun,false,!behind,125,behind));
          assert.equal(images.length,opened?2:1);
          if(opened)assert.deepEqual(images[0],images[1]);
        }
        assert.equal(f.state.hasFlag(opposite),other);
        assert.equal(f.state.hasFlag(doorFlag(side)),opened);
      }
      assert.match(await play(f,side==='left'?'看左门后面':'看右门后面'),opened?/Little can be seen/:/door is closed/);
    }
  });
}

test('右门写字处仍可点击，擦鞋仅擦两下，不开门、不改物品、不挪动站位',async()=>{
  const g=await arrive(),s=g.state;
  for(const open of [false,true]){
    if(open)await play(g,'open right door');
    assert.equal(pointerTarget(getHotspots(s),{x:open?109:101,y:open?53:57}).id,'front_deck:writing');
    for(const face of ['up','left']){
      assert.equal(nearbyTarget(getHotspots(s),{x:132,y:76,face}).id,'front_deck:writing');
    }
    assert.match(await play(g,'read right door'),/PLEASE WIPE FEET/);
    const inventory=s.inventoryList();
    const wipe=deckChoices(s,'read right door').find(c=>c.id==='deck-wipe');
    assert.match(await play(g,wipe.command),/Cleaning your foot/);
    assert.deepEqual(s.inventoryList(),inventory);
    assert.equal(s.hasFlag(doorFlag('right')),open);
  }
  assert.equal(wipePose(-1),null);
  assert.ok(wipePose(.24).walk>0&&wipePose(.72).walk<0);
  assert.equal(wipePose(.96),null);
});

test('顺坡观察和真正下坡有不同结果，原有上下和东西路线互通',async()=>{
  const g=await arrive();
  const s=g.state;
  const [under,ramp]=deckChoices(s,'examine deck');
  assert.match(await play(g,under.command),/under the deck/);
  assert.match(await play(g,ramp.command),/front yard/);
  for(const {command} of deckChoices(s,ramp.command)){
    assert.match(await play(g,command),/Little can be seen/);
    const {ctx,images}=canvas();
    drawRampDetail(ctx,plate,command,198,true);
    assert.equal(images.length,1);
    assert.ok(images[0][4]>198);
  }
  assert.match(await play(g,'enter ramp'),/impossible/);
  for(const [down,up] of [['jump off deck','u'],['walk down the ramp','w'],['下坡','u'],['e','w']]){
    const next=await restore(g.serialize());
    assert.match(await play(next,down,'front_yard'),/descend the ramp/);
    assert.equal(parseDeckSteps(next.state,'look under deck'),null);
    assert.deepEqual(deckChoices(next.state,'examine deck'),[]);
    assert.match(await play(next,up),/ascend the ramp/);
  }
});
