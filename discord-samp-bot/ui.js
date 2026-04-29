/**
 * Pembangun embed & komponen UI Discord (button, select menu).
 * Semua teks berbahasa Indonesia.
 */

const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');
const chart = require('./chart');

const PLAYERS_PER_PAGE = 15;

const COLOR = {
  online: 0x22c55e,    // hijau
  password: 0xf59e0b,  // amber
  full: 0xef4444,      // merah
  offline: 0x6b7280,   // abu
  info: 0x3b82f6,      // biru
  brand: 0x7c3aed,     // ungu (header)
};

const STATUS_BAR = (cur, max, len = 14) => {
  if (!max || max <= 0) return '`░░░░░░░░░░░░░░`';
  const filled = Math.min(len, Math.round((cur / max) * len));
  return `\`${'█'.repeat(filled)}${'░'.repeat(len - filled)}\``;
};

function escapeMd(str) {
  return String(str).replace(/[\\*_`~|>]/g, (m) => `\\${m}`);
}

function truncate(str, max) {
  if (!str) return '';
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

function statusEmoji(info) {
  if (!info) return '⚫';
  if (info.password) return '🔒';
  if (info.players >= info.maxPlayers && info.maxPlayers > 0) return '🔴';
  return '🟢';
}

function statusColor(info) {
  if (!info) return COLOR.offline;
  if (info.password) return COLOR.password;
  if (info.players >= info.maxPlayers && info.maxPlayers > 0) return COLOR.full;
  return COLOR.online;
}

function buildOverviewEmbed(data, { isFav } = {}) {
  const { info, rules, ping, ip, port, host } = data;
  const fillBar = STATUS_BAR(info.players, info.maxPlayers);
  const fillPct = info.maxPlayers > 0 ? Math.round((info.players / info.maxPlayers) * 100) : 0;

  const embed = new EmbedBuilder()
    .setColor(statusColor(info))
    .setAuthor({ name: 'SA-MP Server Info' })
    .setTitle(`${statusEmoji(info)} ${truncate(info.hostname || 'Server Tanpa Nama', 240)}`)
    .setDescription(
      [
        `\`\`\`yaml`,
        `Alamat   : ${ip}:${port}${host !== ip ? `  (${host})` : ''}`,
        `Status   : ${info.password ? 'Berpassword' : 'Online'}`,
        `Latensi  : ${ping} ms`,
        `\`\`\``,
      ].join('\n'),
    )
    .addFields(
      { name: '🕹️  Gamemode', value: info.gamemode ? `\`${truncate(info.gamemode, 80)}\`` : '`-`', inline: true },
      { name: '🌐  Bahasa', value: info.language ? `\`${truncate(info.language, 80)}\`` : '`-`', inline: true },
      { name: '🧩  Versi', value: rules.version ? `\`${truncate(rules.version, 80)}\`` : '`-`', inline: true },
      {
        name: '👥  Pemain',
        value: `${fillBar} **${info.players}** / ${info.maxPlayers} (${fillPct}%)`,
        inline: false,
      },
    );

  const extras = [];
  if (rules.mapname) extras.push({ name: '🗺️  Peta', value: `\`${truncate(rules.mapname, 80)}\``, inline: true });
  if (rules.worldtime) extras.push({ name: '🕒  Waktu Dunia', value: `\`${rules.worldtime}\``, inline: true });
  if (rules.weather) extras.push({ name: '☁️  Cuaca', value: `\`${rules.weather}\``, inline: true });
  if (rules.lagcomp) extras.push({ name: '⚙️  LagComp', value: `\`${rules.lagcomp}\``, inline: true });
  if (rules.weburl) extras.push({ name: '🔗  Website', value: truncate(rules.weburl, 200), inline: true });
  if (extras.length) embed.addFields(extras);

  embed.setFooter({
    text: `${isFav ? '⭐ Favorit • ' : ''}Klik tombol untuk berinteraksi • Diperbarui`,
  }).setTimestamp(new Date());

  return embed;
}

function buildPlayersEmbed(data, page = 0) {
  const { info, players, ip, port } = data;
  const sorted = [...(players || [])].sort((a, b) => b.score - a.score);
  const totalPages = Math.max(1, Math.ceil(sorted.length / PLAYERS_PER_PAGE));
  const safePage = Math.min(Math.max(0, page), totalPages - 1);
  const slice = sorted.slice(safePage * PLAYERS_PER_PAGE, (safePage + 1) * PLAYERS_PER_PAGE);

  const lines = slice.map((p, i) => {
    const rank = safePage * PLAYERS_PER_PAGE + i + 1;
    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `\`#${String(rank).padStart(2, '0')}\``;
    return `${medal}  **${escapeMd(p.name)}** — \`${p.score}\` skor`;
  });

  const embed = new EmbedBuilder()
    .setColor(statusColor(info))
    .setAuthor({ name: 'SA-MP • Daftar Pemain' })
    .setTitle(`${statusEmoji(info)} ${truncate(info.hostname || 'Server', 240)}`)
    .setDescription(`\`${ip}:${port}\` • Total online: **${info.players}** / ${info.maxPlayers}`);

  if (info.players === 0) {
    embed.addFields({ name: 'Pemain', value: '_Server kosong, tidak ada pemain online._' });
  } else if (info.players > 100) {
    embed.addFields({
      name: 'Pemain',
      value: 'Server memiliki **lebih dari 100 pemain**. Protokol SA-MP tidak menyediakan daftar lengkap untuk kondisi ini.',
    });
  } else if (sorted.length === 0) {
    embed.addFields({ name: 'Pemain', value: '_Tidak dapat mengambil daftar pemain (server menolak query)._' });
  } else {
    embed.addFields({ name: `Halaman ${safePage + 1} dari ${totalPages}`, value: lines.join('\n') });
  }

  embed.setFooter({ text: `${sorted.length} pemain dimuat • Klik tombol untuk navigasi` })
    .setTimestamp(new Date());

  return { embed, totalPages, page: safePage };
}

