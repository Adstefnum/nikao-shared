// DNS filtering shared by the relay's DoH endpoint and the desktop / router DNS
// server. Same decisions as the Android VPN (FilterVpn.kt): blocked → 0.0.0.0 / ::
// (other types NXDOMAIN), SafeSearch hosts → answered with the safe host's
// addresses, everything else → forwarded to the upstream over DoH.

import { matchDomain } from './engine.js';

export function readName(m, start) {
  const parts = [];
  let i = start;
  let end = -1;
  for (let hops = 0; hops < 20; ) {
    const len = m[i];
    if (len === 0) { i++; break; }
    if ((len & 0xc0) === 0xc0) {
      if (end < 0) end = i + 2;
      i = ((len & 0x3f) << 8) | m[i + 1];
      hops++;
      continue;
    }
    parts.push(Buffer.from(m.subarray(i + 1, i + 1 + len)).toString('ascii'));
    i += len + 1;
  }
  return [parts.join('.'), end >= 0 ? end : i];
}

const u16 = (m, i) => (m[i] << 8) | m[i + 1];

export function question(q) {
  const [name, end] = readName(q, 12);
  return { name: name.toLowerCase(), type: u16(q, end), end: end + 4 };
}

function respond(q, qEnd, rcode, answers) {
  const head = Buffer.from(q.subarray(0, qEnd));
  head[2] = 0x80 | (q[2] & 0x01); // QR + RD
  head[3] = 0x80 | rcode; // RA + rcode
  head.writeUInt16BE(1, 4);
  head.writeUInt16BE(answers.length, 6);
  head.writeUInt32BE(0, 8);
  const rrs = answers.map(([type, data]) => {
    const rr = Buffer.alloc(12 + data.length);
    rr.writeUInt16BE(0xc00c, 0);
    rr.writeUInt16BE(type, 2);
    rr.writeUInt16BE(1, 4);
    rr.writeUInt32BE(60, 6);
    rr.writeUInt16BE(data.length, 10);
    Buffer.from(data).copy(rr, 12);
    return rr;
  });
  return Buffer.concat([head, ...rrs]);
}

export function blockedAnswer(q) {
  const { type, end } = question(q);
  if (type === 1) return respond(q, end, 0, [[1, Buffer.alloc(4)]]);
  if (type === 28) return respond(q, end, 0, [[28, Buffer.alloc(16)]]);
  return respond(q, end, 3, []);
}

/** SERVFAIL for q: tells the client to try again now instead of waiting out its timeout. */
export const servfail = (q) => respond(q, question(q).end, 2, []);

export function buildQuery(host, type) {
  const labels = host.split('.').map((l) => Buffer.concat([Buffer.from([l.length]), Buffer.from(l, 'ascii')]));
  const head = Buffer.alloc(12);
  head.writeUInt16BE(Math.floor(Math.random() * 65535), 0);
  head.writeUInt16BE(0x0100, 2);
  head.writeUInt16BE(1, 4);
  const tail = Buffer.alloc(5);
  tail.writeUInt16BE(type, 1);
  tail.writeUInt16BE(1, 3);
  return Buffer.concat([head, ...labels, tail]);
}

export function records(m) {
  const out = [];
  let i = question(m).end;
  for (let n = u16(m, 6); n > 0; n--) {
    i = readName(m, i)[1];
    const type = u16(m, i);
    const len = u16(m, i + 8);
    out.push([type, m.subarray(i + 10, i + 10 + len)]);
    i += 10 + len;
  }
  return out;
}

export async function doh(url, query, fetchImpl = fetch) {
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/dns-message', Accept: 'application/dns-message' },
    body: query,
  });
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/**
 * @param {Buffer} q raw DNS query
 * @param {ReturnType<import('./engine.js').compile>} compiled
 * @param {(q: Buffer) => Promise<Buffer>} [exchange] upstream; defaults to DoH on compiled.upstream
 * @param {Record<string, number>} [usage] minutes used today per rule id (daily allowances)
 * @returns {Promise<{ answer: Buffer, blocked: null | object, name: string }>}
 */
export async function filterQuery(q, compiled, exchange, now = Date.now(), usage) {
  const send = exchange ?? ((m) => doh(compiled.upstream.doh, m));
  const { name, type, end } = question(q);
  const blocked = matchDomain(compiled, name, now, usage);
  if (blocked) return { answer: blockedAnswer(q), blocked, name };
  const safe = compiled.safe[name];
  if (safe) {
    const up = await send(buildQuery(safe, type));
    return { answer: respond(q, end, 0, records(up).filter(([t]) => t === 1 || t === 28)), blocked: null, name };
  }
  return { answer: await send(q), blocked: null, name };
}
