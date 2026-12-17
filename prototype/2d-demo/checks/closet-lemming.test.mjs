import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {closetView} from '../ranch-closet-story.js';
import {cageView} from '../cottage-cage.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {getHotspots} from '../interaction-catalog.js';
import {ranchMotion,closetAnimalPose,closetSidestep} from '../ranch-art.js';
import {createNarrativeDirector} from '../narrative.js';

async function deck({lit=true,animal='lemming'}={}){
  const game=createPrologueSession();
  await game.transitionChapter({to:'ranch',roomCandidates:['front_yard']});
  const s=game.state;
  for(const f of ['roadrunner_entered_white_door','roadrunner_at_your_side','cottage_magpie_escaped',
    'cottage_cage_scored','tundra_lemming_rules','cottage_cage_rules'])s.setFlag(f);
  if(lit)s.take('splinter');
  s.take('cage');if(animal)s.placeItem(animal,'cage');
  if(animal==='lemming')s.setFlag('cage_has_lemming');
  await game.processInput('w');await game.processInput('open right door');
  return game;
}
async function act(g,input,cost=1){
  const lines=[],t=g.state.turns;
  g.ui.text=g.ui.system=text=>lines.push(text);
  await g.processInput(input);
  assert.equal(g.state.turns-t,cost,input);
  return lines.join(' ');
}
async function entering(g){
  assert.match(await act(g,'nw'),/sees the rattlesnake and begins to tremble/);
  assert.match(await act(g,'n'),/covers its face with its paws/);
  await act(g,'close door');
}
async function reload(g){
  await g.deserialize(structuredClone(g.serialize()));
  return g.state;
}
function view(g){
  return {...g.state.serialize(),visual:{effects:true,player:{x:236,y:168,face:'up'},hotspots:getHotspots(g.state)}};
}
test('闭笼旅鼠随行时才有反应，警告读档接续，关门挡蛇不重复得分',async()=>{
  const g=await deck();await entering(g);
  assert.match(await act(g,'look in cage'),/a lemming in the birdcage/);
  assert.match(await act(g,'listen to lemming'),/chatters nervously/);
  assert.match(await act(g,'take lemming'),/closed/);
  await act(g,'drop cage');
  for(const reaction of [/squeak of terror/,/shivers with fear/,/covers its face/]){
    const s=await reload(g),score=s.score;
    assert.match(await act(g,'open door'),reaction);
    assert.equal(closetView(s).snake,'atDoor');
    await act(g,'close door');
    assert.equal(s.score,score);assert.equal(s.itemAt('lemming'),'cage');
  }
  for(const animal of [null,'dead_lemming','lemming']){
    const other=await deck({animal});
    if(animal==='lemming')await act(other,'drop cage');
    assert.doesNotMatch(await act(other,'nw'),/begins to tremble/);
    await act(other,'n');await act(other,'close door');
    if(animal!=='lemming')await act(other,'open cage');
    assert.match(await act(other,'open door'),/about to strike/);
    assert.equal(other.state.hasFlag('ranch_snake_gone'),false);
  }
});
test('暗处只有声音，亮处可见唯一旅鼠，笼子可在地上；南返后走鹃跟上且危机不重演',async()=>{
  for(const lit of [true,false])for(const carried of [true,false]){
    const g=await deck({lit});await entering(g);
    if(!carried)await act(g,'drop cage');
    const score=g.state.score,release=await act(g,'open cage');
    assert.match(release,lit?/plops to the floor/:/scratching around in the darkness/);
    const loose=await reload(g);
    assert.equal(cageView(loose).lemming,false);
    assert.equal(loose.itemAt('lemming'),'closet');
    assert.equal(getHotspots(loose).filter(o=>o.itemId==='lemming').length,lit?1:0);
    if(!lit)assert.match(await act(g,'look in cage',0),/too dark/);
    const departure=await act(g,'open door');
    assert.match(departure,/scrambles through the open closet door/);
    assert.match(departure,/went up by 3 points/);
    assert.equal(loose.itemAt('lemming'),'destroyed');assert.equal(loose.score,score+3);
    for(const cmd of ['s','w','e','n','close door','open door','s']){
      const s=await reload(g);
      assert.doesNotMatch(await act(g,cmd),/about to strike|strikes your ankle|hasty retreat|went up/);
      assert.equal(s.score,score+3);assert.equal(s.dead,false);
      assert.equal(closetView(s).snake,'absent');
      assert.equal(roadrunnerView(s).visible,s.room!=='closet');
    }
    assert.match(await act(g,'examine snake',0),/isn't here anymore/);
    assert.equal(g.state.itemAt('cage'),carried?'inventory':'closet');
  }
});
test('捧起一拍后旅鼠挣脱；及时放回并关笼可继续携带，笼门未关会再次落地',async()=>{
  for(const next of ['open door','close cage','look in cage','wait']){
    const g=await deck();await entering(g);
    await act(g,'open cage');await act(g,'take lemming');
    const s=await reload(g);
    if(next==='open door'||next==='wait'){
      assert.match(await act(g,next),/wiggles from your grasp/);
      assert.equal(s.itemAt('lemming'),next==='wait'?'closet':'destroyed');
    }else{
      await act(g,'put lemming in cage');
      assert.equal(cageView(s).lemming,true);
      await act(g,next);
      assert.equal(s.itemAt('lemming'),next==='close cage'?'cage':'closet');
    }
  }
});
test('敞门时直接开笼来不及避蛇，事后蛇退去也不撤销咬伤',async()=>{
  for(const inner of [false,true]){
    const g=await deck();await act(g,'nw');if(inner)await act(g,'n');
    const score=g.state.score,result=await act(g,'open cage');
    assert.match(result,/cowers.*strikes your ankle/s);
    assert.equal(g.state.hasFlag('ranch_snake_bitten'),true);
    assert.equal(g.state.score,score+(inner?3:0));
    assert.equal(g.state.itemAt('lemming'),'destroyed');
    await reload(g);await g.processInput('wait');assert.equal(g.state.dead,true);
  }
});
test('离笼及门口演出保留角色、只绘制一次旅鼠；跳过、读档和关闭动效都不重放',async()=>{
  const g=await deck();await entering(g);
  for(const command of ['open cage','open door']){
    const before=view(g);await act(g,command);const after=view(g);
    const m=ranchMotion(before,after,command),d=createNarrativeDirector();
    const release=command==='open cage';
    assert.equal(m.kind,release?'closet_release':'closet_escape');
    d.onCommand(before,after,command);
    assert.equal(d.getState().hidePlayer,false);
    assert.equal(d.getState().hiddenKinds.includes('lemming'),release);
    if(release){
      const p=closetAnimalPose(m,1);
      assert.equal(p.mouse.x,m.end.x);assert.equal(p.mouse.y,m.end.y);
    }else{
      for(const t of [.4,.6,1.1,1.5]){
        const shift=closetSidestep(m,t);
        assert.ok(Math.abs(m.player.x+shift.offsetX-239)>14);
      }
      assert.equal(closetAnimalPose(m,.75).mouse,null);
      assert.ok(closetAnimalPose(m,1).snake.x<214);
    }
    d.skip();assert.equal(d.getState().busy,false);
    assert.equal(ranchMotion(after,after,command),null);
    after.visual.effects=false;assert.equal(ranchMotion(before,after,command),null);
  }
});