function buildRulesEmbed(data) {
  const { info, rules, ip, port } = data;
  const entries = Object.entries(rules);
  const embed = new EmbedBuilder()
    .setColor(COLOR.info)
    .setAuthor({ name: 'SA-MP • Aturan Server' })
    .setTitle(`📜 ${truncate(info.hostname || 'Server', 240)}`)
    .setDescription(`\`${ip}:${port}\``);

  if (entries.length === 0) {
    embed.addFields({ name: 'Aturan', value: '_Server tidak menyediakan rules._' });
  } else {
    // Pisah dalam beberapa field jika panjang
    let chunk = '';
    let chunkIndex = 1;
    for (const [k, v] of entries) {
      const line = `**${escapeMd(k)}** → \`${truncate(String(v), 100)}\`\n`;
      if (chunk.length + line.length > 1000) {
        embed.addFields({ name: `Aturan (bagian ${chunkIndex++})`, value: chunk });
        chunk = '';
      }
      chunk += line;
    }
    if (chunk) embed.addFields({ name: `Aturan${chunkIndex > 1 ? ` (bagian ${chunkIndex})` : ''}`, value: chunk });
  }

  embed.setFooter({ text: 'Diambil langsung dari server' }).setTimestamp(new Date());
  return embed;
}

function buildStatsEmbed(data) {
  const { info, rules, ping, ip, port } = data;
  const fillPct = info.maxPlayers > 0 ? ((info.players / info.maxPlayers) * 100).toFixed(1) : '0';
  const slotsLeft = Math.max(0, info.maxPlayers - info.players);

  const embed = new EmbedBuilder()
    .setColor(COLOR.brand)
    .setAuthor({ name: 'SA-MP • Statistik' })
    .setTitle(`📊 ${truncate(info.hostname || 'Server', 240)}`)
    .setDescription(`\`${ip}:${port}\``)
    .addFields(
      { name: '📡 Latensi', value: `\`${ping} ms\``, inline: true },
      { name: '🎯 Slot Terisi', value: `\`${fillPct}%\``, inline: true },
      { name: '🪑 Slot Kosong', value: `\`${slotsLeft}\``, inline: true },
      { name: '🔐 Password', value: info.password ? '`Ya`' : '`Tidak`', inline: true },
      { name: '🧩 Versi', value: `\`${rules.version || '-'}\``, inline: true },
      { name: '⚙️ LagComp', value: `\`${rules.lagcomp || '-'}\``, inline: true },
    )
    .setFooter({ text: 'Snapshot saat ini' })
    .setTimestamp(new Date());

  return embed;
}

function buildCompareEmbed(a, b) {
  const fmt = (d) =>
    [
      `${statusEmoji(d.info)}  **${truncate(d.info.hostname || '-', 60)}**`,
      `\`${d.ip}:${d.port}\``,
      `🕹️ ${truncate(d.info.gamemode || '-', 40)}`,
      `🌐 ${truncate(d.info.language || '-', 30)}`,
      `👥 **${d.info.players}** / ${d.info.maxPlayers}`,
      `📡 ${d.ping} ms`,
      `🗺️ ${truncate(d.rules.mapname || '-', 30)}`,
      `🧩 ${d.rules.version || '-'}`,
    ].join('\n');

  return new EmbedBuilder()
    .setColor(COLOR.brand)
    .setAuthor({ name: 'SA-MP • Perbandingan Server' })
    .setTitle('⚔️  Perbandingan Server')
    .addFields(
      { name: '🅰️  Server A', value: fmt(a), inline: true },
      { name: '🅱️  Server B', value: fmt(b), inline: true },
    )
    .setFooter({ text: 'Snapshot side-by-side' })
    .setTimestamp(new Date());
}

// ============================================================
// COMPONENTS
// ============================================================

/**
 * customId scheme: s:<action>:<host>:<port>[:extra]
 *  actions:
 *    o = overview, p = players, r = rules, x = stats
 *    f = toggle favorit, c = connect link
 *    pp / pn = page prev / next
 *    rf = refresh
 */
function cid(action, host, port, extra = '') {
  let id = `s:${action}:${host}:${port}`;
  if (extra !== '') id += `:${extra}`;
  if (id.length > 100) id = id.slice(0, 100);
  return id;
}

