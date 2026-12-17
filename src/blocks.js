// 블록월드 멀티: 서버는 처음 연결해 줄 때만 쓴다 (WebRTC 연결 정보를 주고받는 우체통).
// 연결되고 나면 움직임·블록은 브라우저끼리 직접 주고받아서, 무료 요청 한도를 거의 안 쓴다.
// D1(binding: D1) 에 저장:
//   blocks_rooms   방: 6자리 코드, 방장
//   blocks_peers   방에 들어온 사람 (peer 번호 ↔ 계정)
//   blocks_signals 연결 정보 편지 (5분 지나면 지움)
import { json } from './auth.js';

const fail = (error, status, code) => json({ error, code }, status);
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE = /^[A-Z2-9]{6}$/;
const PEER = /^(host|[0-9a-f]{16})$/;
const ROOM_TTL = 12 * 60 * 60 * 1000; // 방장이 12시간 안 보이면 방이 없어진 걸로 본다
const HOST_AWAY = 60 * 1000; // 방장이 1분 넘게 우체통을 안 보면 방이 닫힌 걸로 본다
const SIGNAL_TTL = 5 * 60 * 1000;
const MAX_SIGNAL = 32 * 1024;
const MAX_PEERS = 8;

const readyDbs = new WeakSet();
async function ensureTables(db) {
  if (readyDbs.has(db)) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS blocks_rooms (
      code TEXT PRIMARY KEY, host TEXT NOT NULL, host_name TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS blocks_peers (
      code TEXT NOT NULL, peer TEXT NOT NULL, user TEXT NOT NULL, name TEXT NOT NULL, joined INTEGER NOT NULL, PRIMARY KEY (code, peer))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS blocks_signals (
      id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, to_peer TEXT NOT NULL, from_peer TEXT NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL)`),
    db.prepare('CREATE INDEX IF NOT EXISTS blocks_signals_to ON blocks_signals (code, to_peer, id)'),
    db.prepare('CREATE INDEX IF NOT EXISTS blocks_rooms_host ON blocks_rooms (host)')
  ]);
  readyDbs.add(db);
}

const randomCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
const randomPeer = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
const userOf = (session) => session.username.toLowerCase();
const nameOf = (session) => (session.name || session.username || '').slice(0, 20);

async function readJson(request, max = MAX_SIGNAL + 1024) {
  if (!(request.headers.get('Content-Type') || '').includes('application/json')) return null;
  const text = await request.text();
  if (text.length > max) return null;
  try { return JSON.parse(text); } catch { return null; }
}

async function openRoom(db, session) {
  const now = Date.now();
  // 예전에 연 방은 닫고 새 코드로
  const { results } = await db.prepare('SELECT code FROM blocks_rooms WHERE host = ?').bind(userOf(session)).all();
  for (const r of results) await closeRoomRows(db, r.code);
  if (Math.random() < 0.1) await cleanup(db, now);
  for (let tries = 0; tries < 5; tries++) {
    const code = randomCode();
    try {
      await db.prepare('INSERT INTO blocks_rooms (code, host, host_name, created, seen) VALUES (?, ?, ?, ?, ?)')
        .bind(code, userOf(session), nameOf(session), now, now).run();
      return json({ code });
    } catch (err) {
      if (!/UNIQUE|constraint/i.test(String(err?.message))) throw err;
    }
  }
  return fail('방을 만들지 못했어요. 다시 해 주세요.', 500);
}

async function closeRoomRows(db, code) {
  await db.batch([
    db.prepare('DELETE FROM blocks_rooms WHERE code = ?').bind(code),
    db.prepare('DELETE FROM blocks_peers WHERE code = ?').bind(code),
    db.prepare('DELETE FROM blocks_signals WHERE code = ?').bind(code)
  ]);
}

async function cleanup(db, now) {
  const { results } = await db.prepare('SELECT code FROM blocks_rooms WHERE seen < ?').bind(now - ROOM_TTL).all();
  for (const r of results) await closeRoomRows(db, r.code);
  await db.prepare('DELETE FROM blocks_signals WHERE created < ?').bind(now - SIGNAL_TTL).run();
}

// 참여: 방이 열려 있으면 내 peer 번호를 받고, 방장에게 '들어왔어요' 편지를 남긴다
async function joinRoom(db, body, session) {
  const code = String(body?.code ?? '').trim().toUpperCase();
  if (!CODE.test(code)) return fail('방 코드는 6자리예요.', 400, 'BAD_CODE');
  const room = await db.prepare('SELECT * FROM blocks_rooms WHERE code = ?').bind(code).first();
  const now = Date.now();
  if (!room || now - room.seen > HOST_AWAY) return fail('열려 있는 방이 없어요. 코드를 확인하거나 방장에게 방을 다시 열어 달라고 해 주세요.', 404, 'NO_ROOM');
  if (room.host === userOf(session)) return fail('내가 연 방에는 참여할 수 없어요.', 400, 'OWN_ROOM');
  const { results } = await db.prepare('SELECT COUNT(*) AS n FROM blocks_peers WHERE code = ?').bind(code).all();
  if (results[0].n >= MAX_PEERS) return fail(`방에는 ${MAX_PEERS + 1}명까지 들어갈 수 있어요.`, 409, 'FULL');
  const peer = randomPeer();
  await db.batch([
    db.prepare('INSERT INTO blocks_peers (code, peer, user, name, joined) VALUES (?, ?, ?, ?, ?)').bind(code, peer, userOf(session), nameOf(session), now),
    db.prepare('INSERT INTO blocks_signals (code, to_peer, from_peer, data, created) VALUES (?, ?, ?, ?, ?)')
      .bind(code, 'host', peer, JSON.stringify({ type: 'join', name: nameOf(session) }), now)
  ]);
  return json({ peer, hostName: room.host_name });
}

// 편지를 보내는 사람이 정말 그 자리인지 확인 (방장이면 방장 계정, 손님이면 그 peer 를 받은 계정)
async function owns(db, code, peer, session) {
  if (peer === 'host') return !!(await db.prepare('SELECT 1 FROM blocks_rooms WHERE code = ? AND host = ?').bind(code, userOf(session)).first());
  return !!(await db.prepare('SELECT 1 FROM blocks_peers WHERE code = ? AND peer = ? AND user = ?').bind(code, peer, userOf(session)).first());
}

async function sendSignal(db, body, session) {
  const code = String(body?.code ?? '').toUpperCase(), from = String(body?.from ?? ''), to = String(body?.to ?? '');
  const data = typeof body?.data === 'string' ? body.data : '';
  if (!CODE.test(code) || !PEER.test(from) || !PEER.test(to) || from === to || !data || data.length > MAX_SIGNAL) return fail('잘못된 요청', 400);
  if (!(await owns(db, code, from, session))) return fail('이 방에 없어요.', 403, 'NOT_IN_ROOM');
  await db.prepare('INSERT INTO blocks_signals (code, to_peer, from_peer, data, created) VALUES (?, ?, ?, ?, ?)').bind(code, to, from, data, Date.now()).run();
  return json({ ok: true });
}

// 받은 편지 가져가기 (가져간 편지는 지운다). 방장이 가져가면 방이 살아 있다고 적는다
async function readSignals(db, url, session) {
  const code = String(url.searchParams.get('code') || '').toUpperCase(), peer = String(url.searchParams.get('peer') || '');
  if (!CODE.test(code) || !PEER.test(peer)) return fail('잘못된 요청', 400);
  if (!(await owns(db, code, peer, session))) return fail('방이 없어졌어요.', 404, 'NO_ROOM');
  const now = Date.now();
  const { results } = await db.prepare('SELECT id, from_peer, data FROM blocks_signals WHERE code = ? AND to_peer = ? AND created > ? ORDER BY id LIMIT 50')
    .bind(code, peer, now - SIGNAL_TTL).all();
  const writes = [];
  if (results.length) writes.push(db.prepare(`DELETE FROM blocks_signals WHERE id IN (${results.map(() => '?').join(',')})`).bind(...results.map((r) => r.id)));
  if (peer === 'host') writes.push(db.prepare('UPDATE blocks_rooms SET seen = ? WHERE code = ?').bind(now, code));
  if (writes.length) await db.batch(writes);
  return json(results.map((r) => ({ from: r.from_peer, data: r.data })));
}

async function closeRoom(db, body, session) {
  const code = String(body?.code ?? '').toUpperCase();
  if (!CODE.test(code)) return fail('잘못된 요청', 400);
  if (await owns(db, code, 'host', session)) await closeRoomRows(db, code);
  return json({ ok: true });
}

export async function handleBlocks(request, env, session) {
  if (!env.D1) return fail('멀티는 아직 설정되지 않았어요. (관리자: D1 데이터베이스 연결 필요)', 503, 'NO_D1');
  if (session.role !== 'user') return fail('관리자 계정으로는 멀티를 할 수 없어요.', 403, 'NOT_USER');
  await ensureTables(env.D1);
  const url = new URL(request.url);
  const route = `${request.method} ${url.pathname}`;
  if (route === 'POST /api/blocks/host') return openRoom(env.D1, session);
  if (route === 'POST /api/blocks/join') return joinRoom(env.D1, await readJson(request), session);
  if (route === 'POST /api/blocks/signal') return sendSignal(env.D1, await readJson(request), session);
  if (route === 'GET /api/blocks/signal') return readSignals(env.D1, url, session);
  if (route === 'POST /api/blocks/close') return closeRoom(env.D1, await readJson(request), session);
  return fail('Not found', 404);
}
