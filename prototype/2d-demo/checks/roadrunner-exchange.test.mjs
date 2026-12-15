import test from 'node:test';
import assert from 'node:assert/strict';
import {rubyExchange,sampleExchange} from '../roadrunner-exchange.js';
import {drawRoadrunner,drawRoadrunnerRuby} from '../roadrunner-art.js';
import {SCENES} from '../scene-manifest.js';
import {isSegmentWalkable} from '../world.js';

const room='south_reservoir',beak='roadrunner_beak';
const commands={give:'give ruby to roadrunner',drop:'ask roadrunner for ruby',take:'take ruby from roadrunner'};
const ground={id:'ranch:item:ruby',kind:'ruby',itemId:'ruby',x:222,y:152,drawAt:[231,162]};
function snap(ruby,turns,objects=[]){
  return {chapter:'ranch',room,turns,itemLoc:{ruby},visual:{effects:true,player:{x:252,y:157,face:'left'},
    hotspots:[{id:'companion:roadrunner',kind:'companion_bird',x:294,y:150,drawAt:[282,150]},...objects]}};
}
for(const [mode,old,next] of [['give','inventory',beak],['take',beak,'inventory'],['drop',beak,room]]){
  test(mode+' 只使用实景脚点：靠近、转喙交接并回到原脚点；手、喙、地面各阶段宝石唯一',()=>{
    const before=snap(old,8),after=snap(next,mode==='drop'?8:9,mode==='drop'?[ground]:[]);
    const m=rubyExchange(before,after,commands[mode]);
    assert.equal(m.kind,'exchange');assert.equal(m.mode,mode);
    assert.deepEqual(m.approach.path[0],{x:282,y:150});
    for(const leg of [m.approach,m.retreat]){
      for(let i=1;i<leg.path.length;i++)assert.ok(isSegmentWalkable(SCENES[room],leg.path[i-1],leg.path[i]));
    }
    const initial=sampleExchange(m,0),beforeGrip=sampleExchange(m,m.contact-.05),afterGrip=sampleExchange(m,m.contact+.08);
    assert.equal(initial.bird.carrying,mode!=='give');
    assert.equal(beforeGrip.bird.carrying,mode!=='give');assert.equal(afterGrip.bird.carrying,mode==='give');
    for(const p of [beforeGrip,afterGrip]){
      assert.equal(Number(p.bird.carrying)+Number(Boolean(p.ruby)),1);
      if(mode!=='drop'){
        assert.equal(p.hero.action,'pickup');assert.ok(p.hero.actionProgress>.35);
        if(p.ruby){
          const side=p.bird.facing==='left'?-1:1;
          assert.ok(Math.hypot(p.ruby.x-(p.bird.x+11.5*side),p.ruby.y-(p.bird.y-3.3))<1);
        }
      }
    }
    const end=sampleExchange(m,m.duration);
    assert.ok(end.done);assert.deepEqual([end.bird.x,end.bird.y],[282,150]);assert.equal(end.hero,null);
    if(mode==='drop'){
      const air=sampleExchange(m,m.contact+.18);
      assert.ok(air.ruby.y<m.ground.y&&air.ruby.y>air.bird.y-12.5);
      assert.equal(air.hideGroundRuby,true);assert.equal(end.hideGroundRuby,false);
      const settled=sampleExchange(m,m.contact+.44);
      assert.deepEqual([settled.ruby.x,settled.ruby.y],[231,162]);
      assert.equal(end.ruby,null);
    }
  });
}
test('取不出、没有同场走鹃、丢失目标、重载及不播放动态时不会画交接',()=>{
  const before=snap(beak,6),unchanged=snap(beak,6),dropped=snap(room,6,[ground]);
  assert.equal(rubyExchange(before,unchanged,commands.drop),null);
  assert.equal(rubyExchange(before,snap(room,6),commands.drop),null);
  assert.equal(rubyExchange(before,{...dropped,room:'front_yard'},commands.drop),null);
  assert.equal(rubyExchange(before,dropped,'look'),null);
  const left={...before,visual:{...before.visual,hotspots:[]}};
  assert.equal(rubyExchange(left,dropped,commands.drop),null);
  dropped.visual.effects=false;assert.equal(rubyExchange(before,dropped,commands.drop),null);
});
test('从喙中松开的同一颗红宝石沿用原画游戏素材',()=>{
  const m=rubyExchange(snap(beak,8),snap(room,8,[ground]),commands.drop);
  for(const dt of [-.08,.16,.46]){
    const f=sampleExchange(m,m.contact+dt),painted=[];
    const ctx=new Proxy({globalAlpha:1},{get:(target,key)=>key==='globalAlpha'?target[key]:
      (...args)=>{if(key==='drawImage')painted.push(args);},set:(t,k,v)=>{t[k]=v;return true;}});
    drawRoadrunner(ctx,f.bird,1,false,src=>({src}));drawRoadrunnerRuby(ctx,f.ruby,src=>({src}));
    assert.equal(painted.filter(([img,x,y])=>img.src.endsWith('story-sprites-cutout.png')&&x===80&&y===588).length,1);
  }
});
test('南岸狭窄路肩上让开半步，手与喙同点，走鹃回到事后真实空地',()=>{
  const before=snap('inventory',261),after=snap(beak,262);
  before.visual.player={x:229,y:189,face:'left'};
  before.visual.hotspots=[{kind:'companion_bird',x:227,y:188}];
  after.visual.player=before.visual.player;
  after.visual.hotspots=[{kind:'companion_bird',x:250,y:215}];
  const m=rubyExchange(before,after,commands.give);
  assert.ok(m);assert.ok(Math.abs(m.offsetX)>0);assert.ok(Math.abs(m.offsetX)<=10);
  const f=sampleExchange(m,m.contact-.02),side=m.heroFace==='left'?-1:1;
  const heroFoot={x:229+f.hero.offsetX,y:189+f.hero.offsetY};
  assert.ok(isSegmentWalkable(SCENES[room],before.visual.player,heroFoot));
  assert.ok(Math.hypot(f.ruby.x-(heroFoot.x+side*11),f.ruby.y-(heroFoot.y-3))<.01);
  assert.ok(Math.hypot(f.ruby.x-(f.bird.x-side*11.5),f.ruby.y-(f.bird.y-3.3))<.5);
  const end=sampleExchange(m,m.duration);
  assert.equal(end.hero,null);assert.deepEqual([end.bird.x,end.bird.y],[250,215]);
});