function parseCid(customId) {
  const parts = customId.split(':');
  if (parts[0] !== 's') return null;
  return {
    action: parts[1],
    host: parts[2],
    port: parseInt(parts[3], 10),
    extra: parts.slice(4).join(':'),
  };
}

function buildMainComponents({ host, port, isFav, view = 'o', page = 0, totalPages = 1 } = {}) {
  // Row 1: select menu pilih tampilan
  const select = new StringSelectMenuBuilder()
    .setCustomId(cid('view', host, port))
    .setPlaceholder('🎛️  Pilih tampilan...')
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel('Ringkasan')
        .setDescription('Info utama server')
        .setValue('o')
        .setEmoji('📋')
        .setDefault(view === 'o'),
      new StringSelectMenuOptionBuilder()
        .setLabel('Daftar Pemain')
        .setDescription('Lihat pemain online beserta skor')
        .setValue('p')
        .setEmoji('👥')
        .setDefault(view === 'p'),
      new StringSelectMenuOptionBuilder()
        .setLabel('Aturan Server')
        .setDescription('Mapname, weather, weburl, dst')
        .setValue('r')
        .setEmoji('📜')
        .setDefault(view === 'r'),
      new StringSelectMenuOptionBuilder()
        .setLabel('Statistik')
        .setDescription('Persentase slot, ping, dll')
        .setValue('x')
        .setEmoji('📊')
        .setDefault(view === 'x'),
    );
  const rowSelect = new ActionRowBuilder().addComponents(select);

  // Row 2: aksi cepat
  const refreshBtn = new ButtonBuilder()
    .setCustomId(cid('rf', host, port, view))
    .setLabel('Refresh')
    .setStyle(ButtonStyle.Primary)
    .setEmoji('🔄');

  const favBtn = new ButtonBuilder()
    .setCustomId(cid('f', host, port))
    .setLabel(isFav ? 'Hapus Favorit' : 'Favorit')
    .setStyle(isFav ? ButtonStyle.Secondary : ButtonStyle.Success)
    .setEmoji('⭐');

  const connectBtn = new ButtonBuilder()
    .setCustomId(cid('c', host, port))
    .setLabel('Hubungkan')
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('🔗');

  const monitorBtn = new ButtonBuilder()
    .setCustomId(cid('mon', host, port))
    .setLabel('Pantau Channel')
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('🔔');

  const historyBtn = new ButtonBuilder()
    .setCustomId(cid('hi', host, port))
    .setLabel('Riwayat 24j')
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('📈');

  const liveBtn = new ButtonBuilder()
    .setCustomId(cid('lv', host, port))
    .setLabel('Live')
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('🔴');

  const rowAction = new ActionRowBuilder().addComponents(refreshBtn, favBtn, connectBtn, monitorBtn);
  const rowExtra = new ActionRowBuilder().addComponents(historyBtn, liveBtn);

  const rows = [rowSelect, rowAction, rowExtra];

  // Row 3: navigasi halaman pemain (hanya jika view = players & multi-page)
  if (view === 'p' && totalPages > 1) {
    const prev = new ButtonBuilder()
      .setCustomId(cid('pp', host, port, String(page)))
      .setLabel('Sebelumnya')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('⬅️')
      .setDisabled(page <= 0);
    const indicator = new ButtonBuilder()
      .setCustomId(cid('pi', host, port, String(page)))
      .setLabel(`Halaman ${page + 1}/${totalPages}`)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true);
    const next = new ButtonBuilder()
      .setCustomId(cid('pn', host, port, String(page)))
      .setLabel('Berikutnya')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('➡️')
      .setDisabled(page >= totalPages - 1);
    rows.push(new ActionRowBuilder().addComponents(prev, indicator, next));
  }

  return rows;
}

function buildLiveEmbed(data, { isFav } = {}) {
  const embed = buildOverviewEmbed(data, { isFav });
  embed.setAuthor({ name: '🔴  LIVE • SA-MP Server' });
  embed.setFooter({ text: '🔴 LIVE • Auto-update setiap menit' });
  return embed;
}

/**
 * Embed khusus voice live: list pemain prominent, jam game, cuaca, peta.
 */
