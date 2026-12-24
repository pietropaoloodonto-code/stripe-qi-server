const test = require('node:test');
const assert = require('node:assert/strict');
const createApp = require('./server');
const Stripe = require('stripe');

test('checkout and signed payment gate', async t => {
  const env = { STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_WEBHOOK_SECRET: 'whsec_fake',
    APP_ORIGIN: 'https://quiz.example', DB_PATH: ':memory:', QUIZ_SERVICE_KEY: 'x'.repeat(43) };
  assert.throws(() => createApp({ ...env, QUIZ_SERVICE_KEY: '' }));
  const stripe = new Stripe(env.STRIPE_SECRET_KEY);
  let id;
  const session = { id: 'cs_test', status: 'open', url: 'https://checkout.stripe.com/example' };
  stripe.checkout.sessions.create = async (params, opts) => {
    id = params.client_reference_id;
    assert.equal(opts.idempotencyKey, id);
    assert.equal(params.line_items[0].price_data.unit_amount, 999);
    return session;
  };
  stripe.checkout.sessions.retrieve = async () => session;
  const app = createApp(env, stripe);
  const server = app.listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(() => { server.close(); app.locals.close(); });
  const call = (path, token, body, sig = '') => fetch('http://127.0.0.1:' + server.address().port + path, {
    method: body ? 'POST' : 'GET', body, headers: { authorization: 'Bearer ' + token,
      'content-type': 'application/json', 'stripe-signature': sig }
  });
  const order = async () => (await (await call('/orders', env.QUIZ_SERVICE_KEY,
    JSON.stringify({ result: { score: 93 } }))).json()).token;
  assert.equal((await call('/orders', 'bad', '{}')).status, 401);
  const token = await order(), other = await order();
  const checkout = () => call('/create-checkout-session', token, '{"price":1}');
  assert.equal((await (await checkout()).json()).url, session.url);
  assert.equal((await checkout()).status, 200);
  const result = () => call('/results?success=true', token);
  assert.equal((await result()).status, 202);
  assert.equal((await call('/results', 'bad')).status, 401);
  const send = (fields = {}, tamper = false) => {
    const payload = JSON.stringify({ type: 'checkout.session.completed', livemode: false,
      data: { object: { object: 'checkout.session', id: session.id, mode: 'payment',
        client_reference_id: id, amount_total: 999, currency: 'usd', payment_status: 'paid', ...fields } } });
    const sig = stripe.webhooks.generateTestHeaderString({ payload, secret: env.STRIPE_WEBHOOK_SECRET });
    return call('/webhook', '', payload + (tamper ? ' ' : ''), sig);
  };
  assert.equal((await send({}, true)).status, 400);
  for (const bad of [{ amount_total: 1 }, { currency: 'eur' }, { payment_status: 'unpaid' },
    { id: 'another' }, { client_reference_id: 'unknown' }]) {
    assert.equal((await send(bad)).status, 200);
    assert.equal((await result()).status, 202);
  }
  assert.equal((await send()).status, 200);
  assert.equal((await send()).status, 200);
  assert.equal((await checkout()).status, 409);
  assert.equal((await call('/results', other)).status, 202);
  assert.deepEqual(await (await result()).json(), { result: { score: 93 } });
});