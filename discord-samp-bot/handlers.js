/**
 * Handler perintah teks & slash command, plus interaksi (button, select menu).
 */

const { MessageFlags, EmbedBuilder, ChannelType, PermissionFlagsBits } = require('discord.js');
const { querySamp } = require('./sampQuery');
const store = require('./store');
const ui = require('./ui');

const QUERY_CONCURRENCY = 5;

/**
 * Resolusi target host:port dengan fallback ke IP default guild.
 * Mengembalikan { host, port, fallback }
 *  - fallback=true jika dipakai dari guild settings
 *  - null jika tidak ada input & tidak ada default
 */
function resolveTarget(args, guildId) {
  const fromArgs = parseHostPortArgs(args || []);
  if (fromArgs) return { ...fromArgs, fallback: false };
  const def = store.getGuildIp(guildId);
  if (def) return { host: def.host, port: def.port, fallback: true };
  return null;
}

function resolveTargetString(str, guildId) {
  if (str) {
    const t = parseHostPortString(str);
    if (t) return { ...t, fallback: false };
  }
  const def = store.getGuildIp(guildId);
  if (def) return { host: def.host, port: def.port, fallback: true };
  return null;
}

const QUERY_TIMEOUT = 4000;

function parseHostPortString(str) {
  if (!str) return null;
  let raw = String(str).trim().replace(/^[<\[]|[>\]]$/g, '');
  let host;
  let port = 7777;
  const idx = raw.lastIndexOf(':');
  if (idx !== -1) {
    host = raw.slice(0, idx);
    const p = parseInt(raw.slice(idx + 1), 10);
    if (!Number.isNaN(p)) port = p;
  } else {
    host = raw;
  }
  if (!host) return null;
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return { host, port };
}

function parseHostPortArgs(args) {
  if (args.length === 0) return null;
  if (args.length === 1) return parseHostPortString(args[0]);
  // 2 argumen: host port
  const host = args[0];
  const port = parseInt(args[1], 10);
  if (Number.isNaN(port)) return parseHostPortString(args[0]);
  if (port < 1 || port > 65535) return null;
  return { host, port };
}

async function fetchServer(host, port, { force = false } = {}) {
  if (!force) {
    const cached = store.getCached(host, port);
    if (cached) return cached;
  }
  const data = await querySamp(host, port, { timeout: QUERY_TIMEOUT });
  store.setCached(host, port, data);
  return data;
}

// ============================================================
// PERINTAH UTAMA: tampilkan info server
// ============================================================
async function showServerInfo(target, { host, port, view = 'o', page = 0, userId, edit = false }) {
  const data = await fetchServer(host, port);
  const isFav = userId ? store.isFavorite(userId, host, port) : false;

  let embed;
  let resolvedPage = page;
  let totalPages = 1;
  if (view === 'p') {
    const r = ui.buildPlayersEmbed(data, page);
    embed = r.embed;
    resolvedPage = r.page;
    totalPages = r.totalPages;
  } else if (view === 'r') {
    embed = ui.buildRulesEmbed(data);
  } else if (view === 'x') {
    embed = ui.buildStatsEmbed(data);
  } else {
    embed = ui.buildOverviewEmbed(data, { isFav });
  }

  const components = ui.buildMainComponents({
    host,
    port,
    isFav,
    view,
    page: resolvedPage,
    totalPages,
  });

  const payload = { embeds: [embed], components };

  if (edit) {
    if (typeof target.edit === 'function') return target.edit(payload);
    if (typeof target.editReply === 'function') return target.editReply(payload);
  }
  if (typeof target.reply === 'function') return target.reply({ ...payload, fetchReply: true });
  if (typeof target.followUp === 'function') return target.followUp(payload);
  return null;
}