function buildVoiceLiveEmbed(data) {
  const { info, rules, players, ip, port, ping } = data;
  const fillBar = STATUS_BAR(info.players, info.maxPlayers, 18);
  const fillPct = info.maxPlayers > 0 ? Math.round((info.players / info.maxPlayers) * 100) : 0;

  const embed = new EmbedBuilder()
    .setColor(statusColor(info))
    .setAuthor({ name: '🎙️  VOICE LIVE • SA-MP Server' })
    .setTitle(`${statusEmoji(info)} ${truncate(info.hostname || 'Server', 240)}`)
    .setDescription(
      `\`\`\`yaml\n` +
      `Alamat   : ${ip}:${port}\n` +
      `Status   : ${info.password ? 'Berpassword' : 'Online'}\n` +
      `Latensi  : ${ping} ms\n` +
      `\`\`\``,
    );

  embed.addFields(
    { name: '🕒  Jam dalam Game', value: `\`${rules.worldtime || '-'}\``, inline: true },
    { name: '☁️  Cuaca', value: `\`${rules.weather || '-'}\``, inline: true },
    { name: '🗺️  Peta', value: `\`${truncate(rules.mapname || '-', 30)}\``, inline: true },
    { name: '🕹️  Gamemode', value: `\`${truncate(info.gamemode || '-', 30)}\``, inline: true },
    { name: '🌐  Bahasa', value: `\`${truncate(info.language || '-', 30)}\``, inline: true },
    { name: '🧩  Versi', value: `\`${rules.version || '-'}\``, inline: true },
    {
      name: `👥  Pemain Online`,
      value: `${fillBar} **${info.players}** / ${info.maxPlayers} (${fillPct}%)`,
      inline: false,
    },
  );

  // Daftar pemain — tampilkan banyak supaya kerasa "live streaming"
  if (info.players > 100) {
    embed.addFields({
      name: '📜  Daftar Pemain',
      value: '_Server > 100 pemain — daftar tidak tersedia (batasan protokol SA-MP)._',
    });
  } else if (!players || players.length === 0) {
    embed.addFields({
      name: '📜  Daftar Pemain',
      value: info.players === 0 ? '_Server kosong._' : '_Daftar pemain tidak tersedia._',
    });
  } else {
    const sorted = [...players].sort((a, b) => b.score - a.score);
    const top = sorted.slice(0, 30);
    let chunk1 = '';
    let chunk2 = '';
    top.forEach((p, i) => {
      const rank = i + 1;
      const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `\`#${String(rank).padStart(2, '0')}\``;
      const line = `${medal} **${escapeMd(p.name)}** \`${p.score}\`\n`;
      if (i < 15) chunk1 += line;
      else chunk2 += line;
    });
    embed.addFields({ name: `📜  Pemain (top ${top.length})`, value: chunk1 || '_-_', inline: true });
    if (chunk2) embed.addFields({ name: '​', value: chunk2, inline: true });
    if (sorted.length > 30) {
      embed.addFields({
        name: '​',
        value: `…dan **${sorted.length - 30}** pemain lainnya`,
        inline: false,
      });
    }
  }

  embed.setFooter({ text: '🎙️ VOICE LIVE • Stream auto-update tiap menit' }).setTimestamp(new Date());
  return embed;
}

/**
 * String pendek untuk Voice Channel Status (max ~500 char, target singkat).
 * Format: "🕒 14:30 • ☁️ Sunny • 👥 47/100"
 */
function buildVoiceStatusString(data) {
  if (!data || !data.info) return '⚫ Offline';
  const parts = [];
  if (data.rules.worldtime) parts.push(`🕒 ${data.rules.worldtime}`);
  if (data.rules.weather) parts.push(`☁️ ${data.rules.weather}`);
  parts.push(`👥 ${data.info.players}/${data.info.maxPlayers}`);
  return parts.join(' • ').slice(0, 500);
}

/**
 * Nama Voice Channel saat live aktif. Diatur jarang karena rate limit Discord.
 * Format: "🟢 ServerName 47/100"
 */
function buildVoiceChannelName(data, originalName) {
  if (!data || !data.info) return `⚫ ${originalName || 'Offline'}`;
  const emoji = statusEmoji(data.info);
  const short = truncate(data.info.hostname || originalName || 'Server', 60);
  const count = `${data.info.players}/${data.info.maxPlayers}`;
  // Discord channel name max 100 chars
  return truncate(`${emoji} ${short} ${count}`, 100);
}

function buildHistoryEmbed(data, history) {
  const { info, ip, port } = data;
  const embed = new EmbedBuilder()
    .setColor(COLOR.brand)
    .setAuthor({ name: 'SA-MP • Riwayat 24 Jam' })
    .setTitle(`📈 ${truncate(info.hostname || 'Server', 240)}`)
    .setDescription(`\`${ip}:${port}\``);

  if (!history || history.length < 2) {
    embed.addFields({
      name: 'Riwayat',
      value:
        '_Belum ada cukup data._ Tambahkan server ke pantauan channel atau live message agar bot mengumpulkan snapshot setiap menit. ' +
        'Setelah beberapa jam, grafik akan muncul di sini.',
    });
    return embed;
  }

  const players = history.map((h) => (h.online ? h.players : 0));
  const peak = Math.max(...players);
  const low = Math.min(...players);
  const avg = Math.round(players.reduce((a, b) => a + b, 0) / players.length);
  const uptimePct = Math.round((history.filter((h) => h.online).length / history.length) * 100);
  const first = history[0].ts;
  const last = history[history.length - 1].ts;

  embed.addFields(
    { name: '🎯 Puncak', value: `\`${peak}\` pemain`, inline: true },
    { name: '📉 Terendah', value: `\`${low}\` pemain`, inline: true },
    { name: '➖ Rata-rata', value: `\`${avg}\` pemain`, inline: true },
    { name: '🟢 Uptime', value: `\`${uptimePct}%\``, inline: true },
    { name: '🧮 Sample', value: `\`${history.length}\``, inline: true },
    {
      name: '🕒 Rentang',
      value: `<t:${Math.floor(first / 1000)}:R> → <t:${Math.floor(last / 1000)}:R>`,
      inline: true,
    },
  );

  const url = chart.buildPlayerChartUrl(history, info.hostname || `${ip}:${port}`);
  if (url) embed.setImage(url);
  embed.setFooter({ text: 'Snapshot dikumpulkan dari pantauan channel & live message' }).setTimestamp(new Date());
  return embed;
}

