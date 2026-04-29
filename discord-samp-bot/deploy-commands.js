/**
 * Daftarkan slash command ke Discord.
 * Jalankan: npm run deploy
 *
 * Set GUILD_ID di .env untuk register instan ke 1 server (testing).
 * Kosongkan GUILD_ID untuk register global (perlu ~1 jam).
 */

require('dotenv').config();
const { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

if (!TOKEN || !CLIENT_ID) {
  console.error('[FATAL] DISCORD_TOKEN dan CLIENT_ID wajib di-set di .env');
  process.exit(1);
}

// Helper: opsi `ip` — required true/false, autocomplete on/off
const ipOpt = (required = true, autocomplete = true, name = 'ip', description = 'IP atau host:port') => (o) =>
  o.setName(name).setDescription(description).setRequired(required).setAutocomplete(autocomplete);

const commands = [
  new SlashCommandBuilder()
    .setName('samp')
    .setDescription('Tampilkan info server SA-MP (pakai IP guild default jika kosong)')
    .addStringOption(ipOpt(false, true, 'ip', 'IP atau host:port — opsional jika guild punya IP default')),

  new SlashCommandBuilder()
    .setName('compare')
    .setDescription('Bandingkan dua server SA-MP')
    .addStringOption(ipOpt(true, true, 'server_a', 'IP atau host:port server A'))
    .addStringOption(ipOpt(true, true, 'server_b', 'IP atau host:port server B')),

  new SlashCommandBuilder()
    .setName('favorit')
    .setDescription('Kelola server favorit pribadimu')
    .addSubcommand((s) => s.setName('list').setDescription('Lihat daftar favoritmu'))
    .addSubcommand((s) => s.setName('add').setDescription('Tambah favorit').addStringOption(ipOpt(true, false)))
    .addSubcommand((s) => s.setName('hapus').setDescription('Hapus favorit').addStringOption(ipOpt(true, true))),

  new SlashCommandBuilder()
    .setName('pantau')
    .setDescription('Pantau status server di channel ini')
    .addSubcommand((s) => s.setName('list').setDescription('Lihat pantauan channel ini'))
    .addSubcommand((s) => s.setName('add').setDescription('Tambah pantauan (kosongkan untuk pakai IP default guild)').addStringOption(ipOpt(false, true)))
    .addSubcommand((s) => s.setName('hapus').setDescription('Hapus pantauan').addStringOption(ipOpt(false, true))),

  new SlashCommandBuilder()
    .setName('live')
    .setDescription('Kirim live message yang auto-update')
    .addSubcommand((s) => s.setName('start').setDescription('Mulai live message (pakai IP guild default jika kosong)').addStringOption(ipOpt(false, true)))
    .addSubcommand((s) => s.setName('stop').setDescription('Hentikan live untuk server tertentu').addStringOption(ipOpt(false, true)))
    .addSubcommand((s) => s.setName('list').setDescription('Lihat live aktif di channel ini')),

  new SlashCommandBuilder()
    .setName('voicelive')
    .setDescription('Live streaming via voice channel: status, nama channel, dan embed list pemain')
    .addSubcommand((s) =>
      s.setName('start').setDescription('Mulai voice live di voice channel-mu (pakai IP default guild jika kosong)')
        .addStringOption(ipOpt(false, true)),
    )
    .addSubcommand((s) => s.setName('stop').setDescription('Hentikan voice live di voice channel-mu'))
    .addSubcommand((s) => s.setName('list').setDescription('Lihat voice live aktif di guild ini')),

  new SlashCommandBuilder()
    .setName('setip')
    .setDescription('Atur IP server default untuk guild (perintah samp jadi otomatis pakai IP ini)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand((s) =>
      s.setName('set').setDescription('Set IP default guild')
        .addStringOption((o) => o.setName('ip').setDescription('host:port server SA-MP').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('show').setDescription('Lihat IP default guild saat ini'))
    .addSubcommand((s) => s.setName('clear').setDescription('Hapus IP default guild')),

  new SlashCommandBuilder()
    .setName('dashboard')
    .setDescription('Dashboard semua server favoritmu dengan status real-time'),

  new SlashCommandBuilder()
    .setName('cari')
    .setDescription('Cari pemain di server pantauanmu / favorit')
    .addStringOption((o) => o.setName('nick').setDescription('Nickname (parsial)').setRequired(true)),

  new SlashCommandBuilder().setName('help').setDescription('Tampilkan panduan bot'),
].map((c) => c.toJSON());

async function main() {
  const rest = new REST({ version: '10' }).setToken(TOKEN);
  try {
    if (GUILD_ID) {
      console.log(`Register ${commands.length} command ke guild ${GUILD_ID} ...`);
      await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
      console.log('✅ Slash command terdaftar di guild (instan).');
    } else {
      console.log(`Register ${commands.length} command secara global ...`);
      await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
      console.log('✅ Slash command terdaftar secara global (propagasi ~1 jam).');
    }
  } catch (err) {
    console.error('Gagal register:', err);
    process.exit(1);
  }
}

main();
