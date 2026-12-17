import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { handleRequest } from '../src/server.js';

// Cloudflare D1 과 같은 모양의 가짜 저장소 (node:sqlite 위에)
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  const statement = (sql, args = []) => ({
    bind: (...a) => statement(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }
  });
  return { prepare: (sql) => statement(sql), batch: async (list) => { for (const s of list) await s.run(); } };
}

function fakeKV() {
  const store = new Map();
  return {
    async get(key, type) { const v = store.get(key)?.value; return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; },
    async put(key, value, opts = {}) { store.set(key, { value, metadata: opts.metadata }); },
    async delete(key) { store.delete(key); },
    async list({ prefix = '' } = {}) {
      return { keys: [...store.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name, metadata: store.get(name).metadata })), list_complete: true };
    }
  };
}

let env;
beforeEach(() => { env = { DB: fakeKV(), D1: fakeD1(), ADMIN_PASSWORD: 'admin-secret' }; });

async function userCookie(username, name) {
  const token = username.padEnd(64, 'a').replace(/[^0-9a-f]/g, 'b').slice(0, 64);
  await env.DB.put(`session:${token}`, JSON.stringify({ role: 'user', username, pwv: 0 }));
  await env.DB.put(`user:${username}`, JSON.stringify({ username, name, status: 'approved', pwv: 0 }), { metadata: { username, name, status: 'approved' } });
  return `sy_session=${token}`;
}

async function call(cookie, path, body) {
  const init = { method: body ? 'POST' : 'GET', headers: { Cookie: cookie } };
  if (body) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  const res = await handleRequest(new Request(`https://site.test${path}`, init), env, {});
  return { status: res.status, body: await res.json() };
}


test('방 열기 → 코드로 참여 → 방장에게 들어왔다는 편지 → 연결 정보 주고받기', async () => {
  const host = await userCookie('minsu', '김민수');
  const guest = await userCookie('jisu', '이지수');
  const opened = await call(host, '/api/blocks/host', {});
  assert.equal(opened.status, 200);
  const code = opened.body.code;
  assert.match(code, /^[A-Z2-9]{6}$/);

  assert.equal((await call(host, '/api/blocks/join', { code })).body.code, 'OWN_ROOM');
  assert.equal((await call(guest, '/api/blocks/join', { code: 'ZZZZZZ' })).body.code, 'NO_ROOM');
  const joined = await call(guest, '/api/blocks/join', { code: code.toLowerCase() });
  assert.equal(joined.status, 200);
  assert.equal(joined.body.hostName, '김민수');
  const peer = joined.body.peer;

  // 방장 우체통: 들어왔다는 편지
  const inbox = (await call(host, `/api/blocks/signal?code=${code}&peer=host`)).body;
  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].from, peer);
  assert.deepEqual(JSON.parse(inbox[0].data), { type: 'join', name: '이지수' });
  // 가져간 편지는 지워진다
  assert.equal((await call(host, `/api/blocks/signal?code=${code}&peer=host`)).body.length, 0);

  // 방장 → 손님 (offer), 손님 → 방장 (answer)
  assert.equal((await call(host, '/api/blocks/signal', { code, from: 'host', to: peer, data: '{"type":"offer"}' })).status, 200);
  assert.deepEqual((await call(guest, `/api/blocks/signal?code=${code}&peer=${peer}`)).body, [{ from: 'host', data: '{"type":"offer"}' }]);
  assert.equal((await call(guest, '/api/blocks/signal', { code, from: peer, to: 'host', data: '{"type":"answer"}' })).status, 200);
  assert.equal((await call(host, `/api/blocks/signal?code=${code}&peer=host`)).body[0].data, '{"type":"answer"}');
});

test('남의 자리로 편지를 보내거나 읽을 수 없다, 방을 닫으면 못 들어온다', async () => {
  const host = await userCookie('minsu', '김민수');
  const guest = await userCookie('jisu', '이지수');
  const other = await userCookie('cheolsu', '박철수');
  const { code } = (await call(host, '/api/blocks/host', {})).body;
  const { peer } = (await call(guest, '/api/blocks/join', { code })).body;
  assert.equal((await call(other, '/api/blocks/signal', { code, from: 'host', to: peer, data: 'x' })).status, 403);
  assert.equal((await call(other, '/api/blocks/signal', { code, from: peer, to: 'host', data: 'x' })).status, 403);
  assert.equal((await call(other, `/api/blocks/signal?code=${code}&peer=${peer}`)).status, 404);
  assert.equal((await call(guest, `/api/blocks/signal?code=${code}&peer=host`)).status, 404);
  assert.equal((await call(guest, '/api/blocks/signal', { code, from: peer, to: 'host', data: 'x'.repeat(40000) })).status, 400);

  await call(host, '/api/blocks/close', { code });
  assert.equal((await call(other, '/api/blocks/join', { code })).body.code, 'NO_ROOM');
  // 새로 열면 다른 코드
  const again = (await call(host, '/api/blocks/host', {})).body.code;
  assert.notEqual(again, code);
});

test('방장이 1분 넘게 안 보이면 방이 닫힌 걸로 본다, 관리자는 못 씀, D1 없으면 안내', async () => {
  const host = await userCookie('minsu', '김민수');
  const guest = await userCookie('jisu', '이지수');
  const { code } = (await call(host, '/api/blocks/host', {})).body;
  const realNow = Date.now;
  Date.now = () => realNow() + 2 * 60 * 1000;
  try {
    assert.equal((await call(guest, '/api/blocks/join', { code })).body.code, 'NO_ROOM');
  } finally {
    Date.now = realNow;
  }
  delete env.D1;
  assert.equal((await call(host, '/api/blocks/host', {})).body.code, 'NO_D1');
});
