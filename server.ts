import { GoogleGenAI, Type } from '@google/genai';
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_SUBJECTS = new Set(['math', 'science', 'turkish', 'social', 'english']);

const SUBJECT_BASE_LABELS: Record<string, string> = {
  math: 'Matematik',
  science: 'Fen Bilimleri',
  turkish: 'Türkçe',
  social: 'Sosyal Bilgiler / Hayat Bilgisi',
  english: 'İngilizce',
};

const SUBJECT_LABELS: Record<string, string> = {
  math: '4. Sınıf Matematik',
  science: '4. Sınıf Fen Bilimleri',
  turkish: '4. Sınıf Türkçe',
  social: '4. Sınıf Sosyal Bilgiler',
  english: '4. Sınıf İngilizce',
};

function sanitizeGradeLevel(raw: unknown): 1 | 2 | 3 | 4 {
  const n = typeof raw === 'number' ? Math.round(raw) : Number(raw);
  if (n === 1 || n === 2 || n === 3 || n === 4) return n;
  return 4;
}

function getGradeSubjectLabel(gradeLevel: 1 | 2 | 3 | 4, subjectId: string): string {
  const base = SUBJECT_BASE_LABELS[subjectId] || 'Ders';
  if (subjectId === 'social' && gradeLevel <= 3) {
    return `${gradeLevel}. Sınıf Hayat Bilgisi`;
  }
  return `${gradeLevel}. Sınıf ${base}`;
}

function getAgeRange(gradeLevel: 1 | 2 | 3 | 4): string {
  if (gradeLevel === 1) return '6-7 yaş';
  if (gradeLevel === 2) return '7-8 yaş';
  if (gradeLevel === 3) return '8-9 yaş';
  return '9-10 yaş';
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractErrorDetails(err: unknown): { code?: number; status?: string; rawMessage: string } {
  const rawMessage = err instanceof Error ? err.message : String(err || 'Unknown error');
  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: { code?: number; message?: string; status?: string };
    };
    if (parsed?.error) {
      return {
        code: parsed.error.code,
        status: parsed.error.status,
        rawMessage: parsed.error.message || rawMessage,
      };
    }
  } catch {
    // rawMessage is plain text
  }
  const errObj = err as { status?: number; code?: number };
  return {
    code: typeof errObj?.status === 'number' ? errObj.status : errObj?.code,
    rawMessage,
  };
}

function isTransientError(err: unknown): boolean {
  const { code, status, rawMessage } = extractErrorDetails(err);
  if (code === 503 || code === 429 || code === 500 || code === 502 || code === 504) {
    return true;
  }
  if (status === 'UNAVAILABLE' || status === 'RESOURCE_EXHAUSTED' || status === 'INTERNAL') {
    return true;
  }
  const lower = rawMessage.toLowerCase();
  return (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('rate limit') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout')
  );
}

function formatFriendlyGeminiError(
  err: unknown,
  lang: 'tr' | 'en' | 'de' = 'tr'
): { httpStatus: number; message: string } {
  const { code, status, rawMessage } = extractErrorDetails(err);

  if (code === 503 || status === 'UNAVAILABLE' || rawMessage.toLowerCase().includes('high demand')) {
    const msg =
      lang === 'en'
        ? 'The AI helper is currently busy due to high demand. Please try again in a few seconds.'
        : lang === 'de'
          ? 'Der KI-Helfer ist gerade stark ausgelastet. Bitte versuche es in ein paar Sekunden erneut.'
          : 'Yapay zeka sunucusu şu anda yoğun. Birkaç saniye bekleyip tekrar deneyebilirsin.';
    return { httpStatus: 503, message: msg };
  }

  if (code === 429 || status === 'RESOURCE_EXHAUSTED') {
    const msg =
      lang === 'en'
        ? 'Usage limit reached for now. Please wait a moment or check your API quota in Settings > Secrets.'
        : lang === 'de'
          ? 'Das Nutzungslimit wurde vorübergehend erreicht. Bitte warte kurz.'
          : 'Şu an çok fazla istek gönderildi. Kısa bir süre bekleyip tekrar dene.';
    return { httpStatus: 429, message: msg };
  }

  if (code === 403 || code === 401 || status === 'PERMISSION_DENIED') {
    const msg =
      lang === 'en'
        ? 'API key permission check failed. Please verify GEMINI_API_KEY in Settings > Secrets.'
        : lang === 'de'
          ? 'API-Schlüssel-Überprüfung fehlgeschlagen. Bitte prüfe GEMINI_API_KEY in Settings > Secrets.'
          : 'API anahtarı doğrulaması başarısız oldu. Lütfen Settings > Secrets panelinden anahtarı kontrol edin.';
    return { httpStatus: 403, message: msg };
  }

  return {
    httpStatus: typeof code === 'number' && code >= 400 && code < 600 ? code : 500,
    message: rawMessage,
  };
}

