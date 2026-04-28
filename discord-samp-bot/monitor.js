/**
 * Loop background:
 *   1. Snapshot semua server unik (gabungan monitor + live + favorit) → store.history
 *   2. Untuk tiap monitor: deteksi perubahan online/offline + delta pemain + join/leave
 *   3. Untuk tiap live message: update embed di Discord
 *
 * Satu query per server per tick (di-cache supaya monitor + live tidak query 2x).
 */

const { EmbedBuilder } = require('discord.js');
const store = require('./store');
const ui = require('./ui');
const { querySamp } = require('./sampQuery');

const SIGNIFICANT_DELTA = 5;     // notif ketika |Δ pemain| ≥ ini
const MAX_JOIN_LEAVE_LIST = 6;   // batas nama yang ditampilkan di notif

let interval = null;

function uniqueTargets() {
  const set = new Map(); // key: "host:port" lower
  for (const m of store.allMonitors()) {
    set.set(`${m.host.toLowerCase()}:${m.port}`, { host: m.host, port: m.port });
  }
  for (const l of store.allLive()) {
    set.set(`${l.host.toLowerCase()}:${l.port}`, { host: l.host, port: l.port });
  }
  for (const v of store.allVoiceLives()) {
    set.set(`${v.host.toLowerCase()}:${v.port}`, { host: v.host, port: v.port });
  }
  return [...set.values()];
}

async function tick(client) {
  const targets = uniqueTargets();
  const results = new Map(); // key: "host:port" lower -> { ok, data?, err? }

  // 1) Query semua server unik secara paralel (dengan limiter sederhana)
  const CONCURRENCY = 5;
  for (let i = 0; i < targets.length; i += CONCURRENCY) {
    const slice = targets.slice(i, i + CONCURRENCY);
    await Promise.all(
      slice.map(async (t) => {
        const key = `${t.host.toLowerCase()}:${t.port}`;
        try {
          const data = await querySamp(t.host, t.port, { timeout: 4000 });
          store.setCached(t.host, t.port, data);
          store.addSnapshot(t.host, t.port, data.info.players, true);
          results.set(key, { ok: true, data });
        } catch (err) {
          store.addSnapshot(t.host, t.port, 0, false);
          results.set(key, { ok: false, err });
        }
      }),
    );
  }

  // 2) Update monitor (notifikasi)
  await Promise.all(store.allMonitors().map((m) => handleMonitor(client, m, results)));

  // 3) Update live messages
  await Promise.all(store.allLive().map((l) => handleLive(client, l, results)));

  // 4) Update voice lives (status, name, embed di text-in-VC)
  await Promise.all(store.allVoiceLives().map((v) => handleVoiceLive(client, v, results)));
}

const VC_RENAME_MIN_INTERVAL_MS = 5 * 60 * 1000; // hindari rate limit

