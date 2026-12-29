import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {benchView,benchHit,paperProps,wireCurls} from '../workbench-detail.js';
import {benchChoices,benchTargets} from '../ranch-workbench.js';
import {canSelectNearby} from '../wabe-exploration.js';
import {keyboardInteraction} from '../interaction-context.js';

function safeTable(){
  const s=new GameState();s.room='assembly_room';s.chapter='ranch';
  s.setFlag('ranch_snake_gone');return s;
}
const screen=(view,x,y)=>({x:view.x+x*view.zoom,y:view.y+y*view.zoom});

test('第一眼可看台下和纸上的铁丝，在纸面近景只有折角能掀纸，边框之外不接收点击',()=>{
  const s=safeTable();
  const original=s.serialize();
  for(const free of [[0,288],[0,134],[0,91],[124,288]]){
    for(const cmd of ['examine workbench','examine paper']){
      const v=benchView(cmd,free);
      assert.ok(v.top>=free[0]&&v.top+v.height<=free[1]);
      assert.ok(v.left>=0&&v.left+v.width<=480);
      const ids=benchChoices(s,cmd).map(c=>c.id);
      const hit=(x,y)=>benchHit(v,paperProps(s),screen(v,x,y));
      assert.equal(hit(299,74),v.paper?'paper-edge':'bench-paper');
      assert.equal(hit(300,86),v.paper?undefined:'bench-under');
      assert.equal(hit(300,68),v.paper?undefined:'bench-paper');
      assert.ok(!hit(283,101));
      assert.ok(!hit(260,69));
      for(const [x,y] of wireCurls)assert.equal(hit(x,y),v.paper?undefined:'bench-debris');
      for(const p of [[300,74],[300,86],[283,69]])if(hit(...p))assert.ok(ids.includes(hit(...p)));
    }
  }
  assert.equal(benchView('look under paper',[0,288]),null);
  assert.deepEqual(s.serialize(),original);
});

test('纸上的每个物件按实际画点取回，重排和读回后仍指向正确收取动作',()=>{
  const s=safeTable();
  for(const [i,id] of ['cage','bandage','screwdriver','knife','watch','ruby'].entries()){
    s.placeItem(id,'assembly_paper');s.setCnt('paper_order_'+id,i+1);
    const props=paperProps(s);
    assert.equal(props.length,i+1);
    const restored=GameState.deserialize(s.serialize());
    assert.deepEqual(paperProps(restored),props);
    for(const cmd of ['examine workbench','examine paper']){
      const v=benchView(cmd,[0,137]);
      for(const prop of props){
        const actual=benchHit(v,props,screen(v,prop.x,prop.y-2));
        assert.equal(actual,'bench-take-'+prop.id);
        assert.ok(benchChoices(s,cmd).some(choice=>choice.id===actual));
      }
    }
  }
});
test('响尾蛇未消失时保持原有紧急操作，安全后可切换目标，拿着笼子能辨明放置意图',()=>{
  const s=safeTable();s.clearFlag('ranch_snake_gone');
  assert.equal(canSelectNearby(s),false);
  s.setFlag('ranch_snake_gone');s.take('cage');
  assert.ok(canSelectNearby(s));
  for(const t of benchTargets(s,'cage').slice(0,2)){
    const decision=keyboardInteraction(s,t,{heldItem:'cage'});
    assert.match(decision.hint,/放到(纸|台)上/);
    assert.match(decision.command,/^put cage on /);
  }
});
