/**
 * Modul Voice TTS:
 *  - Bot join voice channel via @discordjs/voice
 *  - Generate URL TTS Bahasa Indonesia via google-tts-api
 *  - Antrekan & putar audio (mp3 → opus) lewat ffmpeg-static
 *
 * Fitur diaktifkan dengan VOICE_TTS_ENABLED=true di .env.
 * Jika library voice tidak tersedia (gagal load), modul fallback ke no-op
 * supaya fitur lain di voicelive tetap jalan.
 */

const fs = require('node:fs');
const path = require('node:path');

let voicePkg = null;
let googleTTS = null;
let ffmpegPath = null;
let voiceAvailable = false;

try {
  voicePkg = require('@discordjs/voice');
  googleTTS = require('google-tts-api');
  ffmpegPath = require('ffmpeg-static');
  // libsodium-wrappers harus juga ada untuk encryption (auto-loaded oleh @discordjs/voice).
  require('libsodium-wrappers');
  if (ffmpegPath) {
    process.env.FFMPEG_PATH = ffmpegPath;
  }
  voiceAvailable = true;
} catch (err) {
  console.warn('[voice] Modul voice TTS tidak tersedia:', err.message);
  console.warn('[voice] Fitur voicelive masih jalan (status/nama/embed) tapi tanpa suara TTS.');
  voiceAvailable = false;
}

const TTS_ENABLED = String(process.env.VOICE_TTS_ENABLED || 'true').toLowerCase() !== 'false';

const connections = new Map(); // guildId -> { connection, player, queue, speaking, lastChannelId }

function isAvailable() {
  return voiceAvailable && TTS_ENABLED;
}

/**
 * Bot join voice channel. Idempotent: kalau sudah join channel sama → return existing.
 */
async function ensureJoin(voiceChannel) {
  if (!isAvailable()) return null;
  const guildId = voiceChannel.guild.id;
  let entry = connections.get(guildId);
  if (entry && entry.lastChannelId === voiceChannel.id) {
    if (entry.connection.state.status !== voicePkg.VoiceConnectionStatus.Destroyed) {
      return entry;
    }
  }
  // Disconnect existing kalau pindah channel
  if (entry) destroy(guildId);

  try {
    const connection = voicePkg.joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId,
      adapterCreator: voiceChannel.guild.voiceAdapterCreator,
      selfDeaf: false,
      selfMute: false,
    });
    const player = voicePkg.createAudioPlayer({
      behaviors: { noSubscriber: voicePkg.NoSubscriberBehavior.Pause },
    });
    connection.subscribe(player);

    entry = {
      connection,
      player,
      queue: [],
      speaking: false,
      lastChannelId: voiceChannel.id,
    };
    connections.set(guildId, entry);

    player.on(voicePkg.AudioPlayerStatus.Idle, () => {
      entry.speaking = false;
      processQueue(guildId);
    });
    player.on('error', (err) => {
      console.error('[voice] AudioPlayer error:', err.message);
      entry.speaking = false;
      processQueue(guildId);
    });
    connection.on('error', (err) => console.error('[voice] Connection error:', err.message));
    connection.on(voicePkg.VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          voicePkg.entersState(connection, voicePkg.VoiceConnectionStatus.Signalling, 5_000),
          voicePkg.entersState(connection, voicePkg.VoiceConnectionStatus.Connecting, 5_000),
        ]);
      } catch (_) {
        destroy(guildId);
      }
    });

    return entry;
  } catch (err) {
    console.error('[voice] joinVoiceChannel gagal:', err.message);
    return null;
  }
}

function destroy(guildId) {
  const entry = connections.get(guildId);
  if (!entry) return;
  try {
    entry.player.stop(true);
  } catch (_) {}
  try {
    entry.connection.destroy();
  } catch (_) {}
  connections.delete(guildId);
}

/**
 * Antrekan teks Bahasa Indonesia untuk diucapkan.
 * Otomatis split kalau > 200 karakter.
 */
async function speak(voiceChannel, text) {
  if (!isAvailable() || !text) return;
  const entry = await ensureJoin(voiceChannel);
  if (!entry) return;

  try {
    // google-tts-api punya helper untuk long text (multi-segment)
    let segments;
    if (text.length > 180 && typeof googleTTS.getAllAudioUrls === 'function') {
      segments = googleTTS.getAllAudioUrls(text, { lang: 'id', slow: false, splitPunct: ',.!?;' });
    } else {
      const url = googleTTS.getAudioUrl(text, { lang: 'id', slow: false, host: 'https://translate.google.com' });
      segments = [{ url }];
    }
    for (const s of segments) entry.queue.push(s.url);
    processQueue(voiceChannel.guild.id);
  } catch (err) {
    console.error('[voice] speak gagal:', err.message);
  }
}

function processQueue(guildId) {
  const entry = connections.get(guildId);
  if (!entry) return;
  if (entry.speaking) return;
  const url = entry.queue.shift();
  if (!url) return;
  try {
    const resource = voicePkg.createAudioResource(url, { inputType: voicePkg.StreamType.Arbitrary });
    entry.speaking = true;
    entry.player.play(resource);
  } catch (err) {
    console.error('[voice] play gagal:', err.message);
    entry.speaking = false;
    processQueue(guildId);
  }
}

/**
 * Buat kalimat sambutan saat ada pemain join SAMP server.
 * Format yang user minta:
 *   "Waktu dalam server [hostname/server] adalah [worldtime] dengan jumlah pemain [N], selamat bermain!"
 */
function buildJoinAnnouncement({ playerNames, serverName, worldtime, players, weather }) {
  const cleanName = (s) => String(s || '')
    .replace(/[\[\]\(\)\{\}\|\*_~`<>]/g, '')
    .replace(/[^\p{L}\p{N}\s\.,!?]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const server = cleanName(serverName) || 'server';
  const time = worldtime ? `${cleanName(worldtime)}` : 'tidak diketahui';
  const wx = weather ? `, cuaca ${cleanName(weather)}` : '';
  const count = Number.isFinite(players) ? players : 0;

  let opening;
  if (Array.isArray(playerNames) && playerNames.length > 0) {
    const names = playerNames.slice(0, 3).map(cleanName).filter(Boolean);
    if (names.length === 1) {
      opening = `${names[0]} baru saja bergabung. `;
    } else if (names.length > 1) {
      opening = `${names.slice(0, -1).join(', ')} dan ${names[names.length - 1]} baru saja bergabung. `;
    } else {
      opening = '';
    }
    if (playerNames.length > 3) opening += `Plus ${playerNames.length - 3} pemain lainnya. `;
  } else {
    opening = '';
  }

  return (
    `${opening}Waktu dalam server ${server} adalah ${time}${wx}, ` +
    `dengan jumlah pemain ${count} orang. Selamat bermain!`
  );
}

module.exports = {
  isAvailable,
  ensureJoin,
  speak,
  destroy,
  buildJoinAnnouncement,
};