async function handleVoiceLive(client, entry, results) {
  const key = `${entry.host.toLowerCase()}:${entry.port}`;
  const r = results.get(key);
  if (!r) return;

  try {
    const guild = await client.guilds.fetch(entry.guildId).catch(() => null);
    if (!guild) {
      store.removeVoiceLive(entry.guildId, entry.voiceChannelId);
      return;
    }
    const voiceCh = await guild.channels.fetch(entry.voiceChannelId).catch(() => null);
    if (!voiceCh) {
      store.removeVoiceLive(entry.guildId, entry.voiceChannelId);
      return;
    }

    // 4a) Update embed di text-in-VC
    try {
      const message = await voiceCh.messages?.fetch(entry.embedMessageId).catch(() => null);
      if (message) {
        let embed;
        if (r.ok) {
          embed = ui.buildVoiceLiveEmbed(r.data);
        } else {
          embed = new EmbedBuilder()
            .setColor(ui.COLOR.full)
            .setAuthor({ name: '🎙️  VOICE LIVE • SA-MP Server' })
            .setTitle(`⚫  ${entry.host}:${entry.port}`)
            .setDescription(`Server tidak merespons.\nError: \`${r.err.message || r.err}\``)
            .setFooter({ text: '🎙️ VOICE LIVE • Auto-update setiap menit' })
            .setTimestamp(new Date());
        }
        await message.edit({ embeds: [embed] }).catch(() => {});
      } else {
        // Pesan dihapus user → kirim baru
        const data = r.ok ? r.data : null;
        const fresh = data
          ? ui.buildVoiceLiveEmbed(data)
          : new EmbedBuilder().setColor(ui.COLOR.full).setTitle(`⚫ ${entry.host}:${entry.port}`).setDescription('Server tidak merespons.');
        const sent = await voiceCh.send({ embeds: [fresh] }).catch(() => null);
        if (sent) store.updateVoiceLive(entry, { embedMessageId: sent.id });
      }
    } catch (_) {}

    // 4b) Update status voice channel (cepat, lebih sering OK)
    if (typeof voiceCh.setStatus === 'function') {
      const newStatus = r.ok ? ui.buildVoiceStatusString(r.data) : '⚫ Offline';
      if (newStatus !== entry.lastStatus) {
        try {
          await voiceCh.setStatus(newStatus);
          store.updateVoiceLive(entry, { lastStatus: newStatus });
        } catch (_) {}
      }
    }

    // 4c) Rename voice channel (rate limited — hanya jika cukup lama & ada perubahan)
    const now = Date.now();
    if (r.ok && now - (entry.lastRename || 0) > VC_RENAME_MIN_INTERVAL_MS) {
      const newName = ui.buildVoiceChannelName(r.data, entry.originalName);
      if (newName !== voiceCh.name) {
        try {
          await voiceCh.setName(newName);
          store.updateVoiceLive(entry, { lastRename: now, lastPlayers: r.data.info.players });
        } catch (_) {
          // Rate-limited or no permission — skip silently
        }
      }
    }
  } catch (err) {
    console.error('[monitor.handleVoiceLive]', err.message);
  }
}

async function handleMonitor(client, monitor, results) {
  const key = `${monitor.host.toLowerCase()}:${monitor.port}`;
  const r = results.get(key);
  if (!r) return;

  if (!r.ok) {
    if (monitor.lastOnline === true) {
      await postNotif(client, monitor.channelId, {
        color: ui.COLOR.full,
        title: '🔴  Server tidak merespons',
        description: `\`${monitor.host}:${monitor.port}\`\n${monitor.lastHostname ? `**${ui.truncate(monitor.lastHostname, 100)}**` : ''}`,
        extra: `Error: \`${r.err.message || r.err}\``,
      });
    }
    store.updateMonitor(monitor, { lastOnline: false });
    return;
  }

  const data = r.data;
  const wasOnline = monitor.lastOnline;
  const wasPlayers = monitor.lastPlayers;
  const wasNames = Array.isArray(monitor.lastPlayerNames) ? monitor.lastPlayerNames : null;
  const nowPlayers = data.info.players;
  const nowNames = (data.players || []).map((p) => p.name);

  // Server kembali online setelah down
  if (wasOnline === false) {
    await postNotif(client, monitor.channelId, {
      color: ui.COLOR.online,
      title: '🟢  Server kembali online',
      description: `\`${monitor.host}:${monitor.port}\`\n**${ui.truncate(data.info.hostname, 100)}**`,
      data,
    });
  }

  // Delta pemain signifikan
  if (wasOnline === true && wasPlayers !== null && Math.abs(nowPlayers - wasPlayers) >= SIGNIFICANT_DELTA) {
    const arrow = nowPlayers > wasPlayers ? '📈' : '📉';
    await postNotif(client, monitor.channelId, {
      color: nowPlayers > wasPlayers ? ui.COLOR.online : ui.COLOR.password,
      title: `${arrow}  Aktivitas pemain berubah`,
      description: `\`${monitor.host}:${monitor.port}\`\n**${ui.truncate(data.info.hostname, 100)}**`,
      extra: `**${wasPlayers}** → **${nowPlayers}** pemain`,
      data,
    });
  }

  // Diff join/leave (jika kedua list player tersedia)
  if (wasNames && nowNames.length > 0 && wasNames.length > 0) {
    const oldSet = new Set(wasNames);
    const newSet = new Set(nowNames);
    const joined = nowNames.filter((n) => !oldSet.has(n));
    const left = wasNames.filter((n) => !newSet.has(n));
    if (joined.length > 0 || left.length > 0) {
      const lines = [];
      if (joined.length > 0) {
        lines.push(
          `🟢 **Bergabung (${joined.length})**\n` +
            joined.slice(0, MAX_JOIN_LEAVE_LIST).map((n) => `• ${ui.escapeMd(n)}`).join('\n') +
            (joined.length > MAX_JOIN_LEAVE_LIST ? `\n• …dan ${joined.length - MAX_JOIN_LEAVE_LIST} lainnya` : ''),
        );
      }
      if (left.length > 0) {
        lines.push(
          `🔻 **Keluar (${left.length})**\n` +
            left.slice(0, MAX_JOIN_LEAVE_LIST).map((n) => `• ${ui.escapeMd(n)}`).join('\n') +
            (left.length > MAX_JOIN_LEAVE_LIST ? `\n• …dan ${left.length - MAX_JOIN_LEAVE_LIST} lainnya` : ''),
        );
      }
      await postNotif(client, monitor.channelId, {
        color: ui.COLOR.info,
        title: '👥  Aktivitas pemain',
        description: `\`${monitor.host}:${monitor.port}\``,
        extra: lines.join('\n\n'),
      });
    }
  }

  store.updateMonitor(monitor, {
    lastOnline: true,
    lastPlayers: nowPlayers,
    lastHostname: data.info.hostname,
    lastPlayerNames: nowNames,
  });
}