// ============================================================
// HANDLER PESAN PREFIX
// ============================================================
async function handlePrefixMessage(message, prefix) {
  if (message.author.bot) return;
  if (!message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/\s+/);
  const command = (args.shift() || '').toLowerCase();

  try {
    if (command === 'ping') {
      await message.reply(`🏓 Pong! WebSocket: \`${message.client.ws.ping}ms\``);
      return;
    }

    if (command === 'help' || command === 'bantuan') {
      await message.reply({ embeds: [ui.buildHelpEmbed(prefix)] });
      return;
    }

    if (command === 'samp' || command === 'server' || command === 'info') {
      const guildId = message.guild ? message.guild.id : null;
      const target = resolveTarget(args, guildId);
      if (!target) {
        await message.reply(
          `Gunakan: \`${prefix}samp <ip>[:port]\`\n` +
          `Contoh: \`${prefix}samp 127.0.0.1:7777\`\n` +
          (guildId ? `Atau set IP default guild dengan \`${prefix}setip <ip:port>\`` : ''),
        );
        return;
      }
      if (target.fallback) {
        await message.channel.send(`📌 Memakai IP default guild: \`${target.host}:${target.port}\``).catch(() => {});
      }
      const loading = await message.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(ui.COLOR.info)
            .setDescription(`⏳ Menghubungi \`${target.host}:${target.port}\` ...`),
        ],
      });
      try {
        await showServerInfo(loading, { ...target, userId: message.author.id, edit: true });
      } catch (err) {
        await loading.edit({
          embeds: [
            new EmbedBuilder()
              .setColor(ui.COLOR.full)
              .setTitle('❌ Gagal mengambil info server')
              .setDescription(
                `Server: \`${target.host}:${target.port}\`\n` +
                `Penyebab: \`${err.message || err}\`\n\n` +
                'Pastikan IP & port benar dan server sedang online.',
              ),
          ],
          components: [],
        });
      }
      return;
    }

    if (command === 'compare' || command === 'banding') {
      const a = parseHostPortString(args[0]);
      const b = parseHostPortString(args[1]);
      if (!a || !b) {
        await message.reply(`Gunakan: \`${prefix}compare <ip1>[:port1] <ip2>[:port2]\``);
        return;
      }
      const loading = await message.reply('⏳ Mengambil data dua server...');
      try {
        const [da, db] = await Promise.all([fetchServer(a.host, a.port), fetchServer(b.host, b.port)]);
        await loading.edit({ content: '', embeds: [ui.buildCompareEmbed(da, db)] });
      } catch (err) {
        await loading.edit(`❌ Gagal: \`${err.message || err}\``);
      }
      return;
    }

    if (command === 'favorit' || command === 'fav') {
      await handleFavoriteText(message, args, prefix);
      return;
    }

    if (command === 'pantau' || command === 'monitor') {
      await handleMonitorText(message, args, prefix);
      return;
    }

    if (command === 'dashboard' || command === 'dash') {
      const loading = await message.reply('⏳ Mengambil status semua favoritmu...');
      const embed = await buildDashboardForUser(message.author.id, message.author.username);
      await loading.edit({
        content: '',
        embeds: [embed],
        components: ui.buildDashboardComponents(message.author.id),
      });
      return;
    }

    if (command === 'cari' || command === 'search') {
      const query = args.join(' ').trim();
      if (!query) {
        await message.reply(`Gunakan: \`${prefix}cari <nickname>\``);
        return;
      }
      const loading = await message.reply(`⏳ Mencari \`${query}\` di server yang kamu pantau & favoritkan...`);
      const hits = await searchPlayer(message.author.id, message.channel.id, query);
      await loading.edit({ content: '', embeds: [ui.buildSearchEmbed(query, hits)] });
      return;
    }

    if (command === 'live') {
      await handleLiveText(message, args, prefix);
      return;
    }

    if (command === 'setip') {
      await handleSetIpText(message, args, prefix);
      return;
    }

    if (command === 'voicelive' || command === 'vlive') {
      await handleVoiceLiveText(message, args, prefix);
      return;
    }
  } catch (err) {
    console.error('[handlePrefixMessage]', err);
    try {
      await message.reply('Terjadi kesalahan internal saat memproses perintah.');
    } catch (_) {}
  }
}

async function handleFavoriteText(message, args, prefix) {
  const sub = (args.shift() || 'list').toLowerCase();
  const userId = message.author.id;

  if (sub === 'list' || sub === 'lihat') {
    const list = store.listFavorites(userId);
    if (list.length === 0) {
      await message.reply(`Kamu belum punya favorit. Tambah dengan \`${prefix}favorit add <ip:port>\` atau klik tombol ⭐ pada hasil \`${prefix}samp\`.`);
      return;
    }
    const embed = new EmbedBuilder()
      .setColor(ui.COLOR.brand)
      .setAuthor({ name: `Favorit ${message.author.username}` })
      .setTitle('⭐  Server Favorit')
      .setDescription(list.map((s, i) => `\`${String(i + 1).padStart(2, '0')}.\` \`${s}\``).join('\n'))
      .setFooter({ text: `Total: ${list.length}/25 • Gunakan +samp <ip:port> untuk membuka` });
    await message.reply({ embeds: [embed] });
    return;
  }

  if (sub === 'add' || sub === 'tambah') {
    const target = parseHostPortString(args[0]);
    if (!target) {
      await message.reply(`Gunakan: \`${prefix}favorit add <ip:port>\``);
      return;
    }
    const r = store.addFavorite(userId, target.host, target.port);
    if (r === 'limit') await message.reply('⚠️ Sudah mencapai batas 25 favorit. Hapus salah satu dulu.');
    else if (r) await message.reply(`⭐ Ditambahkan ke favorit: \`${target.host}:${target.port}\``);
    else await message.reply('Server itu sudah ada di favoritmu.');
    return;
  }

  if (sub === 'hapus' || sub === 'remove' || sub === 'del') {
    const target = parseHostPortString(args[0]);
    if (!target) {
      await message.reply(`Gunakan: \`${prefix}favorit hapus <ip:port>\``);
      return;
    }
    const ok = store.removeFavorite(userId, target.host, target.port);
    await message.reply(ok ? `🗑️ Dihapus: \`${target.host}:${target.port}\`` : 'Server tidak ada di favoritmu.');
    return;
  }

  await message.reply(`Subperintah tidak dikenali. Pakai \`list\`, \`add\`, atau \`hapus\`.`);
}

