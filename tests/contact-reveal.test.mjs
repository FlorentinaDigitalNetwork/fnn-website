import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {randomUUID} from 'node:crypto';
const source = fs.readFileSync(new URL('../contact-reveal.js',import.meta.url),'utf8');

test('client shows only allowlisted diagnostic references', async () => {
  for (const diagnostic of ['FNN-C03','FNN-C08','unexpected private data']) {
    let click, callback;
    const elements = {
      'reveal-email':{addEventListener:(_event,fn)=>{click=fn;}},
      'contact-status':{},'contact-address':{}
    };
    const window={turnstile:{render(_selector,options){callback=options.callback;return 1;},remove(){}}};
    vm.runInNewContext(source,{window,document:{getElementById:id=>elements[id]},AbortController,
      fetch:async()=>Response.json({error:'temporarily_unavailable',diagnostic},{status:503}),
      setTimeout,clearTimeout});
    await click();
    await callback(randomUUID());
    assert.match(elements['contact-status'].textContent,/Nu am putut verifica solicitarea/);
    if (/^FNN-C0[1-8]$/.test(diagnostic)) assert.ok(elements['contact-status'].textContent.includes(diagnostic));
    else assert.ok(!elements['contact-status'].textContent.includes(diagnostic));
    assert.equal(elements['reveal-email'].disabled,false);
  }
});
