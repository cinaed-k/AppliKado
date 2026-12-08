import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {motionFrames,motionTiming,installMotion} from '../src/motion.mjs';
test('motion preserves resting state and uses only opacity and transforms',()=>{
 for(const kind of ['intro','photo','reveal','stagger','bar','column'])for(const compact of [false,true]){
  const frames=motionFrames(kind,compact);assert.equal(frames.length,2);assert.ok(frames.every(f=>Object.keys(f).every(k=>['transform','opacity'].includes(k))));assert.match(frames[1].transform,/\(0\)|\(1\)/);if('opacity' in frames[1])assert.equal(frames[1].opacity,1);
 }
 assert.notEqual(motionFrames('intro',true)[0].transform,motionFrames('intro',false)[0].transform);
});
test('unsupported browser leaves all content available',()=>{assert.doesNotThrow(()=>installMotion({querySelector:()=>({})},{})());});
test('motion loaded independently from application startup in both builds',()=>{
 const online=readFileSync(new URL('../online/build.mjs',import.meta.url),'utf8'),offline=readFileSync(new URL('../src/render.mjs',import.meta.url),'utf8');assert.match(online,/"push","motion"/);assert.match(online,/src="src\/motion\.mjs"/);assert.match(offline,/src="motion\.mjs"/);
});

test('20.2 entrance timing is slower, bounded and holds initial keyframe during delay',()=>{
 for(const kind of ['intro','photo','reveal','stagger','bar','column']){
  const desktop=motionTiming(kind,4,false), mobile=motionTiming(kind,4,true);
  assert.ok(desktop.duration>=900);assert.ok(desktop.duration<=1250);
  assert.ok(mobile.duration>=650);assert.ok(mobile.duration<desktop.duration);
  assert.equal(desktop.fill,'backwards');assert.equal(mobile.fill,'backwards');
  assert.ok(motionTiming(kind,100,false).delay<=525);
 }
 assert.ok(motionTiming('intro',3).delay>motionTiming('intro',1).delay);
 assert.ok(motionTiming('stagger',3).delay>motionTiming('stagger',1).delay);
});
