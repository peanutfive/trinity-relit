import test from 'node:test';
import assert from 'node:assert/strict';
import {rubyExchange,sampleExchange} from '../roadrunner-exchange.js';
import {drawRoadrunner,drawRoadrunnerRuby,drawExchangeItem} from '../roadrunner-art.js';
import {SCENES} from '../scene-manifest.js';
import {isSegmentWalkable} from '../world.js';
import {shackRouteCharacterScale} from '../shack-route-layout.js';

const room='south_reservoir',beak='roadrunner_beak';
const commands={give:'give ruby to roadrunner',drop:'ask roadrunner for ruby',take:'take ruby from roadrunner'};
const ground={id:'ranch:item:ruby',kind:'ruby',itemId:'ruby',x:222,y:152,drawAt:[231,162]};
function snap(ruby,turns,objects=[]){
  return {chapter:'ranch',room,turns,itemLoc:{ruby},visual:{effects:true,player:{x:252,y:157,face:'left'},
    hotspots:[{id:'companion:roadrunner',kind:'companion_bird',x:294,y:150,drawAt:[282,150]},...objects]}};
}
test('在塔脚两侧举起的道具对准掌心，抚摸时鸟靠近裤腿再回到原处',()=>{
  const player={x:127,y:163};
  for(const sign of [-1,1]){
    const bird={kind:'companion_bird',x:player.x+sign*27,y:player.y};
    const before={room:'base_of_tower',chapter:'desert',turns:286,itemLoc:{ruby:'inventory',bandage:'inventory'},
      visual:{player,hotspots:[bird]}};
    const after={...before,turns:287},scale=shackRouteCharacterScale(before.room,player.y);
    for(const id of ['ruby','bandage']){
      const motion=rubyExchange(before,after,'show '+id+' to roadrunner');
      const frame=sampleExchange(motion,.52);
      assert.equal(frame.props.length,1);assert.equal(frame.props[0].itemId,id);
      assert.equal(frame.props[0].x,player.x+sign*3.25*scale);
      assert.equal(frame.props[0].y,player.y-(sign<0?26.1:24.8)*scale);
      assert.equal(sampleExchange(motion,motion.duration).props.length,0);
      assert.equal(rubyExchange(before,{...after,visual:{...after.visual,effects:false}},'show '+id+' to roadrunner'),null);
    }
    const pet=rubyExchange(before,after,'pet roadrunner');
    assert.ok(Math.abs(pet.stand.x-player.x)>9);
    assert.equal(sampleExchange(pet,pet.duration).bird.x,bird.x);
  }
});
test('塔脚交接按旅客实际大小对齐左右手指和鸟喙，窄段可换到另一边',()=>{
  for(const [x,y,side,face] of [[62,173,1,'right'],[222,199,-1,'left'],[89,170,-1,'right']]){
    const before={room:'base_of_tower',chapter:'desert',itemLoc:{ruby:'inventory',shroud:'worn'},
      visual:{player:{x,y},hotspots:[{kind:'companion_bird',x:x+15*side,y}]}};
    const after={...before,itemLoc:{ruby:beak,shroud:'worn'}};
    for(const [a,b,cmd] of [[before,after,'give'],[after,before,'take']]){
      const m=rubyExchange(a,b,commands[cmd]);
      assert.equal(m.heroFace,face);
      const reach=12.65*shackRouteCharacterScale(before.room,y);
      assert.ok(Math.abs(Math.abs(m.hand.x-x-m.offsetX)-reach)<.1);
      assert.equal(Math.abs(m.stand.x-m.hand.x),11.5);
      const frame=sampleExchange(m,m.contact+(cmd==='take'?.03:-.03));
      assert.equal(frame.props.length,1);
      assert.ok(!frame.bird.carrying);
      assert.ok(Math.hypot(frame.ruby.x-m.hand.x,frame.ruby.y-m.hand.y)<.1);
      for(const leg of [m.approach,m.retreat])for(let n=1;n<leg.path.length;n++)
        assert.ok(isSegmentWalkable(SCENES.base_of_tower,leg.path[n-1],leg.path[n]));
    }
  }
});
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
const floorItem=(id,x,y)=>({kind:id,itemId:id,x,y});
function withCargo(locations,groundObjects=[],fetchCount=0){
  const state=snap(locations.ruby,11,groundObjects);
  state.itemLoc=locations;state.counters={runner_fetch_count:fetchCount};return state;
}
test('交换绷带前先放下旧宝石，手与喙交接后只带着绷带离开',()=>{
  const before=withCargo({ruby:beak,bandage:'inventory'});
  const after=withCargo({ruby:room,bandage:beak},[floorItem('ruby',230,164)]);
  const m=rubyExchange(before,after,'将布条喂给走鹃');
  const release=m.prefix[0].contact;
  assert.equal(m.id,'bandage');assert.equal(m.prefix.length,1);
  assert.equal(sampleExchange(m,release-.04).bird.beakItem,'ruby');
  const mid=sampleExchange(m,release+.12);
  assert.equal(mid.bird.beakItem,null);assert.ok(mid.hiddenItems.includes('ruby'));
  assert.equal(mid.props[0].itemId,'ruby');assert.ok(mid.props[0].y<164);
  assert.equal(sampleExchange(m,m.contact-.05).props[0].itemId,'bandage');
  assert.equal(sampleExchange(m,m.contact+.02).bird.beakItem,'bandage');
  const take=rubyExchange(after,withCargo({bandage:'inventory',ruby:room}),'从走鹃喙中拿回布条');
  assert.equal(sampleExchange(take,take.contact-.06).bird.beakItem,'bandage');
  assert.equal(sampleExchange(take,take.contact+.10).props[0].itemId,'bandage');
});
test('免费请走鹃取地面信用卡，绷带先落地、随后原处取卡并送到脚边',()=>{
  const source=floorItem('credit_card',195,161),delivery=floorItem('credit_card',243,165),bundle=floorItem('bandage',275,151);
  const before=withCargo({bandage:beak,credit_card:room},[source],3);
  const after=withCargo({bandage:room,credit_card:room},[delivery,bundle],4);
  const m=rubyExchange(before,after,'向走鹃索要信用卡');
  assert.equal(m.mode,'fetch');assert.deepEqual(m.prefix.map(s=>[s.id,s.pickup]),[['bandage',false],['credit_card',true]]);
  const [drop,pickup]=m.prefix;
  const waiting=sampleExchange(m,drop.contact-.01);
  assert.equal(waiting.bird.beakItem,'bandage');assert.deepEqual(waiting.hiddenItems.sort(),['bandage','credit_card']);
  assert.deepEqual([waiting.props[0].x,waiting.props[0].y],[source.x,source.y]);
  const landed=sampleExchange(m,drop.contact+.36);
  assert.deepEqual([landed.props[0].x,landed.props[0].y],[bundle.x,bundle.y]);
  const collecting=sampleExchange(m,pickup.contact+.01);
  assert.equal(collecting.bird.beakItem,'credit_card');assert.deepEqual(collecting.props,[]);
  assert.deepEqual(collecting.hiddenItems,['credit_card']);
  const final=sampleExchange(m,m.contact+.38);
  assert.equal(final.bird.beakItem,null);assert.deepEqual([final.props[0].x,final.props[0].y],[delivery.x,delivery.y]);
  assert.equal(final.props[0].itemId,'credit_card');
  assert.deepEqual(sampleExchange(m,m.duration).hiddenItems,[]);
  assert.equal(rubyExchange(before,{...after,counters:before.counters},'ask roadrunner for credit card'),null);
  assert.equal(rubyExchange(before,after,'向走鹃索要望远镜'),null);
});
test('针织物在俯喙、奔跑、手中和地面都取自同一件绷带原画；卡使用独立的浅色卡面与条纹',()=>{
  const calls=[],ctx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='globalAlpha'?t[k]:(...args)=>calls.push([k,...args]),
    set:(t,k,v)=>{t[k]=v;return true;}}),resolve=src=>({src,naturalWidth:1536,naturalHeight:512});
  for(const pose of ['idle','offer','run']){
    calls.length=0;
    drawRoadrunner(ctx,{x:12,y:20,pose,bend:1,beakItem:'bandage'},1,false,resolve);
    assert.ok(calls.some(([key,img,x])=>key==='drawImage'&&img.src.endsWith('cemetery-loose-items-v1.png')&&x===512));
  }
  calls.length=0;drawExchangeItem(ctx,floorItem('bandage',235,160),resolve);
  assert.ok(calls.some(([key,img,x])=>key==='drawImage'&&img.src.endsWith('cemetery-loose-items-v1.png')&&x===512));
  calls.length=0;drawExchangeItem(ctx,floorItem('credit_card',235,160),resolve);
  assert.ok(calls.filter(([key])=>key==='fillRect').length>=3);
});

