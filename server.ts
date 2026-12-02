import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

let cachedAi: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

const VOICE_PROFILES: Record<string, { voiceName: string; style: string }> = {
  NPC_COMMANDER: {
    voiceName: 'Charon',
    style:
      'Voice acting direction: Speak Latin-American/Neutral Spanish like a battle-hardened human commander in his 40s — gravelly, protective, weary yet fiercely determined. Breathe naturally between sentences, drop pitch slightly when admitting worry, and project commanding warmth without ever sounding robotic.',
  },
  NPC_MEDIC: {
    voiceName: 'Kore',
    style:
      'Voice acting direction: Speak Spanish like an empathetic, deeply human field doctor in her 30s — warm, tender, genuine concern, soft relieved breaths, subtle urgency when the patient is hurt, authentic human cadence and emotional intimacy.',
  },
  NPC_COACH: {
    voiceName: 'Puck',
    style:
      'Voice acting direction: Speak Spanish like an ecstatic, charismatic stadium coach — booming laughs, hyped rises in pitch, playful teasing, contagious passion, rhythmic pauses like a live locker-room pep talk.',
  },
  NPC_DJ: {
    voiceName: 'Zephyr',
    style:
      'Voice acting direction: Speak Spanish like an energetic, radiant young club DJ — bright smiles in the voice, playful chuckles, musical cadence, expressive inflections and spontaneous human charm.',
  },
  NPC_MECHANIC: {
    voiceName: 'Fenrir',
    style:
      'Voice acting direction: Speak Spanish like a grumpy-yet-golden-hearted veteran mechanic — raspy warmth, dry chuckles, colloquial emphasis, proud enthusiasm when talking about hoverbikes and engines.',
  },
  STORY_WARDEN: {
    voiceName: 'Charon',
    style:
      'Voice acting direction: Speak Spanish like a coldly theatrical, arrogant human-like prison architect losing composure — chilling calm that fractures into sinister amusement and booming fury.',
  },
  STORY_ALLY: {
    voiceName: 'Kore',
    style:
      'Voice acting direction: Speak Spanish like a desperate, brave human ally whispering over an unstable link from outside the simulation — trembling breath, raw tears-and-hope emotion, urgent affection.',
  },
  INTRO_NARRATOR: {
    voiceName: 'Kore',
    style:
      'Voice acting direction: Intimate, cinematic human Spanish voiceover — haunting sorrow, deliberate dramatic pauses, quiet disbelief rising into courageous resolve.',
  },
};

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/tts', async (req, res) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const role = typeof req.body?.role === 'string' ? req.body.role : 'NPC_COMMANDER';
      const customStyle = typeof req.body?.emotionHint === 'string' ? req.body.emotionHint.trim() : '';

      if (!text) {
        res.status(400).json({ error: 'Falta el texto para generar la voz.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY no configurada en el servidor.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const profile = VOICE_PROFILES[role] || VOICE_PROFILES.NPC_COMMANDER;
      const expressiveText = text
        .replace(/🪙/g, ' créditos ')
        .replace(/[⚽🏀⚡🧤⚠🏆🔒]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 700);

      const actingStyle = customStyle
        ? `${customStyle}. Deliver in natural, deeply emotional human Spanish with organic pauses, micro-breaths, and authentic conversational intonation.`
        : profile.style;

      let inline: { data?: string; mimeType?: string } | undefined;
      try {
        const flagship = await ai.models.generateContent({
          model: 'gemini-3.8-flash-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: expressiveText,
                  speechMetadata: {
                    style: actingStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: profile.voiceName },
              },
            },
          },
        });
        inline = flagship.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      } catch (flagshipErr) {
        console.warn('[TTS Flagship fallback to lite]', flagshipErr instanceof Error ? flagshipErr.message : flagshipErr);
      }

      if (!inline?.data) {
        const liteText = expressiveText.replace(/<(breath|laugh|gasp)>/gi, ' ').replace(/\s+/g, ' ').trim();
        const fallbackRes = await ai.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: liteText,
                  speechMetadata: {
                    style: actingStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: profile.voiceName },
              },
            },
          },
        });
        inline = fallbackRes.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      }

      if (!inline?.data) {
        res.status(502).json({ error: 'El servicio de voz no devolvió audio.' });
        return;
      }

      let audioBase64 = inline.data;
      let mimeType = inline.mimeType || 'audio/wav';

      // Some Gemini TTS responses return raw signed 16-bit PCM (audio/L16 or audio/pcm);
      // wrap it in a standard 44-byte RIFF/WAVE header so decodeAudioData works in every browser.
      const rawBuf = Buffer.from(audioBase64, 'base64');
      const isRiffWav =
        rawBuf.length >= 12 &&
        rawBuf.toString('ascii', 0, 4) === 'RIFF' &&
        rawBuf.toString('ascii', 8, 12) === 'WAVE';
      if (!isRiffWav && (/pcm|l16/i.test(mimeType) || mimeType === 'audio/wav')) {
        const rateMatch = /rate=(\d+)/i.exec(mimeType);
        const sampleRate = rateMatch ? Math.max(8000, Math.min(96000, Number(rateMatch[1]))) : 24000;
        const header = Buffer.alloc(44);
        header.write('RIFF', 0);
        header.writeUInt32LE(36 + rawBuf.length, 4);
        header.write('WAVE', 8);
        header.write('fmt ', 12);
        header.writeUInt32LE(16, 16); // PCM chunk size
        header.writeUInt16LE(1, 20);  // PCM format
        header.writeUInt16LE(1, 22);  // Mono
        header.writeUInt32LE(sampleRate, 24);
        header.writeUInt32LE(sampleRate * 2, 28); // Byte rate
        header.writeUInt16LE(2, 32);  // Block align
        header.writeUInt16LE(16, 34); // Bits per sample
        header.write('data', 36);
        header.writeUInt32LE(rawBuf.length, 40);
        audioBase64 = Buffer.concat([header, rawBuf]).toString('base64');
        mimeType = 'audio/wav';
      }

      res.json({
        audioBase64,
        mimeType,
        voiceName: profile.voiceName,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error generando voz humana.';
      console.error('[TTS Error]', message);
      res.status(500).json({ error: message });
    }
  });

  if (!isProd) {
    process.env.DISABLE_HMR = process.env.DISABLE_HMR || 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Vanguardia Cyber server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
