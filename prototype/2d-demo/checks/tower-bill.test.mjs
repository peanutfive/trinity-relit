import assert from 'node:assert/strict';
import test from 'node:test';
import {atTower,restore} from './desert-road-fixture.mjs';
import {SCENES} from '../scene-manifest.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {rememberCompanionDrops,settleAfterExchange,TOWER_BOX} from '../roadrunner-layout.js';
import {TOWER_RUBY_BOX} from '../roadrunner-story.js';
import {rubyExchange,sampleExchange} from '../roadrunner-exchange.js';
import {desertClockView} from '../desert-clock.js';
import {caseChoices} from '../tower-case.js';

const room='base_of_tower',scene=SCENES[room],order='roadrunner, take ruby';
const player={x:184,y:196,face:'up'};
const item=(s,id)=>getHotspots(s).find(o=>o.itemId===id);
const bird=s=>getHotspots(s).find(o=>o.kind==='companion_bird');
const interaction=(s,o)=>keyboardInteraction(s,o).command;
const view=(s,p=player)=>({...s.serialize(),visual:{player:p,hotspots:getHotspots(s)}});

async function run(g,command,ticks=1,points=0){
  const s=g.state,before=s.turns,score=s.score,clock=desertClockView(s).seconds,lines=[];
  g.ui.text=t=>lines.push(t);
  await g.processInput(command);
  assert.equal(s.room,room);
  assert.equal(s.turns-before,ticks);
  assert.equal(s.score-score,points);
  assert.equal(desertClockView(s).seconds-clock,ticks*15);
  return lines.join(' ');
}

test('箱盖上的红宝石，口头索要与指给它看都只引来歪头，叫它去取才离开箱盖',async()=>{
  const g=await atTower(),s=g.state;
  const [grip,point,call]=caseChoices(s,'examine ruby');
  assert.equal(grip.command,'take ruby');
  assert.equal(call.command,order);
  assert.equal(interaction(s,bird(s).alternate),order);
  assert.match(await run(g,'向走鹃索要红宝石',0),/glances at the ruby/);
  const before=view(s);
  assert.match(await run(g,point.command),/glances at the ruby/);
  assert.equal(s.itemAt('ruby'),TOWER_RUBY_BOX);
  const signal=rubyExchange(before,view(s),point.command);
  const f=sampleExchange(signal,.47);
  assert.equal(f.props.length,0);
  assert.equal(f.bird.beakItem,null);
  assert.equal(f.hero.face,'right');
  assert.match(await run(g,'走鹃，叼取红宝石',0),/nods brightly/);
  assert.equal(s.itemAt('ruby'),room);
  const saved=await restore(g.serialize());
  await run(saved,'take ruby',1,1);
  assert.ok(saved.state.carrying('ruby'));
  await run(saved,'put ruby on box');
  await run(saved,order,0);
  await run(saved,'take ruby');
  await run(saved,'put ruby on box');
  await run(saved,'take all');
});

test('走鹃两侧跳上箱盖，喙与地面只交接一次，侧身不改变脚点',async()=>{
  for(const p of [player,{x:204,y:181,face:'left'}]){
    const g=await atTower(),s=g.state;
    s.take('bandage');await run(g,'give bandage to roadrunner');
    const before=view(s,p);
    await run(g,order,0);
    rememberCompanionDrops(before,s,scene);
    settleAfterExchange(before,s,scene,p,getHotspots(s));
    const after=view(s,p),m=rubyExchange(before,after,order);
    assert.equal(rubyExchange(before,{...after,visual:{...after.visual,effects:false}},order),null);
    assert.equal(m.mode,'fetch');
    const [release,hop]=m.prefix;
    assert.equal(release.id,'bandage');
    assert.ok(release.end<=hop.launch);
    const up=sampleExchange(m,(hop.launch+hop.rim)/2);
    assert.ok(up.bird.y<TOWER_BOX.gem[1]);
    assert.equal(up.bird.beakItem,null);
    assert.equal(up.props.filter(o=>o.itemId==='ruby').length,1);
    const down=sampleExchange(m,(hop.returnJump+hop.end)/2);
    assert.equal(down.bird.beakItem,'ruby');
    for(let t=0;t<m.duration;t+=.025){
      const frame=sampleExchange(m,t);
      const count=frame.props.filter(o=>o.itemId==='ruby').length+Number(frame.bird.beakItem==='ruby');
      assert.ok(frame.hiddenItems.includes('ruby'));
      assert.equal(count,1);
      if(t>hop.rim&&t<hop.returnJump){
        const hero=p.x+(frame.hero?.offsetX??0);
        assert.ok(Math.abs(hero-frame.bird.x)>20);
        assert.ok(Math.abs(hero-TOWER_BOX.gem[0])>17);
      }
    }
    const done=sampleExchange(m,m.duration);
    assert.ok(done.done&&!done.hero&&!done.bird.beakItem);
    assert.equal(done.hiddenItems.length,0);
    assert.deepEqual(before.visual.player,after.visual.player);
    const list=['ruby','bandage'].map(id=>item(s,id));
    assert.ok(Math.hypot(list[0].x-list[1].x,list[0].y-list[1].y)>16);
    for(const first of ['ruby','bandage']){
      const other=first==='ruby'?'bandage':'ruby',next=await restore(g.serialize()),now=next.state;
      await run(next,interaction(now,item(now,first)),1,Number(first==='ruby'));
      const left=item(now,other);
      assert.ok(!left.alternate);
      assert.equal(left.x,item(s,other).x);
      assert.equal(interaction(now,left),'take '+other);
      await run(next,interaction(now,left),1,Number(other==='ruby'));
    }
    const text=await run(g,interaction(s,list[0].alternate),1,1);
    assert.match(text,/The bandage: Taken\.[\s\S]*The ruby: Taken\.[\s\S]*The box:/);
    await run(g,'drop ruby');
    assert.ok(!item(s,'ruby').delivered);
  }
});