test('手中宝石始终在掌心；展示时点头，指向它时先看，再抬头侧首',()=>{
  const before=snap('inventory',16),after=snap('inventory',17);
  before.itemLoc.bandage=beak;after.itemLoc.bandage=beak;
  for(const [cmd,mode,angle] of [['给走鹃看红宝石','show',1],['point at ruby','point',-1]]){
    const motion=rubyExchange(before,after,cmd);
    assert.equal(motion.mode,mode);
    const frame=sampleExchange(motion,mode==='show'?.53:.65);
    assert.ok(frame.bird.headTilt*angle>.25);
    assert.deepEqual([frame.bird.x,frame.bird.y],[282,150]);
    for(const t of [0,.36,.68,1.28]){
      const f=sampleExchange(motion,t);
      assert.equal(f.bird.beakItem,'bandage');assert.equal(f.props.length,1);
      assert.equal(f.props[0].itemId,'ruby');assert.equal(f.hero.action,'inspect');
      assert.equal(f.props[0].groundY,undefined);assert.ok(f.props[0].y<before.visual.player.y-20);
      assert.ok(f.props[0].x>before.visual.player.x&&f.props[0].x<before.visual.player.x+6);
    }
    assert.equal(rubyExchange(after,after,cmd),null);
    assert.equal(rubyExchange(before,snap(room,17,[ground]),cmd),null);
  }
});

