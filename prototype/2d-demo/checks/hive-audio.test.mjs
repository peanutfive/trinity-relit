import test from 'node:test';
import assert from 'node:assert/strict';
import {createAudio} from '../audio.js';

function parameter(){
  return {value:0,setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}};
}
function node(){
  return {connect(dest){this.dest=dest;},disconnect(){this.dest=null;},
    start(){this.started=true;},stop(){this.stopped=true;}};
}
test('蜂鸣只在主动调用时经过环境声总线，暂停和静音立即截断，重开无旧声',async t=>{
  const sources=[],gains=[];
  class Context {
    sampleRate=8000;state='running';currentTime=0;destination=node();
    createBuffer(channels,length){
      const samples=Array.from({length:channels},()=>new Float32Array(length));
      return {length,getChannelData:i=>samples[i]};
    }
    createBufferSource(){const s=node();sources.push(s);return s;}
    createGain(){const gain={...node(),gain:parameter()};gains.push(gain);return gain;}
    createOscillator(){return {...node(),frequency:parameter()};}
    createBiquadFilter(){return {...node(),frequency:parameter(),Q:parameter()};}
    close(){this.state='closed';}
  }
  const old=Object.getOwnPropertyDescriptor(globalThis,'AudioContext');
  Object.defineProperty(globalThis,'AudioContext',{configurable:true,value:Context});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'AudioContext',old);else delete globalThis.AudioContext;});
  const a=createAudio();a.playHiveBuzz();assert.equal(sources.length,0);
  a.configure({enabled:true,interfaceVolume:0});await a.unlock();
  assert.equal(sources.length,1);assert.ok(sources[0].loop);
  a.playHiveBuzz();a.playHiveBuzz();assert.equal(sources.length,2);
  const buzz=sources.at(-1),data=buzz.buffer.getChannelData(0);
  assert.equal(buzz.dest,gains[1]);assert.ok(buzz.started&&!buzz.loop);
  assert.equal(data.length,7200);assert.equal(data[0],0);
  assert.ok(Math.abs(data.at(-1))<1e-6);
  assert.ok(data.some(v=>v>.15));assert.ok(data.every(v=>Math.abs(v)<1));
  buzz.onended();assert.equal(buzz.dest,null);
  for(const [off,on] of [
    [()=>a.setPaused(true),()=>a.setPaused(false)],
    [()=>a.configure({enabled:false}),()=>a.configure({enabled:true})],
    [()=>a.configure({master:0}),()=>a.configure({master:35})],
    [()=>a.configure({ambience:0}),()=>a.configure({ambience:25})],
  ]){
    a.playHiveBuzz();const active=sources.at(-1);
    assert.equal(active.buffer,buzz.buffer);
    off();assert.ok(active.stopped);assert.equal(active.dest,null);
    a.playHiveBuzz();assert.equal(sources.at(-1),active);
    on();assert.equal(sources.at(-1),active);
  }
  a.playHiveBuzz();const final=sources.at(-1);a.dispose();
  assert.ok(final.stopped);a.playHiveBuzz();assert.equal(sources.at(-1),final);
});