async function handleMonitorText(message, args, prefix) {
  if (!message.guild) {
    await message.reply('Perintah pantau hanya dapat digunakan di dalam server (guild).');
    return;
  }
  const sub = (args.shift() || 'list').toLowerCase();
  const channelId = message.channel.id;

  if (sub === 'list' || sub === 'lihat') {
    const list = store.listMonitors(channelId);
    if (list.length === 0) {
      await message.reply(`Channel ini belum memantau server manapun. Tambah dengan \`${prefix}pantau add <ip:port>\`.`);
      return;
    }
    const embed = new EmbedBuilder()
      .setColor(ui.COLOR.info)
      .setTitle('🔔  Pantauan Channel Ini')
      .setDescription(list.map((m, i) => `\`${String(i + 1).padStart(2, '0')}.\` \`${m.host}:${m.port}\``).join('\n'))
      .setFooter({ text: `Total: ${list.length}` });
    await message.reply({ embeds: [embed] });
    return;
  }

  if (sub === 'add' || sub === 'tambah') {
    const target = parseHostPortString(args[0]);
    if (!target) {
      await message.reply(`Gunakan: \`${prefix}pantau add <ip:port>\``);
      return;
    }
    const ok = store.addMonitor(channelId, target.host, target.port);
    await message.reply(
      ok
        ? `🔔 Channel ini akan memantau \`${target.host}:${target.port}\`. Notifikasi dikirim saat status berubah.`
        : 'Server itu sudah dipantau di channel ini.',
    );
    return;
  }

  if (sub === 'hapus' || sub === 'remove' || sub === 'del') {
    const target = parseHostPortString(args[0]);
    if (!target) {
      await message.reply(`Gunakan: \`${prefix}pantau hapus <ip:port>\``);
      return;
    }
    const ok = store.removeMonitor(channelId, target.host, target.port);
    await message.reply(ok ? '🗑️ Pantauan dihapus.' : 'Tidak ada pantauan dengan alamat tersebut.');
    return;
  }

  await message.reply('Subperintah tidak dikenali. Pakai `list`, `add`, atau `hapus`.');
}

async function handleLiveText(message, args, prefix) {
  if (!message.guild) {
    await message.reply('Live message hanya bisa di server (guild).');
    return;
  }
  const sub = (args[0] || '').toLowerCase();

  if (sub === 'stop' || sub === 'hapus' || sub === 'list') {
    if (sub === 'list') {
      const list = store.listLive(message.channel.id);
      if (list.length === 0) {
        await message.reply('Channel ini tidak punya live message aktif.');
        return;
      }
      const embed = new EmbedBuilder()
        .setColor(ui.COLOR.info)
        .setTitle('🔴  Live Message Aktif')
        .setDescription(list.map((l) => `• \`${l.host}:${l.port}\` (msg \`${l.messageId}\`)`).join('\n'));
      await message.reply({ embeds: [embed] });
      return;
    }
    const target = parseHostPortString(args[1]);
    if (!target) {
      await message.reply(`Gunakan: \`${prefix}live stop <ip:port>\``);
      return;
    }
    const ok = store.removeLiveByHost(message.channel.id, target.host, target.port);
    await message.reply(ok ? '🛑 Live dihentikan untuk server tersebut.' : 'Tidak ada live aktif untuk server tersebut di channel ini.');
    return;
  }

  const target = parseHostPortString(args[0]);
  if (!target) {
    await message.reply(`Gunakan: \`${prefix}live <ip:port>\` untuk mulai, \`${prefix}live stop <ip:port>\` untuk hentikan, \`${prefix}live list\` untuk daftar.`);
    return;
  }
  await startLiveMessage(message.channel, target.host, target.port, message.client);
  await message.delete().catch(() => {});
}

async function startLiveMessage(channel, host, port, client) {
  let data;
  try {
    data = await fetchServer(host, port, { force: true });
  } catch (err) {
    await channel.send(`❌ Tidak bisa memulai live: \`${err.message || err}\``);
    return null;
  }
  const embed = ui.buildLiveEmbed(data);
  const components = ui.buildMainComponents({ host, port, isFav: false, view: 'o' });
  const sent = await channel.send({ embeds: [embed], components });
  store.addLive(sent.id, channel.id, host, port);
  return sent;
}

async function buildDashboardForUser(userId, username) {
  const list = store.listFavorites(userId);
  const targets = list.map((s) => {
    const idx = s.lastIndexOf(':');
    return { key: s, host: s.slice(0, idx), port: parseInt(s.slice(idx + 1), 10) };
  });

  const results = [];
  for (let i = 0; i < targets.length; i += QUERY_CONCURRENCY) {
    const slice = targets.slice(i, i + QUERY_CONCURRENCY);
    const part = await Promise.all(
      slice.map(async (t) => {
        try {
          const data = await fetchServer(t.host, t.port);
          return { ...t, ok: true, data };
        } catch (err) {
          return { ...t, ok: false, err: err.message };
        }
      }),
    );
    results.push(...part);
  }
  return ui.buildDashboardEmbed(username, results);
}

async function handleSetIpText(message, args, prefix) {
  if (!message.guild) {
    await message.reply('Perintah ini hanya berlaku di dalam server (guild).');
    return;
  }
  const member = message.member;
  if (!member || !member.permissions.has(PermissionFlagsBits.ManageGuild)) {
    await message.reply('🔒 Hanya anggota dengan izin **Manage Server** yang dapat mengubah IP default guild.');
    return;
  }

  const sub = (args[0] || '').toLowerCase();

  if (sub === 'show' || sub === 'lihat' || (!sub && !parseHostPortString(args[0]))) {
    const setting = store.getGuildIp(message.guild.id);
    await message.reply({ embeds: [ui.buildSetIpEmbed(message.guild.name, setting)] });
    return;
  }

  if (sub === 'clear' || sub === 'hapus' || sub === 'reset') {
    const ok = store.clearGuildIp(message.guild.id);
    await message.reply(ok ? '🗑️ IP default guild dihapus.' : 'Guild ini belum punya IP default.');
    return;
  }

  // Mode set: argumen pertama langsung berupa ip:port (tanpa subkata "set")
  let ipArg = args[0];
  if (sub === 'set') ipArg = args[1];
  const target = parseHostPortString(ipArg);
  if (!target) {
    await message.reply(
      `Gunakan: \`${prefix}setip <ip:port>\`, \`${prefix}setip show\`, atau \`${prefix}setip clear\`.\n` +
      `Contoh: \`${prefix}setip play.contoh.com:7777\``,
    );
    return;
  }
  store.setGuildIp(message.guild.id, target.host, target.port, message.author.id);
  await message.reply({
    embeds: [ui.buildSetIpEmbed(message.guild.name, store.getGuildIp(message.guild.id))],
  });
}

