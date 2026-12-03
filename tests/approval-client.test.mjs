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

import {renderApprovalPage} from '../lib/approval-view.mjs';
test('login page keeps secure form and client hooks in both modes',()=>{for(const mode of ['request','pending']){const html=renderApprovalPage('<script>alert(1)</script>',401,mode);for(const id of ['approval-form','approval-status','approval-timer','approval-shell','approval-track','approval-ring','approval-button-label'])assert.ok(html.includes('id="'+id+'"'));assert.ok(html.includes('method="post" action="/__zapproval/'+(mode==='pending'?'poll':'request')+'"'));assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>alert(1)</script>'));assert.ok(!html.includes('approval-sound'));assert.ok(html.includes('prefers-reduced-motion'));assert.ok(html.includes('viewport-fit=cover'));}});

test('countdown is a perimeter only, with no numeric countdown or separate progress bar',()=>{const html=renderApprovalPage('AGUARDANDO APROVAÇÃO',401,'pending');assert.ok(html.includes('id="approval-shell"'));assert.ok(html.includes('id="approval-timer" class="approval-perimeter"'));assert.ok(html.includes('stroke-dasharray="0 100"'));assert.ok(!html.includes('id="approval-count"'));assert.ok(!html.includes('id="approval-unit"'));assert.ok(!html.includes('<progress'));assert.ok(!html.includes('30 s para aprovar'));assert.ok(!approvalClientScript.includes('REDIRECIONANDO EM '));});
