import test from 'node:test';
import assert from 'node:assert/strict';
import {bookmarkDetailHit,drawBookmarkDetail} from '../bookmark-art.js';

function painted(options){
  const labels=[],transform={};
  const gradient=()=>({addColorStop(){}});
  const ctx=new Proxy({globalAlpha:1,createLinearGradient:gradient,createRadialGradient:gradient,
    translate(x,y){transform.at??=[x,y];},scale(x,y){transform.scale??=[x,y];},
    rotate(r){transform.angle??=r;},fillText(value){labels.push(value);},
  },{get:(obj,key)=>key in obj?obj[key]:()=>{}});
  drawBookmarkDetail(ctx,options);
  const hit=(x,y)=>{
    const [cx,cy]=transform.at,[sx,sy]=transform.scale,r=transform.angle;
    return bookmarkDetailHit({
      x:cx+x*sx*Math.cos(r)-y*sy*Math.sin(r),
      y:cy+x*sx*Math.sin(r)+y*sy*Math.cos(r),
    },options);
  };
  return {labels,hit};
}

test('初看只有诗行和已经能翻动的纸角可点，图例仅在背面显示',()=>{
  for(const face of ['card','poem','diagram']){
    const front=painted({face,age:Infinity,legend:'sample',canSeeBack:false});
    assert.equal(front.hit(-18,-6),'poem');assert.equal(front.hit(56,12),null);
    assert.deepEqual(front.labels,[]);
  }
  const card=painted({face:'card',age:Infinity,canSeeBack:true,legend:'sample'});
  assert.equal(card.hit(56,12),'diagram');assert.equal(card.hit(-15,-3),'poem');
  assert.equal(card.hit(75,31),null); // empty space past the turned corner
  assert.equal(card.hit(-70,25),null); // blank paper
  assert.deepEqual(card.labels,[]);
  const back=painted({face:'diagram',age:Infinity,canSeeBack:true,legend:'sample'});
  assert.deepEqual(back.labels,['sample']);
  assert.equal(back.hit(-56,12),'poem');assert.equal(back.hit(0,5),'diagram');
});

test('翻面的纸角随实际绘图变换移动，侧缘经过的瞬间不会误触',()=>{
  for(const [face,fromFace] of [['diagram','card'],['poem','diagram']]){
    for(const age of [0,.12,.23,.34,1]){
      const view=painted({face,fromFace,age,canSeeBack:true});
      if(age===.23){
        assert.equal(view.hit(0,0),null);assert.equal(view.hit(56,12),null);
      }else{
        const lookingBack=(face==='diagram')===(age>.23);
        assert.equal(view.hit(-10,0),lookingBack?'diagram':'poem');
        assert.equal(view.hit(lookingBack?-56:56,12),lookingBack?'poem':'diagram');
      }
    }
  }
});

test('上、下对白与场景空白保持可用，关闭动效时可直接点到两个纸面',()=>{
  for(const above of [false,true]){
    const opts={face:'card',age:Infinity,above,canSeeBack:true};
    const y=above?216:73;
    assert.equal(bookmarkDetailHit({x:217,y},opts),'poem');
    assert.equal(bookmarkDetailHit({x:297,y:y+8},opts),'diagram');
    for(const p of [{x:240,y:above?73:216},{x:28,y},{x:459,y}]){
      assert.equal(bookmarkDetailHit(p,opts),null);
    }
    assert.equal(bookmarkDetailHit({x:183,y:y+10},{...opts,face:'diagram'}),'poem');
  }
});