async function handleVoiceLiveText(message, args, prefix) {
  if (!message.guild) {
    await message.reply('Voice live hanya bisa di server (guild).');
    return;
  }
  const sub = (args[0] || '').toLowerCase();

  if (sub === 'list' || sub === 'lihat') {
    const list = store.listVoiceLives(message.guild.id);
    await message.reply({
      embeds: [
        ui.buildVoiceLiveListEmbed(list, (id) => message.guild.channels.cache.get(id)),
      ],
    });
    return;
  }

  if (sub === 'stop' || sub === 'hentikan') {
    // Channel asal: voice channel user atau channel ID dari args
    const ch = message.member?.voice?.channel;
    if (!ch) {
      await message.reply('Bergabung dulu ke voice channel yang ingin dihentikan, lalu jalankan perintah ini.');
      return;
    }
    await stopVoiceLive(message.guild, ch.id, message.client);
    await message.reply(`🛑 Voice live di <#${ch.id}> dihentikan.`);
    return;
  }

  // Start mode
  const guildId = message.guild.id;
  const target = resolveTargetString(args[0] === 'start' ? args[1] : args[0], guildId);
  if (!target) {
    await message.reply(
      `Gunakan: \`${prefix}voicelive <ip:port>\` (atau set IP default guild dulu dengan \`${prefix}setip\`).\n` +
      `Lainnya: \`${prefix}voicelive stop\`, \`${prefix}voicelive list\``,
    );
    return;
  }

  const voiceCh = message.member?.voice?.channel;
  if (!voiceCh) {
    await message.reply('Kamu harus bergabung ke voice channel terlebih dahulu, lalu jalankan perintah ini.');
    return;
  }
  if (voiceCh.type !== ChannelType.GuildVoice) {
    await message.reply('Channel saat ini bukan Voice Channel reguler.');
    return;
  }

  const me = message.guild.members.me;
  const perms = voiceCh.permissionsFor(me);
  if (!perms?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.SendMessages])) {
    await message.reply(
      '🔒 Bot butuh izin **View Channel + Manage Channels + Send Messages** pada voice channel ini ' +
      '(Manage Channels untuk rename, Send Messages untuk text-in-VC).',
    );
    return;
  }

  await startVoiceLive(message.guild, voiceCh, target.host, target.port, message);
}

async function startVoiceLive(guild, voiceCh, host, port, replyContext) {
  const exists = store.listVoiceLives(guild.id).find((v) => v.voiceChannelId === voiceCh.id);
  if (exists) {
    await replyContext.reply?.(`Voice live untuk <#${voiceCh.id}> sudah aktif → \`${exists.host}:${exists.port}\``);
    return;
  }

  // Query awal supaya kita punya data untuk embed pertama
  let data;
  try {
    data = await fetchServer(host, port, { force: true });
  } catch (err) {
    await replyContext.reply?.(`❌ Gagal mengambil info server: \`${err.message || err}\``);
    return;
  }

  // Kirim embed di text-in-VC
  const embed = ui.buildVoiceLiveEmbed(data);
  let msg;
  try {
    msg = await voiceCh.send({ embeds: [embed] });
  } catch (err) {
    await replyContext.reply?.(`❌ Tidak bisa kirim pesan ke text-in-VC: \`${err.message || err}\``);
    return;
  }

  // Rename voice channel sekali (simpan nama asli)
  const originalName = voiceCh.name;
  try {
    await voiceCh.setName(ui.buildVoiceChannelName(data, originalName));
  } catch (_) {
    // Rename gagal — tidak fatal, lanjut tanpa rename
  }

  // Set status voice channel (fitur baru Discord, bisa lebih sering)
  try {
    if (typeof voiceCh.setStatus === 'function') {
      await voiceCh.setStatus(ui.buildVoiceStatusString(data));
    }
  } catch (_) {}

  store.addVoiceLive({
    guildId: guild.id,
    voiceChannelId: voiceCh.id,
    host,
    port,
    embedMessageId: msg.id,
    originalName,
  });

  const successEmbed = new EmbedBuilder()
    .setColor(ui.COLOR.online)
    .setTitle('🎙️  Voice Live dimulai')
    .setDescription(
      `**Channel:** <#${voiceCh.id}>\n` +
      `**Server:** \`${host}:${port}\`\n\n` +
      'Bot akan auto-update:\n' +
      '• **Status voice channel** (jam game + cuaca + jumlah pemain) — sering\n' +
      '• **Nama voice channel** — rate-limited Discord (paling cepat ~5 menit)\n' +
      '• **Embed daftar pemain** di text-in-VC — setiap menit\n\n' +
      'Hentikan dengan `+voicelive stop` atau `/voicelive stop`.',
    );
  if (typeof replyContext.reply === 'function') {
    await replyContext.reply({ embeds: [successEmbed] }).catch(() => {});
  } else if (typeof replyContext.editReply === 'function') {
    await replyContext.editReply({ embeds: [successEmbed] }).catch(() => {});
  } else if (typeof replyContext.followUp === 'function') {
    await replyContext.followUp({ embeds: [successEmbed] }).catch(() => {});
  }
}

