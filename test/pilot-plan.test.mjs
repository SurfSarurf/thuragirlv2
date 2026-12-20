import test from 'node:test';
import assert from 'node:assert/strict';
import {planPage} from '../src/pilot-plan.js';

async function render({available=false,pendingOrder,total=100,url,used=80}={}) {
  const nodes = [], calls = [];
  const add = (_,tag,cls,text) => {
    const node = {tag,text,style:{},setAttribute(){},replaceChildren(){}};
    nodes.push(node);
    return node;
  };
  const button = (_,text,click) => nodes.push({text,click});
  const api = async (path,body) => {
    assert.ok(path.startsWith('companies/one/'));
    calls.push({path,body});
    switch (path.slice('companies/one/'.length)) {
      case 'plan': return {plan:'standard',interval:'month',free:true,freeUntil:'2027-01-01T17:00:00Z',
        limits:{documents:100,bankLines:100,chatMessages:100},usage:{documents:used,bankLines:used,chatMessages:used}};
      case 'referral': return {monthsEarnedThisYear:2,yearlyCap:12,freeMonthsWaiting:1};
      case 'ai/usage': return {usedSatang:used,limitSatang:100};
      case 'billing/quote': return {pendingOrder,total,discount:0,vat:0,checkoutAvailable:available};
      case 'billing/orders/old/refresh':
      case 'billing/checkout': return {plan:'standard',interval:'month',total,status:total===0?'paid':'pending',url};
      default: assert.fail(path);
    }
  };
  await planPage({id:'one',profile:{nameTh:'Company'}},{api,screen:()=>({}),button,add,t:(_,en)=>en,home(){}});
  return {nodes,calls,click:text=>nodes.find(n=>n.text===text).click()};
}
test('four meters reflect thresholds and the free end is in Bangkok time',async()=>{
  for (const used of [79,80,99,100,101]) {
    const {nodes,calls,click}=await render({used});
    assert.ok(nodes.some(n=>n.text?.includes('Free access ends · 2 Jan 2027')));
    assert.equal(nodes.filter(n=>n.text?.includes('80%')).length,used>=80&&used<100?4:0);
    assert.equal(nodes.filter(n=>n.text?.includes('Limit reached')).length,used>=100?4:0);
    await click('Pro · Annual');
    assert.ok(nodes.some(n=>n.text?.includes('Checkout unavailable')));
    assert.equal(calls.length,4);
  }
});
test('sandbox only and never automatic',async()=>{
  for (const url of ['https://playground-pay.beamcheckout.com/demo','https://other.invalid/']) {
    const {nodes,calls,click}=await render({url,available:true});
    await click('Pro · Annual');
    assert.equal(calls.length,4);
    const open=click('Create Beam sandbox link');
    if (url.includes('other')) await assert.rejects(open);
    else {await open;assert.ok(nodes.some(n=>n.href===url));}
    assert.equal(calls.length,5);
  }
});
test('fully covered term refreshes access without a payment link',async()=>{
  const {calls,click}=await render({available:true,total:0});
  await click('Standard · Monthly');
  await click('Apply sandbox credit');
  assert.equal(calls.filter(c=>c.path.endsWith('/plan')).length,2);
});
test('a pending order can be resumed without opening another checkout',async()=>{
  const url='https://playground-pay.beamcheckout.com/old';
  const {calls,click,nodes}=await render({pendingOrder:'old',url});
  await click('Pro · Annual');
  await click('Check existing order');
  assert.equal(calls.at(-1).path,'companies/one/billing/orders/old/refresh');
  assert.ok(nodes.some(n=>n.href===url));
  assert.ok(nodes.some(n=>n.text?.includes('STANDARD · Monthly')));
  assert.ok(!calls.some(c=>c.path.endsWith('/checkout')));
});
