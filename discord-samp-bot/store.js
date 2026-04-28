/**
 * Penyimpanan sederhana dengan persistensi JSON:
 *  - cache query SAMP (TTL pendek supaya tidak spam server)
 *  - favorit per-user
 *  - monitor server per-channel
 */

const fs = require('node:fs');
const path = require('node:path');

const DATA_FILE = path.join(__dirname, 'data.json');
const CACHE_TTL_MS = 20_000; // 20 detik

const queryCache = new Map(); // key: "host:port" -> { ts, data }

const HISTORY_MAX = 2016;        // 7 hari @ 5 menit per sample
const HISTORY_MIN_GAP_MS = 4 * 60 * 1000; // tunda sample baru jika < 4 menit dari sebelumnya

const state = {
  favorites: {},     // { userId: ["host:port", ...] }
  monitors: [],      // [{ channelId, host, port, lastOnline, lastPlayers, lastHostname, lastPlayerNames }]
  history: {},       // { "host:port": [{ ts, players, online }, ...] }
  liveMessages: [],  // [{ messageId, channelId, host, port }]
  guildSettings: {}, // { guildId: { defaultHost, defaultPort, setBy, setAt } }
  voiceLives: [],    // [{ guildId, voiceChannelId, host, port, embedMessageId, originalName, lastRename, lastStatus }]
};

function load() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      Object.assign(state, parsed);
      if (!state.favorites) state.favorites = {};
      if (!Array.isArray(state.monitors)) state.monitors = [];
      if (!state.history) state.history = {};
      if (!Array.isArray(state.liveMessages)) state.liveMessages = [];
      if (!state.guildSettings) state.guildSettings = {};
      if (!Array.isArray(state.voiceLives)) state.voiceLives = [];
    }
  } catch (err) {
    console.error('[store] gagal load data.json:', err.message);
  }
}

let saveTimer = null;
function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));
    } catch (err) {
      console.error('[store] gagal simpan data.json:', err.message);
    }
  }, 200);
}

// ---------- Cache ----------
function cacheKey(host, port) {
  return `${String(host).toLowerCase()}:${port}`;
}

