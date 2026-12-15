import assert from 'node:assert/strict';
import test from 'node:test';
globalThis.Image=class{complete=true;naturalWidth=1280;set src(value){this.url=value;}};
const {drawNorthBankWindmill}=await import('../north-bank-art.js');
const {drawRanchMotion,ranchMotion}=await import('../ranch-art.js');
function recorded(draw){
  const calls=[];
  draw(new Proxy({},{get:(_,key)=>(...args)=>calls.push([key,...args])}));
  return calls;
}
function state(flags=[]){
  return {room:'north_reservoir',chapter:'ranch',turns:1,flags,counters:{},
    itemLoc:{binoculars:'worn'},visual:{effects:true,player:{x:409,y:158}}};
}
const imageOf=calls=>calls.find(([key])=>key==='drawImage')?.[1].url;

test('北岸上同一座风车保持轮叶和塔脚的落位，塌台的缺口在普通远景也随存档恢复',()=>{
  const whole=recorded(c=>drawNorthBankWindmill(c,state()));
  const broken=recorded(c=>drawNorthBankWindmill(c,state(['binoculars_broken'])));
  assert.ok(imageOf(whole).endsWith('/ranch-reservoir-under_windmill-v1.png'));
  assert.ok(imageOf(broken).endsWith('/ranch-reservoir-under_windmill-damaged-v1.png'));
  assert.notDeepEqual(whole.filter(v=>v[0]==='lineTo'),broken.filter(v=>v[0]==='lineTo'));
  for(const calls of [whole,broken]){
    assert.deepEqual(calls.filter(v=>v[0]==='translate'),[['translate',452,163],['translate',-282,-164]]);
    assert.equal(calls.filter(v=>v[0]==='arc').length,16);
    assert.ok(calls.findIndex(v=>v[0]==='clip')<calls.findIndex(v=>v[0]==='drawImage'));
  }
  for(const [flags,expected] of [[[],imageOf(whole)],[['binoculars_broken'],imageOf(broken)]]){
    const south=recorded(c=>drawNorthBankWindmill(c,{room:'south_reservoir',flags}));
    assert.equal(imageOf(south),expected);
    assert.ok(south.some(v=>v[0]==='translate'&&v[1]===409&&v[2]===123));
  }
  assert.deepEqual(recorded(c=>drawNorthBankWindmill(c,state(),'reservoir')),[]);
});

test('从池面游到池沿、再到南岸，同一焦距依序取各自眼前水面',()=>{
  const stops=[['reservoir',[168,125]],['edge_reservoir',[154,69]],['south_reservoir',[153,53]]];
  for(const [room,center] of stops){
    const before={...state(),room,counters:{binoculars_shore_target:1}};
    const after={...before,turns:2};
    const motion=ranchMotion(before,after,'look at reservoir through binoculars');
    const begin=recorded(c=>drawRanchMotion(c,motion,0));
    assert.ok(imageOf(begin).endsWith('/ranch-reservoir-'+room+'-v1.png'));
    assert.deepEqual(motion.focusAt,center);
    assert.deepEqual(begin,recorded(c=>drawRanchMotion(c,motion,1)));
    if(room!=='south_reservoir'){
      const other={...after,counters:{binoculars_shore_target:2}};
      assert.equal(ranchMotion(before,other,'look at windmill through binoculars'),null);
    }
  }
});

test('北岸实景镜头随木台状态、目标和上次焦距变化，已有焦距和关闭动态均直接呈现终帧',()=>{
  for(const flags of [[],['binoculars_broken']]){
    for(const [target,focus] of [['reservoir',1],['windmill',2]]){
      const before=state(flags);
      const after={...before,turns:2,counters:{binoculars_shore_target:focus}};
      const command='look at '+target+' through binoculars';
      const m=ranchMotion(before,after,command);
      const first=recorded(c=>drawRanchMotion(c,m,0)),last=recorded(c=>drawRanchMotion(c,m,1));
      const file=target==='reservoir'?'north_reservoir':flags.length?'under_windmill-damaged':'under_windmill';
      assert.ok(imageOf(last).endsWith('/ranch-reservoir-'+file+'-v1.png'));
      assert.notDeepEqual(first,last);
      const repeated=ranchMotion({...before,counters:after.counters},after,command);
      assert.deepEqual(recorded(c=>drawRanchMotion(c,repeated,0)),last);
      const still=ranchMotion(before,{...after,visual:{...after.visual,effects:false}},command);
      assert.deepEqual(recorded(c=>drawRanchMotion(c,still,0)),last);
      assert.equal(ranchMotion(before,{...after,itemLoc:{binoculars:'pocket'}},command),null);
      assert.equal(ranchMotion(before,after,'examine '+target),null);
    }
  }
});

test('塔脚下可以分别看清梯档、风轮和水面，换景仍可爬上木台',()=>{
  const targets=[['reservoir',1,[99,134]],['windmill',2,[282,49]],['ladder',12,[273,120]]];
  for(const flags of [[],['binoculars_broken']]){
    const before={...state(flags),room:'under_windmill'};
    for(const [target,focus,center] of targets){
      const command='look at '+target+' through binoculars';
      const after={...before,turns:2,counters:{binoculars_shore_target:focus}};
      const m=ranchMotion(before,after,command);
      const first=recorded(c=>drawRanchMotion(c,m,0)),last=recorded(c=>drawRanchMotion(c,m,1));
      assert.deepEqual(m.focusAt,center);
      assert.ok(imageOf(first).endsWith('under_windmill'+(flags.length?'-damaged':'')+'-v1.png'));
      const z=first.find(([key])=>key==='scale')[1],[x,y]=center;
      assert.ok(x-146/z>=0 && x+146/z<=480 && y-94/z>=0 && y+88/z<=288);
      assert.deepEqual(recorded(c=>drawRanchMotion(c,ranchMotion({...before,counters:after.counters},after,command),0)),last);
      const still={...after,visual:{...after.visual,effects:false}};
      assert.deepEqual(recorded(c=>drawRanchMotion(c,ranchMotion(before,still,command),0)),last);
      assert.equal(ranchMotion(before,{...after,itemLoc:{binoculars:'pocket'}},command),null);
      assert.equal(ranchMotion(before,{...after,counters:{}},command),null);
    }
    assert.equal(ranchMotion(before,{...before,room:'windmill'},'up').kind,'ladder');
    const bank=state(flags);
    assert.equal(ranchMotion(bank,{...bank,turns:2,counters:{binoculars_shore_target:12}},'look at ladder through binoculars'),null);
  }
});
