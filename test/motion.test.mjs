import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {motionFrames,installMotion} from '../src/motion.mjs';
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
