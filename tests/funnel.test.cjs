const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createTrackHub} = require('../lib/core');
const config = {sdkKey:'thcfg_v1_fixture'};
function setup(fail=false) {
  const calls = [];
  let resolve;
  const url = new Promise(r => {resolve=r});
  const sdk=createTrackHub(()=>({
    async invoke(op,payload) {
      calls.push({op,...JSON.parse(payload)});
      if(op==='start' && fail){fail=false; throw Error('transient');}
      return 'null';
    },
    onEvent(){return {remove(){}};},
  }), {getInitialURL:()=>url,addEventListener:()=>({remove(){}})});
  return {sdk,calls,resolve};
}

test('initial link, start, identity, event and order reach native in order with immutable metadata',async()=>{
  const {sdk,calls,resolve}=setup();
  const ctx={attempt:'attempt_1',feature:'image',placement:'editor',acquisition:'web',sku:'image.w'};
  const waits=[sdk.start(config),sdk.setExternalIdentity('apphud','a'),
    sdk.trackFunnelEvent('pw_shown',ctx),sdk.trackPurchaseObserved('GPA.1234','image.w',ctx)];
  ctx.feature='video';
  assert.equal(calls.length,0);
  resolve('myapp://start');
  await Promise.all(waits);
  assert.deepEqual(calls.map(c=>c.op),['handleDeepLink','start','setExternalIdentity','trackEvent','trackPurchaseObserved','trackEvent']);
  assert.equal(calls[3].partnerParams.th_funnel.feature,'image');
  assert.equal(calls[5].partnerParams.th_funnel.feature,'image');
  assert.equal(calls[5].partnerParams.th_funnel.order,'GPA.1234');
  assert.equal(calls[5].name,'th_order_context');
  assert.equal(calls[5].callbackParams,undefined);
});

test('startup failure rejects waiting events and permits a clean retry',async()=>{
  const {sdk,calls,resolve}=setup(true);
  const all=Promise.allSettled([sdk.start(config),sdk.trackEvent('foo')]);
  resolve(null);
  assert.deepEqual((await all).map(r=>r.status),['rejected','rejected']);
  await sdk.start(config);
  await sdk.trackEvent('foo');
  assert.deepEqual(calls.map(c=>c.op),['start','start','trackEvent']);
});

test('bounded pending calls and erasure never release queued measurements',async()=>{
  const {sdk,calls,resolve}=setup();
  const start=sdk.start(config);
  const queued=Promise.allSettled([start,...Array.from({length:128},()=>sdk.trackEvent('test'))]);
  await assert.rejects(sdk.trackEvent('overflow'),{code:'E_TRACKHUB_QUEUE_FULL'});
  await sdk.gdprForgetMe();
  resolve(null);
  assert.ok((await queued).every(r=>r.status==='rejected'));
  assert.deepEqual(calls.map(c=>c.op),['gdprForgetMe']);
});

test('independent orders and attempts keep their own SKU even if received in reverse order',async()=>{
  const {sdk,calls}=setup();
  await sdk.start(config,{linking:'manual'});
  await Promise.all(['video','image'].map((feature,i)=>sdk.trackPurchaseObserved(String(101+i),feature+'.w',
    {feature,attempt:'try'+i,placement:'editor'})));
  const rows=calls.filter(c=>c.name==='th_order_context').map(c=>c.partnerParams.th_funnel);
  assert.deepEqual(rows.map(r=>[r.order,r.sku,r.attempt]),[['101','video.w','try0'],['102','image.w','try1']]);
});

test('rejects URLs, reserved keys, mismatched SKU, non-success orders and missing placement',async()=>{
  const {sdk,calls}=setup();
  for (const ctx of [{feature:'https://user'}, {feature:'bad name'}, {order:'oops'}, {v:2}]) {
    await assert.rejects(sdk.trackFunnelEvent('open',ctx));
  }
  await assert.rejects(sdk.trackFunnelEvent('pw_shown',{}));
  await assert.rejects(sdk.trackEvent('th_order_context'));
  await assert.rejects(sdk.trackEvent('custom',{partnerParams:{th_funnel:{}}}));
  await assert.rejects(sdk.trackPurchaseObserved('123','image',{attempt:'abc',sku:'video'}));
  await assert.rejects(sdk.trackPurchaseObserved('123','image',{attempt:'abc',outcome:'restored'}));
  assert.equal(calls.length,0);
});