function getCached(host, port) {
  const key = cacheKey(host, port);
  const entry = queryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    queryCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(host, port, data) {
  queryCache.set(cacheKey(host, port), { ts: Date.now(), data });
}

function invalidate(host, port) {
  queryCache.delete(cacheKey(host, port));
}

// ---------- Favorit ----------
function addFavorite(userId, host, port) {
  const list = state.favorites[userId] || (state.favorites[userId] = []);
  const key = `${host}:${port}`;
  if (list.includes(key)) return false;
  if (list.length >= 25) return 'limit'; // Discord select menu limit 25
  list.push(key);
  save();
  return true;
}

function removeFavorite(userId, host, port) {
  const list = state.favorites[userId];
  if (!list) return false;
  const key = `${host}:${port}`;
  const idx = list.indexOf(key);
  if (idx === -1) return false;
  list.splice(idx, 1);
  if (list.length === 0) delete state.favorites[userId];
  save();
  return true;
}

function isFavorite(userId, host, port) {
  const list = state.favorites[userId];
  return !!list && list.includes(`${host}:${port}`);
}

function listFavorites(userId) {
  return [...(state.favorites[userId] || [])];
}

// ---------- Monitor ----------
function addMonitor(channelId, host, port) {
  const exists = state.monitors.find(
    (m) => m.channelId === channelId && m.host.toLowerCase() === host.toLowerCase() && m.port === port,
  );
  if (exists) return false;
  state.monitors.push({
    channelId,
    host,
    port,
    lastOnline: null,
    lastPlayers: null,
    lastHostname: null,
  });
  save();
  return true;
}

function removeMonitor(channelId, host, port) {
  const before = state.monitors.length;
  state.monitors = state.monitors.filter(
    (m) => !(m.channelId === channelId && m.host.toLowerCase() === host.toLowerCase() && m.port === port),
  );
  if (state.monitors.length !== before) {
    save();
    return true;
  }
  return false;
}

function listMonitors(channelId) {
  return state.monitors.filter((m) => m.channelId === channelId);
}

function allMonitors() {
  return state.monitors;
}

function updateMonitor(monitor, patch) {
  Object.assign(monitor, patch);
  save();
}

// ---------- History (snapshot pemain over time) ----------
// Sample disimpan max 1 entri per 4 menit → 2016 entri = ~7 hari.
function addSnapshot(host, port, players, online = true) {
  const key = cacheKey(host, port);
  const arr = state.history[key] || (state.history[key] = []);
  const now = Date.now();
  const last = arr[arr.length - 1];
  if (last && now - last.ts < HISTORY_MIN_GAP_MS) return; // downsample
  arr.push({ ts: now, players: online ? players : 0, online: !!online });
  if (arr.length > HISTORY_MAX) arr.splice(0, arr.length - HISTORY_MAX);
  save();
}

function getHistory(host, port, sinceMs = null) {
  const arr = state.history[cacheKey(host, port)] || [];
  if (!sinceMs) return [...arr];
  const cutoff = Date.now() - sinceMs;
  return arr.filter((h) => h.ts >= cutoff);
}

// ---------- Live Messages (auto-updating embed) ----------
function addLive(messageId, channelId, host, port) {
  if (state.liveMessages.find((l) => l.messageId === messageId)) return false;
  if (state.liveMessages.length >= 100) return 'limit';
  state.liveMessages.push({ messageId, channelId, host, port });
  save();
  return true;
}

function removeLive(messageId) {
  const before = state.liveMessages.length;
  state.liveMessages = state.liveMessages.filter((l) => l.messageId !== messageId);
  if (state.liveMessages.length !== before) {
    save();
    return true;
  }
  return false;
}

function removeLiveByHost(channelId, host, port) {
  const before = state.liveMessages.length;
  state.liveMessages = state.liveMessages.filter(
    (l) => !(l.channelId === channelId && l.host.toLowerCase() === host.toLowerCase() && l.port === port),
  );
  if (state.liveMessages.length !== before) {
    save();
    return true;
  }
  return false;
}

function listLive(channelId) {
  return state.liveMessages.filter((l) => l.channelId === channelId);
}

function allLive() {
  return state.liveMessages;
}

// ---------- Guild Settings (default IP per-guild) ----------
function setGuildIp(guildId, host, port, userId) {
  state.guildSettings[guildId] = {
    defaultHost: host,
    defaultPort: port,
    setBy: userId,
    setAt: Date.now(),
  };
  save();
}

function getGuildIp(guildId) {
  if (!guildId) return null;
  const s = state.guildSettings[guildId];
  if (!s || !s.defaultHost) return null;
  return { host: s.defaultHost, port: s.defaultPort, setBy: s.setBy, setAt: s.setAt };
}

function clearGuildIp(guildId) {
  const s = state.guildSettings[guildId];
  if (!s) return false;
  delete s.defaultHost;
  delete s.defaultPort;
  delete s.setBy;
  delete s.setAt;
  // Pertahankan field lain (chartChannelId, chatChannelId, dll)
  if (Object.keys(s).length === 0) delete state.guildSettings[guildId];
  save();
  return true;
}

function getGuildSetting(guildId) {
  return state.guildSettings[guildId] || null;
}

function setGuildChannel(guildId, type, channelId, extra = {}) {
  const s = state.guildSettings[guildId] || (state.guildSettings[guildId] = {});
  if (type === 'chart') {
    s.chartChannelId = channelId;
  } else if (type === 'chat') {
    s.chatChannelId = channelId;
    if (extra.webhookUrl) s.chatWebhookUrl = extra.webhookUrl;
    if (extra.webhookId) s.chatWebhookId = extra.webhookId;
  }
  save();
}

function clearGuildChannel(guildId, type) {
  const s = state.guildSettings[guildId];
  if (!s) return false;
  if (type === 'chart') {
    if (!s.chartChannelId) return false;
    delete s.chartChannelId;
    delete s.lastChartPostedAt;
  } else if (type === 'chat') {
    if (!s.chatChannelId) return false;
    delete s.chatChannelId;
    delete s.chatWebhookUrl;
    delete s.chatWebhookId;
  }
  save();
  return true;
}

function setLastChartPosted(guildId, ts = Date.now()) {
  const s = state.guildSettings[guildId] || (state.guildSettings[guildId] = {});
  s.lastChartPostedAt = ts;
  save();
}

function allGuildSettings() {
  return state.guildSettings;
}

// ---------- Voice Live (live streaming via voice channel) ----------
function addVoiceLive(entry) {
  // entry: { guildId, voiceChannelId, host, port, embedMessageId, originalName }
  const exists = state.voiceLives.find(
    (v) => v.guildId === entry.guildId && v.voiceChannelId === entry.voiceChannelId,
  );
  if (exists) return false;
  state.voiceLives.push({
    ttsEnabled: true,
    ...entry,
    lastRename: 0,
    lastStatus: '',
    lastPlayers: null,
    lastNamesForJoin: null,
  });
  save();
  return true;
}

function removeVoiceLive(guildId, voiceChannelId) {
  const before = state.voiceLives.length;
  state.voiceLives = state.voiceLives.filter(
    (v) => !(v.guildId === guildId && v.voiceChannelId === voiceChannelId),
  );
  if (state.voiceLives.length !== before) {
    save();
    return true;
  }
  return false;
}

function listVoiceLives(guildId) {
  return state.voiceLives.filter((v) => v.guildId === guildId);
}

function allVoiceLives() {
  return state.voiceLives;
}

function updateVoiceLive(entry, patch) {
  Object.assign(entry, patch);
  save();
}

load();

module.exports = {
  // cache
  getCached,
  setCached,
  invalidate,
  // favorit
  addFavorite,
  removeFavorite,
  isFavorite,
  listFavorites,
  // monitor
  addMonitor,
  removeMonitor,
  listMonitors,
  allMonitors,
  updateMonitor,
  // history
  addSnapshot,
  getHistory,
  // live
  addLive,
  removeLive,
  removeLiveByHost,
  listLive,
  allLive,
  // guild settings
  setGuildIp,
  getGuildIp,
  clearGuildIp,
  getGuildSetting,
  setGuildChannel,
  clearGuildChannel,
  setLastChartPosted,
  allGuildSettings,
  // voice live
  addVoiceLive,
  removeVoiceLive,
  listVoiceLives,
  allVoiceLives,
  updateVoiceLive,
};