test('展示绷带只在手上出现灰布，指向池中灰布时手中没有复制品，鸟喙仍叼原物',()=>{
  const before=snap(beak,20),after=snap(beak,21);
  before.room=after.room='bathroom';
  before.itemLoc.bandage=after.itemLoc.bandage='inventory';
  const show=rubyExchange(before,after,'给走鹃看绷带');
  const held=sampleExchange(show,.65);
  assert.deepEqual(held.props.map(p=>p.itemId),['bandage']);
  assert.equal(held.bird.beakItem,'ruby');assert.ok(held.bird.headTilt<-.25);
  assert.ok(!sampleExchange(show,show.duration).props.length);
  before.itemLoc.bandage=after.itemLoc.bandage='ranch_basin';
  const point=rubyExchange(before,after,'point at bandage');
  const seen=sampleExchange(point,.61);
  assert.equal(seen.bird.beakItem,'ruby');assert.deepEqual(seen.props,[]);
  assert.equal(seen.hero.face,'left');assert.equal(seen.bird.facing,'left');
  assert.equal(rubyExchange(before,before,'point at bandage'),null);
  assert.equal(rubyExchange(before,after,'show bandage to roadrunner'),null);
});

test('指向地面或喙里的宝石先有手势；口头命令只点头，两者均从真实坐标叼回',()=>{
  const origin=floorItem('ruby',208,163);
  for(const cmd of ['指向红宝石','走鹃，拿红宝石','roadrunner, take ruby']){
    const before=snap(room,5,[origin]),after=snap(room,cmd==='指向红宝石'?6:5,[ground]);
    before.counters={runner_fetch_count:1};after.counters={runner_fetch_count:2};
    const m=rubyExchange(before,after,cmd),first=sampleExchange(m,.20);
    assert.equal(m.mode,'fetch');assert.deepEqual([first.props[0].x,first.props[0].y],[208,163]);
    assert.equal(first.bird.beakItem,null);
    if(cmd==='指向红宝石'){
      assert.equal(first.hero.action,'pickup');assert.equal(first.hero.face,'left');
    }else{assert.equal(first.hero,null);assert.ok(first.bird.headTilt>.25);}
    assert.equal(sampleExchange(m,m.prefix[0].contact+.04).bird.beakItem,'ruby');
    assert.equal(sampleExchange(m,m.contact+.39).props[0].x,231);
  }
  const held=snap(beak,5),released=snap(room,6,[ground]);
  const m=rubyExchange(held,released,'point at ruby');
  assert.equal(m.mode,'drop');assert.equal(sampleExchange(m,.2).bird.beakItem,'ruby');
  assert.equal(sampleExchange(m,m.contact+.18).bird.beakItem,null);
  assert.equal(rubyExchange(held,held,'roadrunner, take ruby'),null);
});