function buildDashboardEmbed(username, results) {
  // results: [{ key:"host:port", host, port, ok, data?, err? }]
  const totalServers = results.length;
  const onlineCount = results.filter((r) => r.ok).length;
  const totalPlayers = results.reduce((a, r) => a + (r.ok ? r.data.info.players : 0), 0);

  const embed = new EmbedBuilder()
    .setColor(COLOR.brand)
    .setAuthor({ name: `Dashboard • ${username}` })
    .setTitle('📊  Server Favoritmu')
    .setDescription(
      `🟢 **${onlineCount}** / ${totalServers} online • 👥 total **${totalPlayers}** pemain`,
    );

  if (totalServers === 0) {
    embed.addFields({
      name: 'Belum ada favorit',
      value: 'Tambah dengan tombol ⭐ pada hasil `+samp`, atau `+favorit add <ip:port>`.',
    });
    return embed;
  }

  const sorted = [...results].sort((a, b) => {
    const ap = a.ok ? a.data.info.players : -1;
    const bp = b.ok ? b.data.info.players : -1;
    return bp - ap;
  });

  const lines = sorted.map((r, i) => {
    const idx = `\`#${String(i + 1).padStart(2, '0')}\``;
    if (!r.ok) return `${idx} ⚫ \`${r.host}:${r.port}\` — _offline / timeout_`;
    const d = r.data;
    const emoji = statusEmoji(d.info);
    const fillBar = STATUS_BAR(d.info.players, d.info.maxPlayers, 8);
    return (
      `${idx} ${emoji} **${truncate(d.info.hostname || '-', 38)}** ${fillBar} ` +
      `\`${d.info.players}/${d.info.maxPlayers}\`\n` +
      `      └ \`${r.host}:${r.port}\` • 🕹️ ${truncate(d.info.gamemode || '-', 24)} • 🌐 ${truncate(d.info.language || '-', 16)}`
    );
  });

  // Bagi per chunk supaya tidak melewati 1024
  let chunk = '';
  let chunkIdx = 0;
  for (const line of lines) {
    if (chunk.length + line.length + 1 > 1000) {
      embed.addFields({ name: chunkIdx === 0 ? 'Server' : `Server (lanj.)`, value: chunk });
      chunk = '';
      chunkIdx += 1;
    }
    chunk += line + '\n';
  }
  if (chunk) embed.addFields({ name: chunkIdx === 0 ? 'Server' : 'Server (lanj.)', value: chunk });

  embed.setFooter({ text: 'Diurutkan berdasar jumlah pemain' }).setTimestamp(new Date());
  return embed;
}

function buildSearchEmbed(query, hits) {
  // hits: [{ host, port, hostname, matches: [{name, score}] }]
  const embed = new EmbedBuilder()
    .setColor(COLOR.info)
    .setAuthor({ name: 'SA-MP • Pencarian Pemain' })
    .setTitle(`🔍 Hasil untuk \`${truncate(query, 60)}\``);

  if (!hits || hits.length === 0) {
    embed.setDescription('_Tidak ditemukan pemain dengan nama tersebut di server yang kamu pantau / favoritkan._');
    return embed;
  }

  embed.setDescription(`Ditemukan di **${hits.length}** server:`);

  for (const hit of hits.slice(0, 10)) {
    const list = hit.matches
      .slice(0, 8)
      .map((p) => `• **${escapeMd(p.name)}** \`${p.score}\` skor`)
      .join('\n');
    embed.addFields({
      name: `${truncate(hit.hostname || '-', 60)}  \`${hit.host}:${hit.port}\``,
      value: list || '_-_',
    });
  }
  if (hits.length > 10) {
    embed.setFooter({ text: `Menampilkan 10 dari ${hits.length} server` });
  }
  return embed;
}

function buildDashboardComponents(userId) {
  const refresh = new ButtonBuilder()
    .setCustomId(`d:rf:${userId}`)
    .setLabel('Refresh')
    .setStyle(ButtonStyle.Primary)
    .setEmoji('🔄');
  const random = new ButtonBuilder()
    .setCustomId(`d:rd:${userId}`)
    .setLabel('Acak')
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('🎲');
  const search = new ButtonBuilder()
    .setCustomId(`m:qs`)
    .setLabel('Cari Server Lain')
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('🔎');
  return [new ActionRowBuilder().addComponents(refresh, random, search)];
}

function buildQuickSearchModal() {
  const modal = new ModalBuilder()
    .setCustomId('m:qs:submit')
    .setTitle('Cari Server SA-MP');
  const input = new TextInputBuilder()
    .setCustomId('ipport')
    .setLabel('IP atau host:port')
    .setPlaceholder('contoh: 51.83.190.100:7777')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMinLength(3)
    .setMaxLength(120);
  modal.addComponents(new ActionRowBuilder().addComponents(input));
  return modal;
}