async function stopVoiceLive(guild, voiceChannelId, client) {
  const entry = store.listVoiceLives(guild.id).find((v) => v.voiceChannelId === voiceChannelId);
  if (!entry) return false;

  const voiceCh = await guild.channels.fetch(voiceChannelId).catch(() => null);
  if (voiceCh) {
    // Restore nama asli
    if (entry.originalName && voiceCh.name !== entry.originalName) {
      voiceCh.setName(entry.originalName).catch(() => {});
    }
    // Clear status
    if (typeof voiceCh.setStatus === 'function') {
      voiceCh.setStatus('').catch(() => {});
    }
    // Hapus embed message
    voiceCh.messages?.fetch(entry.embedMessageId).then((m) => m.delete().catch(() => {})).catch(() => {});
  }
  store.removeVoiceLive(guild.id, voiceChannelId);
  return true;
}

async function searchPlayer(userId, channelId, query) {
  const set = new Map();
  for (const fav of store.listFavorites(userId)) {
    const idx = fav.lastIndexOf(':');
    set.set(fav.toLowerCase(), { host: fav.slice(0, idx), port: parseInt(fav.slice(idx + 1), 10) });
  }
  for (const m of store.listMonitors(channelId)) {
    set.set(`${m.host.toLowerCase()}:${m.port}`, { host: m.host, port: m.port });
  }
  const targets = [...set.values()];
  const q = query.toLowerCase();
  const hits = [];

  for (let i = 0; i < targets.length; i += QUERY_CONCURRENCY) {
    const slice = targets.slice(i, i + QUERY_CONCURRENCY);
    const part = await Promise.all(
      slice.map(async (t) => {
        try {
          const data = await fetchServer(t.host, t.port);
          const matches = (data.players || []).filter((p) => p.name.toLowerCase().includes(q));
          if (matches.length > 0) {
            return { host: t.host, port: t.port, hostname: data.info.hostname, matches };
          }
          return null;
        } catch (_) {
          return null;
        }
      }),
    );
    for (const p of part) if (p) hits.push(p);
  }
  return hits;
}