test('抚摸时走鹃沿路靠近原来那条裤腿，蹭过再回到可见落点，不掉喙里的物品',()=>{
  const before=snap(beak,51),after=snap(beak,52);
  const m=rubyExchange(before,after,'摸摸走鹃');
  for(const leg of [m.approach,m.retreat]){
    for(let i=1;i<leg.path.length;i++)assert.ok(isSegmentWalkable(SCENES[room],leg.path[i-1],leg.path[i]));
  }
  const f=sampleExchange(m,m.arrive+.36);
  const sign=f.bird.facing==='left'?-1:1;
  assert.ok(Math.abs(f.bird.x+sign*5-before.visual.player.x)<3);
  assert.equal(f.bird.pose,'gesture');assert.equal(f.bird.beakItem,'ruby');assert.deepEqual(f.props,[]);
  const end=sampleExchange(m,m.duration);
  assert.deepEqual([end.bird.x,end.bird.y],[282,150]);assert.equal(end.hero,null);
  after.visual.hotspots=[];
  assert.equal(rubyExchange(before,after,'pet roadrunner'),null);
});

test('免费呼唤抬首张喙两次，保存载入、被拒绝与关闭动态不会重演',()=>{
  const before=snap('inventory',74),after=snap('inventory',74);
  before.counters={runner_call_count:8};after.counters={runner_call_count:9};
  const m=rubyExchange(before,after,'呼唤走鹃');
  for(const t of [.36,.61]){
    const f=sampleExchange(m,t);
    assert.ok(f.bird.headTilt<-.25&&f.bird.gape>.9);
    assert.equal(f.hero,null);assert.deepEqual(f.props,[]);
  }
  assert.equal(sampleExchange(m,.51).bird.gape,0);
  assert.equal(rubyExchange(after,after,'call roadrunner'),null);
  assert.equal(rubyExchange(before,after,'listen to roadrunner'),null);
  after.visual.effects=false;assert.equal(rubyExchange(before,after,'call roadrunner'),null);
});

test('应声时鸟脚和尾羽固定，头、下喙与衔物同转',()=>{
  const calls=[],resolve=src=>({src,naturalWidth:1536,naturalHeight:512});
  const ctx=new Proxy({globalAlpha:1},{get:(target,key)=>key==='globalAlpha'?target[key]:
    (...args)=>calls.push([key,...args]),set:(target,key,v)=>{target[key]=v;return true;}});
  drawRoadrunner(ctx,{x:10,y:20,pose:'gesture',facing:'right',headTilt:-.32,gape:1,beakItem:'ruby'},.4,false,resolve);
  const neck=calls.findIndex(([fn,a])=>fn==='rotate'&&a===-.32);
  const stamped=calls.map(([fn,img,x,y],i)=>({fn,img,x,y,i})).filter(c=>c.fn==='drawImage');
  assert.ok(stamped.find(c=>c.y===77&&c.i<neck));
  assert.ok(stamped.find(c=>c.x===123&&c.y===5&&c.i>neck));
  assert.equal(stamped.filter(c=>c.x===80&&c.y===588&&c.i>neck).length,1);
  assert.ok(calls.some(([fn],i)=>i>neck&&fn==='stroke'));
});

function basinFetchPair(withRuby,clothFirst){
  const room='bathroom';
  const basin='ranch_basin';
  const startBird={kind:'companion_bird',x:190,y:145};
  const endBird={kind:'companion_bird',x:249,y:122};
  const player={x:215,y:111,face:'up'};
  const before={room,chapter:'ranch',turns:138,
    itemLoc:{ruby:withRuby?beak:'inventory',bandage:basin,binoculars:basin},
    counters:{runner_fetch_count:2,basin_order_bandage:clothFirst?12:14,basin_order_binoculars:13},
    visual:{effects:true,player,hotspots:[startBird]}};
  const items=[endBird,floorItem('bandage',228,126)];
  if(withRuby)items.push(floorItem('ruby',188,138));
  const after={...before,itemLoc:{...before.itemLoc,ruby:withRuby?room:'inventory',bandage:room},
    counters:{...before.counters,runner_fetch_count:3},visual:{effects:true,player,hotspots:items}};
  return {before,after};
}