function buildSetIpEmbed(guildName, setting) {
  if (!setting) {
    return new EmbedBuilder()
      .setColor(COLOR.offline)
      .setAuthor({ name: 'Konfigurasi Guild' })
      .setTitle('📌  Belum ada IP default')
      .setDescription(
        'Guild ini belum mengonfigurasi IP server default. ' +
        'Set dengan `/setip set ip:<host:port>` atau `+setip <host:port>` (perlu izin **Manage Server**).',
      );
  }
  return new EmbedBuilder()
    .setColor(COLOR.brand)
    .setAuthor({ name: `Konfigurasi • ${guildName || 'Guild'}` })
    .setTitle('📌  IP Default Guild')
    .setDescription(
      `**Server default:** \`${setting.host}:${setting.port}\`\n\n` +
      `Sekarang setiap perintah \`+samp\`, \`+live\`, \`+pantau add\`, dll. tanpa argumen IP akan otomatis pakai server ini.`,
    )
    .addFields(
      { name: '👤 Diatur oleh', value: `<@${setting.setBy}>`, inline: true },
      { name: '🕒 Sejak', value: `<t:${Math.floor(setting.setAt / 1000)}:R>`, inline: true },
    )
    .setFooter({ text: 'Hapus dengan /setip clear (perlu izin Manage Server)' });
}

function buildWeeklyChartEmbed(data, history, days = 7) {
  const { info, ip, port } = data || { info: {}, ip: '', port: 0 };
  const embed = new EmbedBuilder()
    .setColor(COLOR.brand)
    .setAuthor({ name: `SA-MP • Statistik ${days} Hari Terakhir` })
    .setTitle(`📈 ${truncate(info?.hostname || `${ip}:${port}` || 'Server', 240)}`)
    .setDescription(ip ? `\`${ip}:${port}\`` : '');

  if (!history || history.length < 2) {
    embed.addFields({
      name: 'Data belum cukup',
      value:
        '_Bot baru mulai mengumpulkan snapshot._ ' +
        `Setelah server ini dipantau / di-live selama beberapa jam, grafik ${days} hari akan tersedia.`,
    });
    return embed;
  }

  const players = history.map((h) => (h.online ? h.players : 0));
  const peak = Math.max(...players);
  const low = Math.min(...players);
  const avg = Math.round(players.reduce((a, b) => a + b, 0) / players.length);
  const uptimePct = Math.round((history.filter((h) => h.online).length / history.length) * 100);
  const first = history[0].ts;
  const last = history[history.length - 1].ts;

  // Cari jam puncak (group by hour-of-day)
  const byHour = Array(24).fill(null).map(() => ({ sum: 0, count: 0 }));
  for (const h of history) {
    const d = new Date(h.ts);
    const hr = d.getHours();
    byHour[hr].sum += h.online ? h.players : 0;
    byHour[hr].count += 1;
  }
  let peakHour = -1;
  let peakHourAvg = -1;
  byHour.forEach((b, i) => {
    if (b.count === 0) return;
    const a = b.sum / b.count;
    if (a > peakHourAvg) { peakHourAvg = a; peakHour = i; }
  });

  embed.addFields(
    { name: '🎯 Puncak', value: `\`${peak}\` pemain`, inline: true },
    { name: '📉 Terendah', value: `\`${low}\` pemain`, inline: true },
    { name: '➖ Rata-rata', value: `\`${avg}\` pemain`, inline: true },
    { name: '🟢 Uptime', value: `\`${uptimePct}%\``, inline: true },
    { name: '🧮 Sample', value: `\`${history.length}\``, inline: true },
    {
      name: '⏰ Jam Tersibuk',
      value: peakHour >= 0
        ? `\`${String(peakHour).padStart(2, '0')}:00\` (avg \`${Math.round(peakHourAvg)}\`)`
        : '`-`',
      inline: true,
    },
    {
      name: '🕒 Rentang',
      value: `<t:${Math.floor(first / 1000)}:f> → <t:${Math.floor(last / 1000)}:f>`,
      inline: false,
    },
  );

  const url = chart.buildPlayerChartUrl(history, info?.hostname || `${ip}:${port}`);
  if (url) embed.setImage(url);
  embed.setFooter({ text: `Snapshot ${days} hari • Auto-post via /setchannel grafik` }).setTimestamp(new Date());
  return embed;
}