async function handleLive(client, live, results) {
  const key = `${live.host.toLowerCase()}:${live.port}`;
  const r = results.get(key);
  if (!r) return;

  try {
    const channel = await client.channels.fetch(live.channelId).catch(() => null);
    if (!channel || !channel.isTextBased()) {
      store.removeLive(live.messageId);
      return;
    }
    const message = await channel.messages.fetch(live.messageId).catch(() => null);
    if (!message) {
      // Pesan dihapus user, hentikan live
      store.removeLive(live.messageId);
      return;
    }

    let embed;
    if (r.ok) {
      embed = ui.buildLiveEmbed(r.data, { isFav: false });
    } else {
      embed = new EmbedBuilder()
        .setColor(ui.COLOR.full)
        .setAuthor({ name: '🔴  LIVE • SA-MP Server' })
        .setTitle(`⚫  ${live.host}:${live.port}`)
        .setDescription(`Server tidak merespons.\nError: \`${r.err.message || r.err}\``)
        .setFooter({ text: '🔴 LIVE • Auto-update setiap menit' })
        .setTimestamp(new Date());
    }
    await message.edit({ embeds: [embed] }).catch(() => {});
  } catch (err) {
    console.error('[monitor.handleLive]', err.message);
  }
}

async function postNotif(client, channelId, { color, title, description, data, extra }) {
  try {
    const channel = await client.channels.fetch(channelId).catch(() => null);
    if (!channel || !channel.isTextBased()) return;

    const embed = new EmbedBuilder()
      .setColor(color)
      .setAuthor({ name: 'Pantau Server SA-MP' })
      .setTitle(title)
      .setDescription(description)
      .setTimestamp(new Date());

    if (data) {
      embed.addFields(
        { name: '👥 Pemain', value: `${data.info.players}/${data.info.maxPlayers}`, inline: true },
        { name: '🕹️ Gamemode', value: ui.truncate(data.info.gamemode || '-', 50), inline: true },
        { name: '📡 Ping', value: `${data.ping} ms`, inline: true },
      );
    }
    if (extra) embed.addFields({ name: 'Detail', value: extra });

    await channel.send({ embeds: [embed] });
  } catch (err) {
    console.error('[monitor.postNotif]', err.message);
  }
}

function start(client, intervalSec = 60) {
  stop();
  // Jalankan tick segera (dengan delay kecil supaya client siap)
  setTimeout(() => {
    tick(client).catch((err) => console.error('[monitor.tick]', err));
  }, 5_000);
  interval = setInterval(() => {
    tick(client).catch((err) => console.error('[monitor.tick]', err));
  }, intervalSec * 1000);
  console.log(`[monitor] aktif, interval ${intervalSec}s, target awal: ${uniqueTargets().length} server unik`);
}

function stop() {
  if (interval) {
    clearInterval(interval);
    interval = null;
  }
}

module.exports = { start, stop, tick };
