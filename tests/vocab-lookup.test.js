// Word popup "Look it up with AI": calls /api/ai/lookup, escapes the answer, shows server errors. Node built-ins only.
'use strict';
const test = require('node:test'), assert = require('assert');
const { boot } = require('./app-harness.js');

function start(opt) {
  opt = opt || {};
  const B = boot({ demo: opt.demo, user: { name: 'An', email: 'an@x.com', role: 'student' }, hooks: 'openVocab:openVocab,popHTML:popHTML,vp:function(){return VP}' });
  if (!opt.signedOut) B.W.firebase = { auth: () => ({ currentUser: { getIdToken: () => Promise.resolve('tok') } }) };
  B.T.openVocab('zyzzyva');
  return B;
}
const look = (B) => B.press({ act: 'vp-ai', _in: ['.vpop'] });
const calls = (B) => B.W.calls.filter((c) => /ai\/lookup/.test(c.url));

test('sends the word with the sign-in token once, and escapes the answer', async () => {
  const B = start();
  B.W.reply = () => ({ status: 200, body: { ok: true, left: 5, entry: { ipa: '/z/', pos: 'noun', en: '<img src=x>', vi: 'mọt', ex: 'A <b>zyzzyva</b>.', syn: ['<i>'], ant: [] } } });
  look(B);
  assert.ok(/Looking it up/.test(B.T.popHTML()) && !/data-act="vp-ai"/.test(B.T.popHTML()));
  look(B);
  await B.flush();
  assert.equal(calls(B).length, 1);
  assert.equal(calls(B)[0].opt.headers.Authorization, 'Bearer tok');
  assert.deepEqual(JSON.parse(calls(B)[0].opt.body), { word: 'zyzzyva' });
  const h = B.T.popHTML();
  assert.ok(h.includes('&lt;img src=x&gt;') && !h.includes('<img') && !h.includes('<i>'));
  assert.ok(h.includes('data-act="vp-save"'));
});

test('shows the server error, or the fallback', async () => {
  for (const [body, want] of [[{ error: 'Daily limit reached.' }, 'Daily limit reached.'], [{}, 'AI look-up failed. Try again.']]) {
    const B = start();
    B.W.reply = () => ({ status: 429, body });
    look(B);
    await B.flush();
    assert.ok(B.T.popHTML().includes('role="alert">' + want));
    assert.ok(B.T.popHTML().includes('data-act="vp-ai"'));
  }
});

test('demo or signed out: no network call', async () => {
  for (const o of [{ demo: true }, { signedOut: true }]) {
    const B = start(o);
    look(B);
    await B.flush();
    assert.equal(calls(B).length, 0);
    assert.ok(B.T.popHTML().includes('AI look-up works when you are signed in on the live site.'));
  }
});
