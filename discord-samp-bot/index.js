/**
 * Bot Discord Modern - Info Server SAMP (San Andreas Multiplayer)
 *
 * Fitur:
 *   • UI: embed modern, progress bar slot, warna dinamis, codeblock yaml
 *   • Tombol: Refresh, Favorit, Hubungkan, Pantau, Riwayat 24j, Live
 *   • Select Menu: ganti tampilan (Ringkasan / Pemain / Aturan / Statistik)
 *   • Modal Quick Search: input IP via popup form
 *   • Slash Autocomplete: saran IP dari favoritmu
 *   • Paginasi pemain (15/halaman) dengan medali top-3
 *   • Compare 2 server side-by-side
 *   • Dashboard: semua favoritmu + status real-time
 *   • Pencarian pemain lintas server (favorit + pantauan)
 *   • Live Message: embed auto-update tiap menit
 *   • History 24-jam dengan grafik QuickChart
 *   • Monitor: notif online/offline + delta pemain + join/leave detection
 *   • Welcome embed saat bot join guild baru
 *   • Cache TTL + persistensi data.json
 */

require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  Partials,
  ActivityType,
  MessageFlags,
} = require('discord.js');

const handlers = require('./handlers');
const monitor = require('./monitor');
const ui = require('./ui');

const PREFIX = process.env.PREFIX || '+';
const TOKEN = process.env.DISCORD_TOKEN;
const MONITOR_INTERVAL = parseInt(process.env.MONITOR_INTERVAL || '60', 10);

if (!TOKEN) {
  console.error('[FATAL] DISCORD_TOKEN belum di-set. Salin .env.example menjadi .env lalu isi token bot Discord-mu.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel],
});

const onReady = (c) => {
  console.log(`[OK] Bot login sebagai ${c.user.tag}`);
  c.user.setPresence({
    activities: [{ name: `${PREFIX}help • /samp`, type: ActivityType.Watching }],
    status: 'online',
  });
  monitor.start(c, MONITOR_INTERVAL);
};
client.once('clientReady', onReady);
client.once('ready', onReady);

client.on('guildCreate', async (guild) => {
  try {
    let channel = guild.systemChannel;
    if (!channel) {
      channel = guild.channels.cache.find(
        (c) =>
          c.isTextBased() &&
          c.permissionsFor(guild.members.me)?.has(['SendMessages', 'EmbedLinks', 'ViewChannel']),
      );
    }
    if (channel) {
      await channel.send({ embeds: [ui.buildWelcomeEmbed(PREFIX)] }).catch(() => {});
    }
  } catch (err) {
    console.error('[guildCreate]', err.message);
  }
});

client.on('messageCreate', (message) => {
  handlers.handlePrefixMessage(message, PREFIX).catch((err) => console.error('[messageCreate]', err));
});

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isAutocomplete()) {
      await handlers.handleAutocomplete(interaction);
      return;
    }
    if (interaction.isChatInputCommand()) {
      await handlers.handleSlashCommand(interaction);
      return;
    }
    if (interaction.isModalSubmit()) {
      await handlers.handleModalSubmit(interaction);
      return;
    }
    if (interaction.isButton() || interaction.isStringSelectMenu()) {
      await handlers.handleComponentInteraction(interaction);
      return;
    }
  } catch (err) {
    console.error('[interactionCreate]', err);
    if (interaction.isRepliable && interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      try {
        await interaction.reply({ content: '❌ Terjadi kesalahan internal.', flags: MessageFlags.Ephemeral });
      } catch (_) {}
    }
  }
});

client.on('error', (err) => console.error('[discord error]', err));
process.on('unhandledRejection', (err) => console.error('[unhandledRejection]', err));
process.on('SIGINT', () => {
  console.log('\nMematikan bot...');
  monitor.stop();
  client.destroy();
  process.exit(0);
});

client.login(TOKEN);