test('浴室取物从布条实际所在的瓷面起画，只在池沿衔起它；先放下喙中宝石，回到真实地板落点',()=>{
  for(const [withRuby,clothFirst,command] of [[true,true,'走鹃，拿绷带'],[false,false,'roadrunner, take bandage']]){
    const {before,after}=basinFetchPair(withRuby,clothFirst);
    const m=rubyExchange(before,after,command);
    assert.equal(m.mode,'fetch');assert.equal(m.inBasin,true);
    assert.deepEqual(m.prefix.map(s=>s.id),withRuby?['ruby','bandage']:['bandage']);
    const first=sampleExchange(m,0),hop=m.prefix.at(-1);
    assert.equal(first.bird.beakItem,withRuby?'ruby':null);
    assert.deepEqual(first.props.find(p=>p.itemId==='bandage'),
      {itemId:'bandage',x:clothFirst?197:201,y:81,width:11*.57,depthY:81.2});
    if(withRuby){
      const prior=m.prefix[0];assert.ok(prior.end<=hop.launch);
      assert.equal(sampleExchange(m,prior.contact+.18).props.filter(p=>p.itemId==='ruby').length,1);
    }
    for(const leg of [hop.approach,m.approach,m.retreat]){
      assert.ok(leg.path.every(p=>p.y>=96));
      for(let i=1;i<leg.path.length;i++)assert.ok(isSegmentWalkable(SCENES.bathroom,leg.path[i-1],leg.path[i]));
    }
    assert.equal(hop.approach.path.at(-1).x,hop.stand.x);
    assert.deepEqual(m.approach.path[0],hop.stand);
    for(const [time,cargo] of [[hop.launch+.23,null],[hop.returnJump+.21,'bandage']]){
      const f=sampleExchange(m,time);
      assert.equal(f.bird.pose,'basin_leap');assert.equal(f.bird.beakItem,cargo);
      assert.ok(f.bird.y<hop.perch.y);
      assert.equal(f.props.some(p=>p.itemId==='bandage'),!cargo);
    }
    const onRim=sampleExchange(m,hop.contact+.01);
    assert.equal(onRim.bird.pose,'offer');assert.ok(onRim.bird.bend>.95);
    assert.equal(onRim.bird.beakItem,'bandage');assert.ok(onRim.bird.x>=190&&onRim.bird.x<=208);
    const side=onRim.bird.facing==='left'?-1:1;
    assert.ok(Math.abs(onRim.bird.x+side*11.5-m.origin.x)<2.5);
    assert.ok(Math.abs(onRim.bird.y-3.3-(m.origin.y-2.5))<1);
    assert.deepEqual(sampleExchange(m,m.contact+.4).props[0],
      {itemId:'bandage',x:228,y:126,groundY:126,depthY:m.stand.y+.2});
  }
});

test('索要池中物、拒绝望远镜、读档或无动作时均不会让鸟凭空跳到池沿',()=>{
  const {before,after}=basinFetchPair(true,true);
  for(const cmd of ['bird, take the bandage','走鹃，叼取绷带'])
    assert.ok(rubyExchange(before,after,cmd).prefix.some(step=>step.basin));
  assert.equal(rubyExchange(before,after,'ask roadrunner for bandage'),null);
  assert.equal(rubyExchange(before,after,'roadrunner, take binoculars'),null);
  assert.equal(rubyExchange(before,before,'roadrunner, take bandage'),null);
  const absent={...before,visual:{...before.visual,hotspots:[]}};
  assert.equal(rubyExchange(absent,after,'roadrunner, take bandage'),null);
  after.visual.effects=false;
  assert.equal(rubyExchange(before,after,'roadrunner, take bandage'),null);
});

test('池沿、跨门与牧羊犬头顶的展翅帧只画实际衔取的物品',()=>{
  const calls=[],ctx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='globalAlpha'?t[k]:(...args)=>calls.push([k,...args]),
    set:(t,k,v)=>{t[k]=v;return true;}});
  const resolve=src=>({src,naturalWidth:1536,naturalHeight:512});
  for(const pose of ['basin_leap','flutter'])for(const cargo of [null,'bandage','ruby']){
    calls.length=0;drawRoadrunner(ctx,{pose,x:186,y:79,beakItem:cargo},.5,false,resolve);
    const stamps=calls.filter(([fn])=>fn==='drawImage');
    assert.ok(calls.some(([fn,mode])=>fn==='clip'&&mode==='evenodd'));
    assert.ok(stamps.some(([,img])=>img.src.endsWith('story-detail.png')));
    assert.equal(stamps.filter(([,img])=>img.src.endsWith('cemetery-loose-items-v1.png')).length,cargo==='bandage'?1:0);
    assert.equal(stamps.filter(([,img])=>img.src.endsWith('story-sprites-cutout.png')).length,cargo==='ruby'?1:0);
    assert.ok(!calls.some(([fn])=>fn==='ellipse'));
  }
});
