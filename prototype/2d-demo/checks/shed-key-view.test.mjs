import test from 'node:test';
import assert from 'node:assert/strict';
import {shelterKeyHit,shelterChoicePages} from '../shed-optics-art.js';

// Points in the 480×288 canvas, where pointer input enters the renderer.
const frames=[
  {age:0,tip:[228,95],shaft:[227,97],bow:[225,100],rim:[224,102],wood:[214,91]},
  {age:.26,tip:[212,94],shaft:[211,97],bow:[209,101],rim:[207,103],wood:[197,88]},
  {age:.52,tip:[169,81],shaft:[167,85],bow:[163,91],rim:[162,95],wood:[147,84]},
];
const hit=([x,y],age)=>shelterKeyHit({x,y},age);

test('钥匙柄和环随镜位移动，指尖近触有效，邻近箱板和空镜片保持独立',()=>{
  for(const {age,tip,shaft,bow,rim,wood} of frames){
    for(const point of [tip,shaft,bow,rim,[rim[0],rim[1]+2]])assert.ok(hit(point,age));
    for(const point of [wood,[bow[0]+9,bow[1]],[96,54],[0,0]])assert.equal(hit(point,age),false);
  }
  assert.equal(hit(frames[0].bow,.52),false);
  assert.equal(hit(frames[2].bow,0),false);
});

test('关闭动效或聚焦结束后，命中同一把静止的钥匙',()=>{
  for(const age of [.52,2,Infinity]){
    assert.ok(hit(frames[2].tip,age));
    assert.ok(hit(frames[2].bow,age));
    assert.equal(hit(frames[1].bow,age),false);
    assert.equal(hit(frames[2].wood,age),false);
  }
});

test('镜头停在锁和走鹃上，得分和口袋响动不拆页，陌生事件保留原页',()=>{
  const view=['技术员','钢钥匙','走鹃伸长脖子','[你得了3分]'];
  assert.deepEqual(shelterChoicePages(view),[view[0],view.slice(1).join('　')]);
  const detail=['[透过双筒望远镜看去]','锁上的钢钥匙','你感觉到石龙子在口袋里活动。'];
  assert.deepEqual(shelterChoicePages(detail),[detail.join('　')]);
  for(const lines of [[...view,'入口有人'],[...view,'走鹃伸长脖子'.repeat(20)],['走鹃伸长脖子']])
    assert.deepEqual(shelterChoicePages(lines),lines);
});
