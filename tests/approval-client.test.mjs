import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {beepProfile,approvalClientScript} from '../lib/approval-client.mjs';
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