function buildChannelSettingsEmbed(guildName, setting) {
  const lines = [];
  lines.push(`**📌 IP Default:** ${setting?.defaultHost ? `\`${setting.defaultHost}:${setting.defaultPort}\`` : '_belum di-set_'}`);
  lines.push(`**📈 Channel Grafik:** ${setting?.chartChannelId ? `<#${setting.chartChannelId}>` : '_belum di-set_'}`);
  lines.push(`**💬 Channel Chat Bridge:** ${setting?.chatChannelId ? `<#${setting.chatChannelId}>` : '_belum di-set_'}`);
  if (setting?.lastChartPostedAt) {
    lines.push(`**🕒 Chart terakhir dipost:** <t:${Math.floor(setting.lastChartPostedAt / 1000)}:R>`);
  }
  return new EmbedBuilder()
    .setColor(COLOR.brand)
    .setAuthor({ name: `Konfigurasi • ${guildName || 'Guild'}` })
    .setTitle('⚙️  Pengaturan Guild')
    .setDescription(lines.join('\n'))
    .addFields(
      { name: 'Set IP default', value: '`/setip set ip:<host:port>`' },
      { name: 'Set channel grafik', value: '`/setchannel grafik channel:<#channel>`' },
      { name: 'Set channel chat bridge', value: '`/setchannel chat channel:<#channel>` (akan generate webhook URL)' },
    )
    .setFooter({ text: 'Hapus dengan /setchannel ... clear' });
}

function buildChatBridgeInstructionEmbed(webhookUrl) {
  const pawnSnippet =
    '```pawn\n' +
    '// === Tempel di gamemode kamu (butuh plugin HTTP) ===\n' +
    '#include <a_http>   // atau plugin "requests"\n\n' +
    'public OnPlayerText(playerid, text[]) {\n' +
    '    new name[MAX_PLAYER_NAME];\n' +
    '    GetPlayerName(playerid, name, sizeof(name));\n' +
    '    new payload[600];\n' +
    '    format(payload, sizeof(payload),\n' +
    '        "{\\"username\\":\\"%s\\",\\"content\\":\\"%s\\"}", name, text);\n' +
    '    HTTP(playerid, HTTP_POST,\n' +
    '         "URL_WEBHOOK_DI_BAWAH",\n' +
    '         payload,\n' +
    '         "OnHTTPDone");\n' +
    '    return 1;\n' +
    '}\n```';

  return new EmbedBuilder()
    .setColor(COLOR.brand)
    .setAuthor({ name: 'Chat Bridge SA-MP → Discord' })
    .setTitle('💬  Webhook Chat Bridge Aktif')
    .setDescription(
      '✅ Channel sudah disiapkan. Selanjutnya **admin server SA-MP** harus tempel kode ini di gamemode-nya ' +
      'supaya setiap chat ingame otomatis muncul di Discord.\n\n' +
      `**🔗 URL Webhook:**\n\`\`\`${webhookUrl}\`\`\``,
    )
    .addFields(
      { name: '📜 Sample Pawn (gamemode SA-MP)', value: pawnSnippet.slice(0, 1000) },
      {
        name: '⚠️  Catatan Penting',
        value:
          '• **Bot Discord TIDAK BISA membaca chat dari IP+port saja** — protokol query SA-MP tidak expose chat.\n' +
          '• Cara satu-satunya: admin server tempel kode di gamemode (butuh plugin HTTP, mis. `requests` atau `a_http`).\n' +
          '• URL webhook ini bersifat **rahasia** — siapa pun yang punya URL bisa kirim pesan ke channel-mu.\n' +
          '• Hapus dengan `/setchannel chat clear` (akan menghapus webhook & memutus bridge).',
      },
    )
    .setFooter({ text: 'Webhook telah dibuat di channel target' });
}

function buildVoiceLiveListEmbed(entries, channelResolver) {
  const embed = new EmbedBuilder()
    .setColor(COLOR.brand)
    .setAuthor({ name: 'Voice Live Aktif' })
    .setTitle('🎙️  Voice Live di Guild Ini');
  if (!entries || entries.length === 0) {
    embed.setDescription('_Belum ada voice live aktif. Gunakan `/voicelive start` untuk memulai._');
    return embed;
  }
  const lines = entries.map((v, i) => {
    const ch = channelResolver(v.voiceChannelId);
    const chName = ch ? `<#${v.voiceChannelId}>` : `\`${v.voiceChannelId}\``;
    return `\`#${String(i + 1).padStart(2, '0')}\` ${chName} → \`${v.host}:${v.port}\``;
  });
  embed.setDescription(lines.join('\n'));
  return embed;
}

function buildWelcomeEmbed(prefix) {
  return new EmbedBuilder()
    .setColor(COLOR.brand)
    .setAuthor({ name: 'Bot Info SA-MP • Bahasa Indonesia' })
    .setTitle('🎉  Terima kasih sudah mengundang saya!')
    .setDescription(
      `Saya menampilkan informasi server **SA-MP / open.mp** lengkap dengan tombol & menu interaktif.\n\n` +
      `**Mulai sekarang:**\n` +
      `• Ketik \`${prefix}samp <ip:port>\` atau gunakan \`/samp\`\n` +
      `• Klik tombol pada hasil untuk berinteraksi\n` +
      `• Aktifkan \`${prefix}pantau add <ip:port>\` untuk notifikasi otomatis\n` +
      `• Ketik \`${prefix}help\` untuk panduan lengkap`,
    )
    .addFields(
      { name: '🎛️  UI Modern', value: 'Select menu, button, modal, paginasi', inline: true },
      { name: '🔴  Live Message', value: 'Embed yang otomatis update', inline: true },
      { name: '📈  Riwayat 24j', value: 'Grafik aktivitas pemain', inline: true },
      { name: '🔔  Pantau', value: 'Notif join/leave & status', inline: true },
      { name: '⭐  Favorit', value: 'Simpan server pribadi', inline: true },
      { name: '🔍  Cari Pemain', value: 'Temukan teman lintas server', inline: true },
    )
    .setFooter({ text: `Prefix: ${prefix}  •  Slash command: /` });
}

