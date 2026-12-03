import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {beepProfile,alarmProfile,approvalClientScript} from '../lib/approval-client.mjs';
test('beeps accelerate progressively without excessive gain',()=>{
 const a=beepProfile(30000),b=beepProfile(15000),c=beepProfile(0);
 assert.ok(a.interval>b.interval&&b.interval>c.interval);
 assert.ok(a.frequency<b.frequency&&b.frequency<c.frequency);
 assert.ok(a.gain<c.gain&&c.gain<=0.1);
 assert.deepEqual(beepProfile(-1),c);
 assert.deepEqual(beepProfile(40000),a);
});
test('client script compiles and exits without a login form',()=>{
 const script=new vm.Script(approvalClientScript);
 script.runInNewContext({document:{getElementById:()=>null}});
});

test('final alarm lasts five seconds, alternates pitch and bounds signal gain',()=>{const p=alarmProfile();assert.equal(p.delay,5000);assert.equal(p.tones.length,20);assert.ok(p.tones.every(t=>t.gain>.1&&t.gain<=.18&&t.offset+t.duration<=5));assert.notEqual(p.tones[0].frequency,p.tones[1].frequency);});