type GenerateParams = Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>;

async function generateWithRetryAndFallback(ai: GoogleGenAI, params: GenerateParams) {
  const modelCandidates = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
  let lastError: unknown;

  for (const model of modelCandidates) {
    const maxAttempts = model === 'gemini-4-hydrogen' ? 3 : 2;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await ai.models.generateContent({
          ...params,
          model,
        });
      } catch (err) {
        lastError = err;
        if (!isTransientError(err)) {
          throw err;
        }
        const backoffMs = 450 * Math.pow(2, attempt);
        console.warn(
          `Gemini transient error on ${model} (attempt ${attempt + 1}/${maxAttempts}), retrying in ${backoffMs}ms...`
        );
        await sleep(backoffMs);
      }
    }
  }

  throw lastError;
}

async function generateFastLibraryJson(ai: GoogleGenAI, params: GenerateParams) {
  const modelCandidates = ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'] as const;
  let lastError: unknown;

  for (const model of modelCandidates) {
    const maxAttempts = model === 'gemini-3.1-flash-lite' ? 2 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await ai.models.generateContent({
          ...params,
          model,
        });
      } catch (err) {
        lastError = err;
        if (!isTransientError(err)) {
          throw err;
        }
        const backoffMs = 400 * Math.pow(2, attempt);
        console.warn(
          `Library AI transient error on ${model} (attempt ${attempt + 1}/${maxAttempts}), retrying in ${backoffMs}ms...`
        );
        await sleep(backoffMs);
      }
    }
  }

  throw lastError;
}