function buildHelpEmbed(prefix) {
  return new EmbedBuilder()
    .setColor(COLOR.brand)
    .setAuthor({ name: 'Bot Info SA-MP • Bahasa Indonesia' })
    .setTitle('📚  Panduan Penggunaan')
    .setDescription(
      `Halo! Saya menampilkan informasi server **SA-MP / open.mp** secara real-time, lengkap dengan tombol interaktif & menu.\n\n` +
      `**Prefix:** \`${prefix}\` (atau gunakan slash command \`/\`)`,
    )
    .addFields(
      {
        name: `${prefix}samp <ip>[:port]`,
        value: 'Tampilkan info server lengkap dengan tombol interaktif.\nContoh: `+samp play.contoh.com:7777`',
      },
      {
        name: `${prefix}compare <ip1>[:port1] <ip2>[:port2]`,
        value: 'Bandingkan dua server berdampingan.',
      },
      {
        name: `${prefix}favorit list | add <ip:port> | hapus <ip:port>`,
        value: 'Kelola server favoritmu (max 25).',
      },
      {
        name: `${prefix}pantau add <ip:port> | hapus <ip:port> | list`,
        value: 'Pantau server di channel ini & dapat notifikasi saat status berubah / pemain join/leave.',
      },
      {
        name: `${prefix}live <ip:port>  •  ${prefix}live stop <ip:port>  •  ${prefix}live list`,
        value: 'Kirim embed status server yang **otomatis update** setiap menit.',
      },
      {
        name: `${prefix}voicelive <ip:port>  •  ${prefix}voicelive stop  •  ${prefix}voicelive list`,
        value:
          '🎙️ **Voice Live Streaming** — masuk ke voice channel, jalankan perintah ini, ' +
          'bot akan update **status VC** (jam game + cuaca + pemain), **nama VC** (rate-limited), ' +
          'dan embed daftar pemain di **text-in-VC**.',
      },
      {
        name: `${prefix}setip <ip:port>  •  ${prefix}setip show  •  ${prefix}setip clear`,
        value:
          '📌 Atur **IP default guild** (butuh izin Manage Server). ' +
          'Setelah di-set, semua perintah samp tanpa argumen IP otomatis pakai server ini.',
      },
      {
        name: `${prefix}dashboard`,
        value: 'Tampilkan semua favoritmu beserta status & jumlah pemain real-time.',
      },
      {
        name: `${prefix}cari <nickname>`,
        value: 'Cari pemain dengan nickname tertentu di server pantauan & favorit.',
      },
      { name: `${prefix}ping`, value: 'Cek bot hidup.' },
      { name: `${prefix}help`, value: 'Tampilkan panduan ini.' },
    )
    .addFields({
      name: '🎛️  Tombol Interaktif pada `+samp`',
      value:
        '🔄 **Refresh** • muat ulang data\n' +
        '⭐ **Favorit** • simpan ke favoritmu\n' +
        '🔗 **Hubungkan** • dapatkan link `samp://`\n' +
        '🔔 **Pantau Channel** • aktifkan notifikasi\n' +
        '📈 **Riwayat 24j** • grafik aktivitas pemain\n' +
        '🔴 **Live** • toggle live message di channel\n' +
        '🎛️ **Select Menu** • ganti tampilan (Ringkasan / Pemain / Aturan / Statistik)',
    })
    .addFields({
      name: '✨  Fitur Lain',
      value:
        '• **Slash autocomplete** — `/samp` menyarankan IP dari favoritmu\n' +
        '• **Quick Search Modal** — tombol 🔎 di dashboard untuk cari server cepat\n' +
        '• **Player diff detection** — bot tahu siapa join / keluar saat memantau\n' +
        '• **Random favorit** — tombol 🎲 di dashboard pilih server acak',
    })
    .setFooter({ text: 'v2.5 • Live • Riwayat • Dashboard • Pencarian Pemain' });
}

module.exports = {
  COLOR,
  PLAYERS_PER_PAGE,
  buildOverviewEmbed,
  buildPlayersEmbed,
  buildRulesEmbed,
  buildStatsEmbed,
  buildCompareEmbed,
  buildLiveEmbed,
  buildVoiceLiveEmbed,
  buildVoiceStatusString,
  buildVoiceChannelName,
  buildHistoryEmbed,
  buildDashboardEmbed,
  buildSearchEmbed,
  buildSetIpEmbed,
  buildVoiceLiveListEmbed,
  buildDashboardComponents,
  buildQuickSearchModal,
  buildWelcomeEmbed,
  buildMainComponents,
  buildHelpEmbed,
  cid,
  parseCid,
  statusEmoji,
  statusColor,
  truncate,
  escapeMd,
};
