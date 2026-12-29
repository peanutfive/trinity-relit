import test from 'node:test';
import assert from 'node:assert/strict';
import {drawExchangeItem,drawRoadrunner} from '../roadrunner-art.js';
import {rubyExchange,sampleExchange} from '../roadrunner-exchange.js';

const beak='roadrunner_beak';
// Player and companion feet from the road and pack route exports.
const scenes={
  tower_roadside_shed:[368,156,325,161],
  tower_far_south_highway:[236,237,206,237],
  tower_south_highway:[99,238,69,238],
};
const names={paperback:'book',slip:'bookmark'};
const snap=(room,itemLoc)=>{
  const [x,y,bx,by]=scenes[room];
  const hotspots=[{kind:'companion_bird',x:bx,y:by}];
  for(const id of Object.keys(itemLoc))
    if(itemLoc[id]===room)hotspots.push({kind:id,itemId:id,x:x-14,y:y+6,drawAt:[x-14,y+6]});
  return {room,chapter:'desert',itemLoc,flags:['paperback_open'],visual:{player:{x,y},hotspots}};
};
function visible(frame,id,floor=false){
  return Number(frame.bird.beakItem===id)+frame.props.filter(p=>p.itemId===id).length+
    Number(floor&&!frame.hiddenItems.includes(id));
}

test('三处路肩的手、喙只交接同一件书或纸；请求放下时一直落到真实地面',()=>{
  for(const room of Object.keys(scenes))for(const [id,noun] of Object.entries(names)){
    const held=snap(room,{[id]:'inventory'}),carried=snap(room,{[id]:beak}),ground=snap(room,{[id]:room});
    for(const [from,to,cmd] of [[held,carried,'give '+noun+' to roadrunner'],[carried,held,'take '+noun+' from roadrunner']]){
      const motion=rubyExchange(from,to,cmd);
      assert.ok(motion,room+' '+cmd);
      for(const dt of [-.06,.04])assert.equal(visible(sampleExchange(motion,motion.contact+dt),id),1);
      assert.equal(rubyExchange(from,from,cmd),null,'拒绝不能冒出道具');
    }
    const drop=rubyExchange(carried,ground,'ask roadrunner for '+noun);
    assert.ok(drop);
    for(const dt of [-.1,0,.19,.38])assert.equal(visible(sampleExchange(drop,drop.contact+dt),id,true),1);
    const prop=sampleExchange(drop,drop.contact+.38).props[0];
    assert.deepEqual([prop.x,prop.y],ground.visual.hotspots[1].drawAt);
    const end=sampleExchange(drop,drop.duration);
    assert.equal(visible(end,id,true),1);assert.equal(end.props.length,0);
  }
});

test('喙中书和实物钢钥匙交换时，先放下旧物再接新物',()=>{
  const room='tower_roadside_shed';
  for(const [old,id,noun] of [['key_padlock','slip','bookmark'],['paperback','key_padlock','steel key']]){
    const motion=rubyExchange(snap(room,{[old]:beak,[id]:'inventory'}),
      snap(room,{[old]:room,[id]:beak}),'give '+noun+' to roadrunner');
    const release=motion.prefix[0].contact;
    for(const t of [release-.03,release+.13,release+.41,motion.contact-.04,motion.contact+.04]){
      const f=sampleExchange(motion,t);
      assert.equal(visible(f,old,true),1);
      if(t>release)assert.notEqual(f.bird.beakItem,old);
    }
    assert.equal(sampleExchange(motion,motion.contact+.04).bird.beakItem,id);
  }
});

test('走、跑、俯喙与落地沿用同一张封面、摊页或夹页；书内不会多画一张夹页',()=>{
  const drawn=[],resolve=src=>({src});
  const ctx=new Proxy({globalAlpha:1},{get(o,key){
    if(key==='drawImage')return (img,...args)=>drawn.push({src:img.src,args});
    return key in o?o[key]:()=>{};
  }});
  for(const [id,open,file] of [['slip',false,'verse-card'],['paperback',false,'paperback'],['paperback',true,'paperback-open']]){
    const match=()=>drawn.filter(p=>p.src.includes('desert-shack-'));
    for(const pose of ['idle','run','hop','offer','gesture']){
      drawn.length=0;
      drawRoadrunner(ctx,{x:50,y:50,pose,bend:1,stride:3,beakItem:id,bookOpen:open,facing:'left'},.6,false,resolve);
      assert.equal(match().length,1);
      assert.ok(match()[0].src.endsWith(file+'-v1.png'));
    }
    drawn.length=0;
    drawExchangeItem(ctx,{itemId:id,x:60,y:68,groundY:68,fall:1,bookOpen:open},resolve);
    assert.ok(match()[0].src.endsWith(file+'-v1.png'));
    assert.deepEqual(match()[0].args,id==='slip'?[-4,-5,8,5]:open?[-10,-9,16,9]:[-5.5,-9,11,9]);
  }
});