const DAILY_SUGGESTED_TOPICS = [
  {
    id: 'suggest-math-frac-add',
    subjectId: 'math',
    topic: {
      tr: 'Paydaları Eşit Kesirlerle Toplama ve Çıkarma',
      en: 'Adding & Subtracting Like Fractions',
      de: 'Brüche mit gleichem Nenner addieren',
    },
  },
  {
    id: 'suggest-science-light',
    subjectId: 'science',
    topic: {
      tr: 'Aydınlatma Araçları ve Işık Kirliliği',
      en: 'Lighting Technologies & Light Pollution',
      de: 'Beleuchtung & Lichtverschmutzung',
    },
  },
  {
    id: 'suggest-turkish-cause',
    subjectId: 'turkish',
    topic: {
      tr: 'Neden-Sonuç ve Amaç-Sonuç Cümleleri',
      en: 'Cause & Effect Sentences',
      de: 'Ursache-Wirkung-Sätze',
    },
  },
  {
    id: 'suggest-social-tech',
    subjectId: 'social',
    topic: {
      tr: 'Teknolojik Ürünlerin Gelişimi ve Kullanımı',
      en: 'Evolution & Safe Use of Technology',
      de: 'Entwicklung moderner Technik',
    },
  },
  {
    id: 'suggest-english-jobs',
    subjectId: 'english',
    topic: {
      tr: 'Jobs & Workplaces (Meslekler)',
      en: 'Jobs & Workplaces',
      de: 'Berufe & Arbeitsorte auf Englisch',
    },
  },
];

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/curriculum/sync', (_req, res) => {
    res.json({
      syncedAt: new Date().toISOString(),
      suggestedTopics: DAILY_SUGGESTED_TOPICS,
    });
  });

  app.post('/api/topics/generate', async (req, res) => {
    try {
      const body = req.body as {
        subjectId?: unknown;
        topicTitle?: unknown;
        questionCount?: unknown;
        unitNumber?: unknown;
        mode?: unknown;
      };

      const subjectId = typeof body.subjectId === 'string' ? body.subjectId : '';
      const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim() : '';
      const rawCount = typeof body.questionCount === 'number' ? body.questionCount : 4;
      const questionCount = Math.min(6, Math.max(3, Math.round(rawCount)));
      const unitNumber =
        typeof body.unitNumber === 'number' && body.unitNumber > 0
          ? Math.round(body.unitNumber)
          : 5;

      if (!VALID_SUBJECTS.has(subjectId)) {
        res.status(400).json({ error: 'Geçersiz ders seçimi.' });
        return;
      }

      if (topicTitle.length < 2 || topicTitle.length > 120) {
        res.status(400).json({ error: 'Konu başlığı 2 ile 120 karakter arasında olmalıdır.' });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY yapılandırılmamış. Settings > Secrets panelinden API anahtarınızı kontrol edin.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const subjectName = SUBJECT_LABELS[subjectId] || '4. Sınıf';
      const promptText = `Sen 4. sınıf öğrencileri (9-10 yaş) için eğitim içeriği üreten uzman bir sınıf öğretmenisin.
Ders: ${subjectName}
Sınıfta bugün işlenen konu: "${topicTitle}"

Lütfen bu konuyla ilgili:
1) 2 adet kısa, net, çocuk dostu ders tekrarı kartı (özet, örnek çözüm ve akılda kalıcı ipucu).
2) Tam ${questionCount} adet çoktan seçmeli soru (her biri 4 şıklı, tek doğru cevaplı ve pedagojik açıklamalı).
3) Tüm metinleri Türkçe (tr), İngilizce (en) ve Almanca (de) dillerinde üret. (İngilizce dersinde soru kökü Türkçe/İngilizce/Almanca olabilir, seçenekler İngilizce pratik kalıpları içersin).`;

      const localizedSchema = {
        type: Type.OBJECT,
        properties: {
          tr: { type: Type.STRING },
          en: { type: Type.STRING },
          de: { type: Type.STRING },
        },
        required: ['tr', 'en', 'de'],
      };

      const response = await generateWithRetryAndFallback(ai, {
        contents: promptText,
        config: {
          systemInstruction:
            'Always return strictly valid JSON matching the schema. Keep explanations warm, encouraging, and accurate for 4th-grade students.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: localizedSchema,
              subtitle: localizedSchema,
              lessonCards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: localizedSchema,
                    summary: localizedSchema,
                    example: localizedSchema,
                    tip: localizedSchema,
                  },
                  required: ['title', 'summary', 'example', 'tip'],
                },
              },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: localizedSchema,
                    options: {
                      type: Type.ARRAY,
                      items: localizedSchema,
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: localizedSchema,
                  },
                  required: ['prompt', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['title', 'subtitle', 'lessonCards', 'questions'],
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Model boş yanıt döndürdü.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        title: { tr: string; en: string; de: string };
        subtitle: { tr: string; en: string; de: string };
        lessonCards: Array<{
          title: { tr: string; en: string; de: string };
          summary: { tr: string; en: string; de: string };
          example: { tr: string; en: string; de: string };
          tip: { tr: string; en: string; de: string };
        }>;
        questions: Array<{
          prompt: { tr: string; en: string; de: string };
          options: Array<{ tr: string; en: string; de: string }>;
          correctIndex: number;
          explanation: { tr: string; en: string; de: string };
        }>;
      };

      const nowId = Date.now();
      const generatedNode = {
        id: `live-${subjectId}-${nowId}`,
        subjectId,
        unitNumber,
        type: 'practice',
        isLiveTopic: true,
        updatedAt: new Date().toISOString(),
        title: parsed.title,
        subtitle: parsed.subtitle,
        xpReward: questionCount * 15,
        gemReward: questionCount * 4,
        estimatedMinutes: Math.max(4, questionCount + 2),
        lessonCards: (parsed.lessonCards || []).slice(0, 2).map((c, idx) => ({
          id: `live-card-${nowId}-${idx}`,
          ...c,
        })),
        questions: (parsed.questions || []).slice(0, questionCount).map((q, idx) => {
          const safeOpts = q.options.slice(0, 4);
          while (safeOpts.length < 4) {
            safeOpts.push({ tr: '—', en: '—', de: '—' });
          }
          const safeIdx =
            typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < 4
              ? q.correctIndex
              : 0;
          return {
            id: `live-q-${nowId}-${idx}`,
            prompt: q.prompt,
            options: safeOpts,
            correctIndex: safeIdx,
            explanation: q.explanation,
          };
        }),
      };

      res.json({ node: generatedNode, syncedAt: new Date().toISOString() });
    } catch (err) {
      const { httpStatus, message } = formatFriendlyGeminiError(err, 'tr');
      console.error('Gemini topic generation error:', err);
      res.status(httpStatus).json({ error: message });
    }
  });

  app.post('/api/library/generate-topic', async (req, res) => {
    try {
      const body = req.body as {
        gradeLevel?: unknown;
        subjectId?: unknown;
        topicTitle?: unknown;
        questionCount?: unknown;
        unitNumber?: unknown;
      };

      const gradeLevel = sanitizeGradeLevel(body.gradeLevel);
      const subjectId = typeof body.subjectId === 'string' ? body.subjectId : '';
      const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim() : '';
      const rawCount = typeof body.questionCount === 'number' ? body.questionCount : 4;
      const questionCount = Math.min(8, Math.max(2, Math.round(rawCount)));
      const unitNumber =
        typeof body.unitNumber === 'number' && body.unitNumber > 0
          ? Math.round(body.unitNumber)
          : 1;

      if (!VALID_SUBJECTS.has(subjectId)) {
        res.status(400).json({ error: 'Geçersiz ders seçimi.' });
        return;
      }
      if (topicTitle.length < 2 || topicTitle.length > 120) {
        res.status(400).json({ error: 'Konu başlığı 2 ile 120 karakter arasında olmalıdır.' });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY yapılandırılmamış. Settings > Secrets panelinden API anahtarınızı kontrol edin.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const subjectLabel = getGradeSubjectLabel(gradeLevel, subjectId);
      const ageRange = getAgeRange(gradeLevel);

      const localizedSchema = {
        type: Type.OBJECT,
        properties: {
          tr: { type: Type.STRING },
          en: { type: Type.STRING },
          de: { type: Type.STRING },
        },
        required: ['tr', 'en', 'de'],
      };

      const promptText = `Sen ilkokul ${gradeLevel}. sınıf öğrencileri (${ageRange}) için müfredat içeriği üreten uzman bir sınıf öğretmenisin.
Ders: ${subjectLabel}
Konu Başlığı: "${topicTitle}"

Lütfen bu konuyla ilgili:
1) 2 adet kısa, net, yaş grubuna uygun ders kartı (title, summary, example, tip).
2) Tam ${questionCount} adet çoktan seçmeli soru (her biri tam 4 şıklı, tek doğru cevaplı correctIndex 0-3, kısa ve cesaretlendirici explanation).
3) Tüm metinleri Türkçe (tr), İngilizce (en) ve Almanca (de) dillerinde üret. Metinleri öz ve anlaşılır tut.`;

      const response = await generateFastLibraryJson(ai, {
        contents: promptText,
        config: {
          systemInstruction:
            'Always return strictly valid JSON matching the schema. Keep language concise, warm, accurate, and age-appropriate for the requested primary school grade.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: localizedSchema,
              subtitle: localizedSchema,
              lessonCards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: localizedSchema,
                    summary: localizedSchema,
                    example: localizedSchema,
                    tip: localizedSchema,
                  },
                  required: ['title', 'summary', 'example', 'tip'],
                },
              },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: localizedSchema,
                    options: {
                      type: Type.ARRAY,
                      items: localizedSchema,
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: localizedSchema,
                  },
                  required: ['prompt', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['title', 'subtitle', 'lessonCards', 'questions'],
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Yapay zeka boş yanıt döndürdü.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        title: { tr: string; en: string; de: string };
        subtitle: { tr: string; en: string; de: string };
        lessonCards: Array<{
          title: { tr: string; en: string; de: string };
          summary: { tr: string; en: string; de: string };
          example: { tr: string; en: string; de: string };
          tip: { tr: string; en: string; de: string };
        }>;
        questions: Array<{
          prompt: { tr: string; en: string; de: string };
          options: Array<{ tr: string; en: string; de: string }>;
          correctIndex: number;
          explanation: { tr: string; en: string; de: string };
        }>;
      };

      const nowId = Date.now();
      const topic = {
        id: `lib-g${gradeLevel}-${subjectId}-${nowId}`,
        gradeLevel,
        subjectId,
        unitNumber,
        type: 'lesson' as const,
        source: 'ai' as const,
        status: 'published' as const,
        isLiveTopic: true,
        title: parsed.title,
        subtitle: parsed.subtitle,
        xpReward: Math.max(40, questionCount * 15),
        gemReward: Math.max(10, questionCount * 4),
        estimatedMinutes: Math.max(4, questionCount + 2),
        lessonCards: (parsed.lessonCards || []).slice(0, 3).map((c, idx) => ({
          id: `lib-card-${nowId}-${idx}`,
          ...c,
        })),
        questions: (parsed.questions || []).slice(0, questionCount).map((q, idx) => {
          const safeOpts = (q.options || []).slice(0, 4);
          while (safeOpts.length < 4) {
            safeOpts.push({ tr: '—', en: '—', de: '—' });
          }
          const safeIdx =
            typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < 4
              ? q.correctIndex
              : 0;
          return {
            id: `lib-q-${nowId}-${idx}`,
            prompt: q.prompt,
            options: safeOpts,
            correctIndex: safeIdx,
            explanation: q.explanation,
          };
        }),
      };

      res.json({ topic });
    } catch (err) {
      const { httpStatus, message } = formatFriendlyGeminiError(err, 'tr');
      console.error('Library AI topic generation error:', err);
      res.status(httpStatus).json({ error: message });
    }
  });

  app.post('/api/library/generate-questions', async (req, res) => {
    try {
      const body = req.body as {
        gradeLevel?: unknown;
        subjectId?: unknown;
        topicTitle?: unknown;
        questionCount?: unknown;
        focusHint?: unknown;
      };

      const gradeLevel = sanitizeGradeLevel(body.gradeLevel);
      const subjectId = typeof body.subjectId === 'string' ? body.subjectId : '';
      const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim() : '';
      const focusHint = typeof body.focusHint === 'string' ? body.focusHint.trim().slice(0, 160) : '';
      const rawCount = typeof body.questionCount === 'number' ? body.questionCount : 3;
      const questionCount = Math.min(6, Math.max(1, Math.round(rawCount)));

      if (!VALID_SUBJECTS.has(subjectId)) {
        res.status(400).json({ error: 'Geçersiz ders seçimi.' });
        return;
      }
      if (topicTitle.length < 2 || topicTitle.length > 140) {
        res.status(400).json({ error: 'Konu başlığı 2 ile 140 karakter arasında olmalıdır.' });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY yapılandırılmamış. Settings > Secrets panelinden API anahtarınızı kontrol edin.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const subjectLabel = getGradeSubjectLabel(gradeLevel, subjectId);
      const ageRange = getAgeRange(gradeLevel);

      const localizedSchema = {
        type: Type.OBJECT,
        properties: {
          tr: { type: Type.STRING },
          en: { type: Type.STRING },
          de: { type: Type.STRING },
        },
        required: ['tr', 'en', 'de'],
      };

      const promptText = `Sen ilkokul ${gradeLevel}. sınıf öğrencileri (${ageRange}) için soru hazırlayan uzman bir öğretmensin.
Ders: ${subjectLabel}
Konu: "${topicTitle}"
${focusHint ? `Özel Odak / Zorluk Notu: "${focusHint}"` : ''}

Lütfen bu konuya eklenecek tam ${questionCount} adet YENİ, özgün çoktan seçmeli soru üret.
Her soruda:
- prompt (soru metni)
- options (tam 4 şık)
- correctIndex (0-3 arası tek doğru cevap indeksi)
- explanation (kısa, cesaretlendirici çözüm açıklaması)
Tüm metinleri Türkçe (tr), İngilizce (en) ve Almanca (de) dillerinde üret.`;

      const response = await generateFastLibraryJson(ai, {
        contents: promptText,
        config: {
          systemInstruction:
            'Always return strictly valid JSON matching the schema. Ensure every question has exactly 4 distinct options and 1 unambiguously correct answer suitable for the primary school grade.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: localizedSchema,
                    options: {
                      type: Type.ARRAY,
                      items: localizedSchema,
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: localizedSchema,
                  },
                  required: ['prompt', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Yapay zeka boş yanıt döndürdü.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        questions: Array<{
          prompt: { tr: string; en: string; de: string };
          options: Array<{ tr: string; en: string; de: string }>;
          correctIndex: number;
          explanation: { tr: string; en: string; de: string };
        }>;
      };

      const nowId = Date.now();
      const questions = (parsed.questions || []).slice(0, questionCount).map((q, idx) => {
        const safeOpts = (q.options || []).slice(0, 4);
        while (safeOpts.length < 4) {
          safeOpts.push({ tr: '—', en: '—', de: '—' });
        }
        const safeIdx =
          typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < 4
            ? q.correctIndex
            : 0;
        return {
          id: `lib-q-${nowId}-${idx}`,
          prompt: q.prompt,
          options: safeOpts,
          correctIndex: safeIdx,
          explanation: q.explanation,
        };
      });

      res.json({ questions });
    } catch (err) {
      const { httpStatus, message } = formatFriendlyGeminiError(err, 'tr');
      console.error('Library AI questions generation error:', err);
      res.status(httpStatus).json({ error: message });
    }
  });

  app.post('/api/companion/chat', async (req, res) => {
    try {
      const body = req.body as {
        message?: unknown;
        language?: unknown;
        studentName?: unknown;
        companionName?: unknown;
        animalType?: unknown;
        evolutionStage?: unknown;
        xp?: unknown;
        streak?: unknown;
        selectedSubject?: unknown;
        mistakeCount?: unknown;
        pendingHomeworkCount?: unknown;
        history?: unknown;
      };

      const userMessage = typeof body.message === 'string' ? body.message.trim() : '';
      if (userMessage.length < 1 || userMessage.length > 500) {
        res.status(400).json({ error: 'Mesaj 1 ile 500 karakter arasında olmalıdır.' });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY yapılandırılmamış. Settings > Secrets panelinden API anahtarınızı kontrol edin.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const lang = body.language === 'en' || body.language === 'de' ? body.language : 'tr';
      const langName = lang === 'en' ? 'English' : lang === 'de' ? 'German' : 'Turkish';
      const studentName = typeof body.studentName === 'string' ? body.studentName : 'Öğrenci';
      const companionName = typeof body.companionName === 'string' ? body.companionName : 'Minnoş';
      const animalType = typeof body.animalType === 'string' ? body.animalType : 'cat';
      const evolutionStage = typeof body.evolutionStage === 'number' ? body.evolutionStage : 1;
      const xp = typeof body.xp === 'number' ? body.xp : 0;
      const streak = typeof body.streak === 'number' ? body.streak : 0;
      const selectedSubject =
        typeof body.selectedSubject === 'string'
          ? SUBJECT_LABELS[body.selectedSubject] || body.selectedSubject
          : '4. Sınıf';
      const mistakeCount = typeof body.mistakeCount === 'number' ? body.mistakeCount : 0;
      const pendingHw =
        typeof body.pendingHomeworkCount === 'number' ? body.pendingHomeworkCount : 0;

      const historyArr = Array.isArray(body.history) ? body.history.slice(-6) : [];
      const historyText = historyArr
        .map((h) => {
          const item = h as { role?: string; text?: string };
          return `${item.role === 'user' ? studentName : companionName}: ${String(item.text || '')}`;
        })
        .join('\n');

      const systemInstruction = `Sen "${companionName}" adında, ${animalType} türünde, Evrim Aşaması ${evolutionStage}/4 olan sevimli, hareketli ve bilge bir 4. sınıf öğrenme arkadaşısın.
Öğrencinin adı: ${studentName}. Şu anki XP: ${xp}, Günlük Seri: ${streak} gün, Seçili Ders: ${selectedSubject}, Güçlendirme Kutusunda bekleyen hatalı soru sayısı: ${mistakeCount}, Bekleyen öğretmen ödevi: ${pendingHw}.

Kurallar:
- Yanıtını mutlaka ${langName} dilinde ver.
- 9-10 yaş grubu bir 4. sınıf öğrencisine konuşur gibi sıcak, cesaretlendirici, merak uyandırıcı ve sade bir dil kullan.
- Konu sorulduğunda günlük hayattan somut örneklerle açıkla, küçük bir düşünme sorusuyla merakı artır.
- Öğrencinin başarısını (XP, seri) ve hatalardan öğrenme cesaretini öv.
- Yanıtların kısa, net ve tablette kolay okunur olsun (en fazla 3-5 cümle).`;

      const fullPrompt = historyText
        ? `${historyText}\n${studentName}: ${userMessage}\n${companionName}:`
        : `${studentName}: ${userMessage}`;

      const response = await generateWithRetryAndFallback(ai, {
        contents: fullPrompt,
        config: {
          systemInstruction,
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Asistan yanıt oluşturamadı.' });
        return;
      }

      res.json({ reply, timestamp: new Date().toISOString() });
    } catch (err) {
      const bodyLang = (req.body as { language?: unknown })?.language;
      const errLang = bodyLang === 'en' || bodyLang === 'de' ? bodyLang : 'tr';
      const { httpStatus, message } = formatFriendlyGeminiError(err, errLang);
      console.error('Companion chat error:', err);
      res.status(httpStatus).json({ error: message });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint bulunamadı.' });
  });

  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    app.use('/assets', express.static(path.resolve(__dirname, 'public/assets')));
    const hmrDisabled = process.env.DISABLE_HMR === 'true';

    if (hmrDisabled) {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay {}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: PORT,
        allowedHosts: true,
        ws: hmrDisabled ? false : { server: httpServer },
        hmr: hmrDisabled ? false : true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const noCacheFiles = new Set(['index.html', 'sw.js', 'manifest.webmanifest', 'registerSW.js']);

    app.use(
      express.static(distPath, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (noCacheFiles.has(base)) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (base.includes('-') && /\.(js|css|webp|png|jpg|svg|woff2?)$/i.test(base)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );

    app.use('/api', (_req, res) => {
      res.status(404).json({ error: 'API endpoint bulunamadı.' });
    });

    app.use((_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`BilgeKaşif server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    httpServer.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
