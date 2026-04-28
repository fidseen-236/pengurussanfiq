/**
 * SAMP Query implementation (UDP).
 * Mengikuti protokol query SA-MP:
 *   Header: 'SAMP' + IP(4) + Port(2 LE) + Opcode(1)
 *   Opcode:
 *     'i' = info  (hostname, gamemode, language, players, maxplayers, password)
 *     'r' = rules (mapname, weather, weburl, version, worldtime, dll)
 *     'c' = clients basic list (nickname + score), maks 100 pemain
 *     'd' = detailed clients (id, nickname, score, ping), maks 100 pemain
 *     'p' = ping
 *
 * Encoding string SAMP umumnya bukan UTF-8. Banyak server pakai
 * Windows-1251 / latin1. Kita decode pakai latin1 lalu coba perbaiki
 * jika terdeteksi karakter cyrillic via win1251.
 */

const dgram = require('node:dgram');
const dns = require('node:dns').promises;

const DEFAULT_TIMEOUT = 3000;

/**
 * Decode buffer SAMP. Default latin1 (1:1 byte mapping) supaya tidak
 * corrupt. Jika user butuh Cyrillic, ganti ke 'win1251' via opts.
 */
function decodeStr(buf, encoding = 'latin1') {
  if (encoding === 'win1251') {
    // Mapping minimal CP1251 -> Unicode untuk huruf Cyrillic.
    const map = {
      0x80: 0x0402, 0x81: 0x0403, 0x82: 0x201a, 0x83: 0x0453,
      0x84: 0x201e, 0x85: 0x2026, 0x86: 0x2020, 0x87: 0x2021,
      0x88: 0x20ac, 0x89: 0x2030, 0x8a: 0x0409, 0x8b: 0x2039,
      0x8c: 0x040a, 0x8d: 0x040c, 0x8e: 0x040b, 0x8f: 0x040f,
      0x90: 0x0452, 0x91: 0x2018, 0x92: 0x2019, 0x93: 0x201c,
      0x94: 0x201d, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014,
      0x99: 0x2122, 0x9a: 0x0459, 0x9b: 0x203a, 0x9c: 0x045a,
      0x9d: 0x045c, 0x9e: 0x045b, 0x9f: 0x045f,
    };
    let out = '';
    for (const b of buf) {
      if (b < 0x80) out += String.fromCharCode(b);
      else if (b >= 0xc0) out += String.fromCharCode(b + 0x350); // А..я
      else if (map[b]) out += String.fromCharCode(map[b]);
      else out += String.fromCharCode(b);
    }
    return out;
  }
  return buf.toString('latin1');
}

function isIPv4(host) {
  return /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host);
}

async function resolveIp(host) {
  if (isIPv4(host)) return host;
  const { address } = await dns.lookup(host, { family: 4 });
  return address;
}

function buildPacket(ip, port, opcode) {
  const octets = ip.split('.').map((o) => parseInt(o, 10));
  const buf = Buffer.alloc(11);
  buf.write('SAMP', 0, 'ascii');
  buf[4] = octets[0];
  buf[5] = octets[1];
  buf[6] = octets[2];
  buf[7] = octets[3];
  buf.writeUInt16LE(port, 8);
  buf[10] = opcode.charCodeAt(0);
  return buf;
}

function sendQuery(ip, port, opcode, timeout) {
  return new Promise((resolve, reject) => {
    const socket = dgram.createSocket('udp4');
    const packet = buildPacket(ip, port, opcode);
    let finished = false;

    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      try { socket.close(); } catch (_) {}
      reject(new Error(`Timeout query ${opcode} ke ${ip}:${port}`));
    }, timeout);

    socket.on('error', (err) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      try { socket.close(); } catch (_) {}
      reject(err);
    });

    socket.on('message', (msg) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      try { socket.close(); } catch (_) {}
      // Buang 11 byte header echo.
      resolve(msg.slice(11));
    });

    socket.send(packet, 0, packet.length, port, ip, (err) => {
      if (err && !finished) {
        finished = true;
        clearTimeout(timer);
        try { socket.close(); } catch (_) {}
        reject(err);
      }
    });
  });
}

function parseInfo(buf, encoding) {
  let off = 0;
  const password = buf.readUInt8(off); off += 1;
  const players = buf.readUInt16LE(off); off += 2;
  const maxPlayers = buf.readUInt16LE(off); off += 2;

  const hostnameLen = buf.readUInt32LE(off); off += 4;
  const hostname = decodeStr(buf.slice(off, off + hostnameLen), encoding);
  off += hostnameLen;

  const gamemodeLen = buf.readUInt32LE(off); off += 4;
  const gamemode = decodeStr(buf.slice(off, off + gamemodeLen), encoding);
  off += gamemodeLen;

  const languageLen = buf.readUInt32LE(off); off += 4;
  const language = decodeStr(buf.slice(off, off + languageLen), encoding);

  return { password: Boolean(password), players, maxPlayers, hostname, gamemode, language };
}

function parseRules(buf, encoding) {
  const rules = {};
  let off = 0;
  const count = buf.readUInt16LE(off); off += 2;
  for (let i = 0; i < count; i += 1) {
    const nameLen = buf.readUInt8(off); off += 1;
    const name = decodeStr(buf.slice(off, off + nameLen), encoding);
    off += nameLen;
    const valueLen = buf.readUInt8(off); off += 1;
    const value = decodeStr(buf.slice(off, off + valueLen), encoding);
    off += valueLen;
    rules[name] = value;
  }
  return rules;
}

function parseClients(buf, encoding) {
  const list = [];
  let off = 0;
  const count = buf.readUInt16LE(off); off += 2;
  for (let i = 0; i < count; i += 1) {
    const nameLen = buf.readUInt8(off); off += 1;
    const name = decodeStr(buf.slice(off, off + nameLen), encoding);
    off += nameLen;
    const score = buf.readInt32LE(off); off += 4;
    list.push({ name, score });
  }
  return list;
}

/**
 * Query lengkap server SAMP.
 * @param {string} host - IP atau hostname
 * @param {number} port - port (default 7777)
 * @param {object} [opts]
 * @param {number} [opts.timeout=3000]
 * @param {'latin1'|'win1251'} [opts.encoding='latin1']
 */
async function querySamp(host, port = 7777, opts = {}) {
  const { timeout = DEFAULT_TIMEOUT, encoding = 'latin1' } = opts;
  const ip = await resolveIp(host);

  const startedAt = Date.now();
  const infoBuf = await sendQuery(ip, port, 'i', timeout);
  const ping = Date.now() - startedAt;
  const info = parseInfo(infoBuf, encoding);

  let rules = {};
  try {
    const rulesBuf = await sendQuery(ip, port, 'r', timeout);
    rules = parseRules(rulesBuf, encoding);
  } catch (_) {
    // rules bersifat opsional; abaikan jika gagal.
  }

  let players = [];
  // Server SAMP membatasi player list jika pemain > 100.
  if (info.players > 0 && info.players <= 100) {
    try {
      const cBuf = await sendQuery(ip, port, 'c', timeout);
      players = parseClients(cBuf, encoding);
    } catch (_) {
      players = [];
    }
  }

  return {
    address: `${ip}:${port}`,
    host,
    ip,
    port,
    ping,
    info,
    rules,
    players,
  };
}

module.exports = { querySamp };
