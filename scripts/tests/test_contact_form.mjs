import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../../assets/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../contact/index.html', import.meta.url), 'utf8');

function harness({ valid = true, bot = false, statusCode = 200, success = true, networkError = false } = {}) {
  let submit, reported = false, resets = 0;
  const requests = [];
  const button = { disabled: false };
  const status = { textContent: '' };
  const form = {
    action: 'https://api.web3forms.com/submit',
    addEventListener(_event, fn) { submit = fn; },
    querySelector() { return button; },
    checkValidity() { return valid; },
    reportValidity() { reported = true; },
    reset() { resets++; },
  };
  const data = new Map([['name', 'Test Customer'], ['email', 'test@example.com']]);
  if (bot) data.set('botcheck', 'on');
  const document = { querySelector: selector => selector === 'form.estimate-form' ? form : selector === '#form-status' ? status : null };
  vm.runInNewContext(source, {
    document, Date, AbortSignal,
    FormData: function () { return data; },
    async fetch(url, options) {
      requests.push({ url, body: JSON.parse(options.body) });
      if (networkError) throw new Error('Network unavailable');
      return { ok: statusCode === 200, status: statusCode, json: async () => ({ success }) };
    },
  });
  return { submit: () => submit({ preventDefault() {} }), status, requests, button,
    state: () => ({ reported, resets }) };
}

test('sends one request and clears the form only after Web3Forms confirms', async () => {
  const h = harness();
  await Promise.all([h.submit(), h.submit()]);
  assert.deepEqual(h.requests, [{
    url: 'https://api.web3forms.com/submit',
    body: { name: 'Test Customer', email: 'test@example.com' },
  }]);
  assert.match(h.status.textContent, /request was sent/);
  assert.deepEqual(h.state(), { reported: false, resets: 1 });
  assert.equal(h.button.disabled, false);
});
test('blocks invalid and honeypot submissions before contacting Web3Forms', async () => {
  const invalid = harness({ valid: false });
  const bot = harness({ bot: true });
  await invalid.submit();
  await bot.submit();
  assert.equal(invalid.state().reported, true);
  assert.match(bot.status.textContent, /spam protection/);
  assert.equal(invalid.requests.length + bot.requests.length, 0);
});
test('preserves the draft and allows retry after provider or network errors', async () => {
  for (const [options, message] of [
    [{ success: false }, /could not be sent/],
    [{ statusCode: 429 }, /Too many requests/],
    [{ networkError: true }, /confirm/],
  ]) {
    const h = harness(options);
    await h.submit();
    assert.match(h.status.textContent, message);
    assert.equal(h.state().resets, 0);
    assert.equal(h.button.disabled, false);
  }
});
test('form has a native Web3Forms POST and a hidden honeypot', () => {
  assert.match(html, /class="estimate-form" aria-labelledby="estimate-form"[^>]+action="https:\/\/api\.web3forms\.com\/submit" method="post"/);
  assert.match(html, /name="access_key" value="[0-9a-f-]{36}"/);
  assert.match(html, /type="checkbox" name="botcheck" hidden/);
  assert.match(html, /role="status" aria-live="polite"/);
});
test('navigation remains usable and Escape closes an expanded menu',()=>{
  let click, key, open = false;
  const attrs = new Map();
  const toggle = {addEventListener:(event,fn)=>{click=fn;},setAttribute:(k,v)=>attrs.set(k,v),focus(){}};
  const nav = {classList:{toggle(){open=!open;return open;},contains(){return open;},remove(){open=false;}}};
  vm.runInNewContext(source,{Date,document:{querySelector:s=>s==='.menu-toggle'?toggle:s==='.nav-links'?nav:null,addEventListener:(event,fn)=>{key=fn;}}});
  click(); assert.equal(attrs.get('aria-expanded'),'true');
  key({key:'Escape'}); assert.equal(open,false); assert.equal(attrs.get('aria-expanded'),'false');
});