// ============================================================
// HANDLER SLASH COMMAND
// ============================================================
async function handleSlashCommand(interaction) {
  const name = interaction.commandName;
  const guildId = interaction.guild ? interaction.guild.id : null;

  if (name === 'samp') {
    const ipport = interaction.options.getString('ip', false);
    const target = resolveTargetString(ipport, guildId);
    if (!target) {
      await interaction.reply({
        content: 'Tidak ada IP. Sertakan di parameter `ip` atau set IP default guild dengan `/setip set`.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    await interaction.deferReply();
    try {
      await showServerInfo(interaction, { ...target, userId: interaction.user.id, edit: true });
      if (target.fallback) {
        await interaction.followUp({
          content: `📌 Memakai IP default guild: \`${target.host}:${target.port}\``,
          flags: MessageFlags.Ephemeral,
        }).catch(() => {});
      }
    } catch (err) {
      await interaction.editReply({
        content: `❌ Gagal: \`${err.message || err}\``,
        embeds: [],
        components: [],
      });
    }
    return;
  }

  if (name === 'compare') {
    const a = parseHostPortString(interaction.options.getString('server_a', true));
    const b = parseHostPortString(interaction.options.getString('server_b', true));
    if (!a || !b) {
      await interaction.reply({ content: 'Format alamat tidak valid.', flags: MessageFlags.Ephemeral });
      return;
    }
    await interaction.deferReply();
    try {
      const [da, db] = await Promise.all([fetchServer(a.host, a.port), fetchServer(b.host, b.port)]);
      await interaction.editReply({ embeds: [ui.buildCompareEmbed(da, db)] });
    } catch (err) {
      await interaction.editReply(`❌ Gagal: \`${err.message || err}\``);
    }
    return;
  }

  if (name === 'favorit') {
    const sub = interaction.options.getSubcommand();
    if (sub === 'list') {
      const list = store.listFavorites(interaction.user.id);
      if (list.length === 0) {
        await interaction.reply({ content: 'Kamu belum punya favorit.', flags: MessageFlags.Ephemeral });
        return;
      }
      const embed = new EmbedBuilder()
        .setColor(ui.COLOR.brand)
        .setTitle('⭐  Server Favoritmu')
        .setDescription(list.map((s, i) => `\`${String(i + 1).padStart(2, '0')}.\` \`${s}\``).join('\n'));
      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
      return;
    }
    const ipport = interaction.options.getString('ip', true);
    const target = parseHostPortString(ipport);
    if (!target) {
      await interaction.reply({ content: 'Format alamat tidak valid.', flags: MessageFlags.Ephemeral });
      return;
    }
    if (sub === 'add') {
      const r = store.addFavorite(interaction.user.id, target.host, target.port);
      const msg = r === 'limit' ? '⚠️ Maksimal 25 favorit.' : r ? `⭐ Ditambahkan: \`${target.host}:${target.port}\`` : 'Sudah ada di favorit.';
      await interaction.reply({ content: msg, flags: MessageFlags.Ephemeral });
    } else if (sub === 'hapus') {
      const ok = store.removeFavorite(interaction.user.id, target.host, target.port);
      await interaction.reply({ content: ok ? '🗑️ Dihapus.' : 'Tidak ditemukan di favorit.', flags: MessageFlags.Ephemeral });
    }
    return;
  }

  if (name === 'pantau') {
    if (!interaction.guild) {
      await interaction.reply({ content: 'Hanya bisa di server (guild).', flags: MessageFlags.Ephemeral });
      return;
    }
    const sub = interaction.options.getSubcommand();
    if (sub === 'list') {
      const list = store.listMonitors(interaction.channel.id);
      if (list.length === 0) {
        await interaction.reply({ content: 'Channel ini tidak memantau server manapun.', flags: MessageFlags.Ephemeral });
        return;
      }
      const embed = new EmbedBuilder()
        .setColor(ui.COLOR.info)
        .setTitle('🔔  Pantauan Channel Ini')
        .setDescription(list.map((m) => `• \`${m.host}:${m.port}\``).join('\n'));
      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
      return;
    }
    const ipport = interaction.options.getString('ip', false);
    const target = resolveTargetString(ipport, guildId);
    if (!target) {
      await interaction.reply({
        content: 'Tidak ada IP. Sertakan parameter `ip` atau set IP default guild dengan `/setip set`.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (sub === 'add') {
      const ok = store.addMonitor(interaction.channel.id, target.host, target.port);
      await interaction.reply({
        content: ok
          ? `🔔 Channel ini akan memantau \`${target.host}:${target.port}\`.${target.fallback ? '\n📌 _IP default guild dipakai._' : ''}`
          : 'Sudah dipantau.',
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'hapus') {
      const ok = store.removeMonitor(interaction.channel.id, target.host, target.port);
      await interaction.reply({
        content: ok ? '🗑️ Pantauan dihapus.' : 'Tidak ditemukan.',
        flags: MessageFlags.Ephemeral,
      });
    }
    return;
  }

  if (name === 'dashboard') {
    await interaction.deferReply();
    const embed = await buildDashboardForUser(interaction.user.id, interaction.user.username);
    await interaction.editReply({
      embeds: [embed],
      components: ui.buildDashboardComponents(interaction.user.id),
    });
    return;
  }

  if (name === 'cari') {
    const q = interaction.options.getString('nick', true);
    await interaction.deferReply();
    const channelId = interaction.channel ? interaction.channel.id : '';
    const hits = await searchPlayer(interaction.user.id, channelId, q);
    await interaction.editReply({ embeds: [ui.buildSearchEmbed(q, hits)] });
    return;
  }

  if (name === 'live') {
    if (!interaction.guild) {
      await interaction.reply({ content: 'Hanya bisa di server (guild).', flags: MessageFlags.Ephemeral });
      return;
    }
    const sub = interaction.options.getSubcommand();
    if (sub === 'stop') {
      const ipport = interaction.options.getString('ip', false);
      const target = resolveTargetString(ipport, guildId);
      if (!target) {
        await interaction.reply({ content: 'Sertakan parameter `ip` atau set IP default guild.', flags: MessageFlags.Ephemeral });
        return;
      }
      const ok = store.removeLiveByHost(interaction.channel.id, target.host, target.port);
      await interaction.reply({
        content: ok ? '🛑 Live dihentikan.' : 'Tidak ada live aktif untuk server ini.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (sub === 'list') {
      const list = store.listLive(interaction.channel.id);
      if (list.length === 0) {
        await interaction.reply({ content: 'Tidak ada live message aktif di channel ini.', flags: MessageFlags.Ephemeral });
        return;
      }
      const embed = new EmbedBuilder()
        .setColor(ui.COLOR.info)
        .setTitle('🔴  Live Message Aktif')
        .setDescription(list.map((l) => `• \`${l.host}:${l.port}\``).join('\n'));
      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
      return;
    }
    // start
    const ipport = interaction.options.getString('ip', false);
    const target = resolveTargetString(ipport, guildId);
    if (!target) {
      await interaction.reply({
        content: 'Sertakan parameter `ip` atau set IP default guild dengan `/setip set`.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    await interaction.reply({
      content: target.fallback
        ? `🔴 Memulai live message... (📌 IP default guild \`${target.host}:${target.port}\`)`
        : '🔴 Memulai live message...',
      flags: MessageFlags.Ephemeral,
    });
    await startLiveMessage(interaction.channel, target.host, target.port, interaction.client);
    return;
  }

  if (name === 'setip') {
    if (!interaction.guild) {
      await interaction.reply({ content: 'Hanya bisa di server (guild).', flags: MessageFlags.Ephemeral });
      return;
    }
    const sub = interaction.options.getSubcommand();
    if (sub === 'show') {
      const setting = store.getGuildIp(interaction.guild.id);
      await interaction.reply({ embeds: [ui.buildSetIpEmbed(interaction.guild.name, setting)] });
      return;
    }
    // set / clear butuh permission
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.reply({
        content: '🔒 Hanya anggota dengan izin **Manage Server** yang dapat mengubah IP default guild.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (sub === 'clear') {
      const ok = store.clearGuildIp(interaction.guild.id);
      await interaction.reply({
        content: ok ? '🗑️ IP default guild dihapus.' : 'Guild ini belum punya IP default.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (sub === 'set') {
      const ipport = interaction.options.getString('ip', true);
      const target = parseHostPortString(ipport);
      if (!target) {
        await interaction.reply({ content: 'Format alamat tidak valid.', flags: MessageFlags.Ephemeral });
        return;
      }
      store.setGuildIp(interaction.guild.id, target.host, target.port, interaction.user.id);
      await interaction.reply({
        embeds: [ui.buildSetIpEmbed(interaction.guild.name, store.getGuildIp(interaction.guild.id))],
      });
      return;
    }
  }

  if (name === 'voicelive') {
    if (!interaction.guild) {
      await interaction.reply({ content: 'Voice live hanya bisa di server (guild).', flags: MessageFlags.Ephemeral });
      return;
    }
    const sub = interaction.options.getSubcommand();
    if (sub === 'list') {
      const list = store.listVoiceLives(interaction.guild.id);
      await interaction.reply({
        embeds: [ui.buildVoiceLiveListEmbed(list, (id) => interaction.guild.channels.cache.get(id))],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (sub === 'stop') {
      const voiceCh = interaction.member?.voice?.channel;
      if (!voiceCh) {
        await interaction.reply({ content: 'Bergabung dulu ke voice channel yang ingin dihentikan.', flags: MessageFlags.Ephemeral });
        return;
      }
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const ok = await stopVoiceLive(interaction.guild, voiceCh.id, interaction.client);
      await interaction.editReply(ok ? `🛑 Voice live di <#${voiceCh.id}> dihentikan.` : 'Tidak ada voice live aktif di channel ini.');
      return;
    }
    // start
    const voiceCh = interaction.member?.voice?.channel;
    if (!voiceCh) {
      await interaction.reply({ content: 'Bergabung dulu ke voice channel yang akan dipakai untuk live.', flags: MessageFlags.Ephemeral });
      return;
    }
    if (voiceCh.type !== ChannelType.GuildVoice) {
      await interaction.reply({ content: 'Channel ini bukan Voice Channel reguler.', flags: MessageFlags.Ephemeral });
      return;
    }
    const me = interaction.guild.members.me;
    const perms = voiceCh.permissionsFor(me);
    if (!perms?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.SendMessages])) {
      await interaction.reply({
        content: '🔒 Bot butuh izin **View Channel + Manage Channels + Send Messages** pada voice channel ini.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const ipport = interaction.options.getString('ip', false);
    const target = resolveTargetString(ipport, guildId);
    if (!target) {
      await interaction.reply({
        content: 'Sertakan parameter `ip` atau set IP default guild dengan `/setip set`.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await startVoiceLive(interaction.guild, voiceCh, target.host, target.port, interaction);
    return;
  }

  if (name === 'help') {
    await interaction.reply({ embeds: [ui.buildHelpEmbed('+')] });
    return;
  }
}

// ============================================================
// HANDLER AUTOCOMPLETE (saran dari favorit user)
// ============================================================
async function handleAutocomplete(interaction) {
  try {
    const focused = interaction.options.getFocused(true);
    if (focused.name !== 'ip' && focused.name !== 'server_a' && focused.name !== 'server_b') {
      await interaction.respond([]);
      return;
    }
    const userId = interaction.user.id;
    const favs = store.listFavorites(userId);
    const term = String(focused.value || '').toLowerCase();
    const suggestions = favs
      .filter((f) => !term || f.toLowerCase().includes(term))
      .slice(0, 25)
      .map((f) => ({ name: `⭐ ${f}`.slice(0, 100), value: f }));
    await interaction.respond(suggestions);
  } catch (_) {
    try { await interaction.respond([]); } catch (_) {}
  }
}

// ============================================================
// HANDLER MODAL SUBMIT (Quick Search)
// ============================================================
async function handleModalSubmit(interaction) {
  if (interaction.customId !== 'm:qs:submit') return;
  const ipport = interaction.fields.getTextInputValue('ipport');
  const target = parseHostPortString(ipport);
  if (!target) {
    await interaction.reply({ content: 'Format alamat tidak valid.', flags: MessageFlags.Ephemeral });
    return;
  }
  await interaction.deferReply();
  try {
    await showServerInfo(interaction, { ...target, userId: interaction.user.id, edit: true });
  } catch (err) {
    await interaction.editReply({ content: `❌ ${err.message || err}`, embeds: [], components: [] });
  }
}

// ============================================================
// HANDLER INTERAKSI: BUTTON & SELECT MENU
// ============================================================
async function handleComponentInteraction(interaction) {
  // === Custom button non-server ===
  if (interaction.isButton()) {
    if (interaction.customId === 'm:qs') {
      await interaction.showModal(ui.buildQuickSearchModal());
      return;
    }
    if (interaction.customId.startsWith('d:')) {
      await handleDashboardComponent(interaction);
      return;
    }
  }

  const parsed = ui.parseCid(interaction.customId);
  if (!parsed) return;
  const { action, host, port, extra } = parsed;
  if (!host || !Number.isInteger(port)) return;

  // Refresh & ganti view: edit message asal
  if (interaction.isStringSelectMenu() && action === 'view') {
    const view = interaction.values[0];
    await interaction.deferUpdate();
    try {
      await showServerInfo(interaction, {
        host,
        port,
        view,
        page: 0,
        userId: interaction.user.id,
        edit: true,
      });
    } catch (err) {
      await interaction.editReply({ content: `❌ ${err.message || err}`, embeds: [], components: [] });
    }
    return;
  }

  if (interaction.isButton()) {
    if (action === 'rf') {
      // Refresh: invalidate cache lalu render ulang dgn view sebelumnya
      const view = extra || 'o';
      store.invalidate(host, port);
      await interaction.deferUpdate();
      try {
        await showServerInfo(interaction, { host, port, view, userId: interaction.user.id, edit: true });
      } catch (err) {
        await interaction.editReply({ content: `❌ ${err.message || err}`, embeds: [], components: [] });
      }
      return;
    }

    if (action === 'pp' || action === 'pn') {
      const curPage = parseInt(extra, 10) || 0;
      const newPage = action === 'pn' ? curPage + 1 : curPage - 1;
      await interaction.deferUpdate();
      try {
        await showServerInfo(interaction, {
          host, port, view: 'p', page: newPage, userId: interaction.user.id, edit: true,
        });
      } catch (err) {
        await interaction.editReply({ content: `❌ ${err.message || err}`, embeds: [], components: [] });
      }
      return;
    }

    if (action === 'f') {
      const userId = interaction.user.id;
      let msg;
      if (store.isFavorite(userId, host, port)) {
        store.removeFavorite(userId, host, port);
        msg = `🗑️ \`${host}:${port}\` dihapus dari favorit.`;
      } else {
        const r = store.addFavorite(userId, host, port);
        msg = r === 'limit'
          ? '⚠️ Maksimal 25 favorit. Hapus salah satu dulu.'
          : `⭐ \`${host}:${port}\` ditambahkan ke favorit.`;
      }
      await interaction.reply({ content: msg, flags: MessageFlags.Ephemeral });
      // Update tombol favorit pada pesan asal
      try {
        const isFav = store.isFavorite(userId, host, port);
        // Render ulang overview dgn tombol favorit baru — pakai data tercache
        const data = store.getCached(host, port);
        if (data) {
          const components = ui.buildMainComponents({ host, port, isFav, view: 'o' });
          await interaction.message.edit({ components });
        }
      } catch (_) {}
      return;
    }

    if (action === 'c') {
      const embed = new EmbedBuilder()
        .setColor(ui.COLOR.info)
        .setTitle('🔗  Hubungkan ke Server')
        .setDescription(
          `**Alamat:** \`${host}:${port}\`\n` +
          `**Protokol SA-MP:** ${'`samp://' + host + ':' + port + '`'}\n\n` +
          'Salin teks di atas, lalu tempel di kolom **Add Server** pada launcher SA-MP / open.mp.\n' +
          'Atau klik link launcher (jika tersedia di OS-mu):',
        );
      await interaction.reply({
        embeds: [embed],
        content: `samp://${host}:${port}`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (action === 'mon') {
      if (!interaction.guild) {
        await interaction.reply({ content: 'Pantau hanya bisa di server (guild).', flags: MessageFlags.Ephemeral });
        return;
      }
      const channelId = interaction.channel.id;
      const exists = store.listMonitors(channelId).some(
        (m) => m.host.toLowerCase() === host.toLowerCase() && m.port === port,
      );
      if (exists) {
        store.removeMonitor(channelId, host, port);
        await interaction.reply({ content: `🔕 Pantauan \`${host}:${port}\` dihapus dari channel ini.`, flags: MessageFlags.Ephemeral });
      } else {
        store.addMonitor(channelId, host, port);
        await interaction.reply({
          content: `🔔 Channel ini sekarang memantau \`${host}:${port}\`. Notifikasi dikirim saat status berubah.`,
          flags: MessageFlags.Ephemeral,
        });
      }
      return;
    }

    if (action === 'hi') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      try {
        const data = await fetchServer(host, port);
        const history = store.getHistory(host, port);
        await interaction.editReply({ embeds: [ui.buildHistoryEmbed(data, history)] });
      } catch (err) {
        await interaction.editReply({ content: `❌ ${err.message || err}` });
      }
      return;
    }

    if (action === 'lv') {
      if (!interaction.guild) {
        await interaction.reply({ content: 'Live hanya bisa di server (guild).', flags: MessageFlags.Ephemeral });
        return;
      }
      const exists = store.listLive(interaction.channel.id).some(
        (l) => l.host.toLowerCase() === host.toLowerCase() && l.port === port,
      );
      if (exists) {
        store.removeLiveByHost(interaction.channel.id, host, port);
        await interaction.reply({ content: `🛑 Live untuk \`${host}:${port}\` dihentikan di channel ini.`, flags: MessageFlags.Ephemeral });
      } else {
        await interaction.reply({ content: '🔴 Memulai live message di channel ini...', flags: MessageFlags.Ephemeral });
        await startLiveMessage(interaction.channel, host, port, interaction.client);
      }
      return;
    }
  }
}

async function handleDashboardComponent(interaction) {
  // customId pattern: "d:<sub>:<userId>"
  const parts = interaction.customId.split(':');
  const sub = parts[1];
  const userId = parts[2];

  if (sub === 'rf') {
    await interaction.deferUpdate();
    const embed = await buildDashboardForUser(userId, interaction.user.username);
    await interaction.editReply({
      embeds: [embed],
      components: ui.buildDashboardComponents(userId),
    });
    return;
  }

  if (sub === 'rd') {
    const list = store.listFavorites(userId);
    if (list.length === 0) {
      await interaction.reply({ content: 'Kamu belum punya favorit.', flags: MessageFlags.Ephemeral });
      return;
    }
    const pick = list[Math.floor(Math.random() * list.length)];
    const idx = pick.lastIndexOf(':');
    const host = pick.slice(0, idx);
    const port = parseInt(pick.slice(idx + 1), 10);
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      await showServerInfo(interaction, { host, port, userId, edit: true });
    } catch (err) {
      await interaction.editReply({ content: `❌ ${err.message || err}` });
    }
    return;
  }
}

module.exports = {
  handlePrefixMessage,
  handleSlashCommand,
  handleComponentInteraction,
  handleAutocomplete,
  handleModalSubmit,
  fetchServer,
};
