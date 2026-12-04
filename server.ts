import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Falta configurar GEMINI_API_KEY en las variables de entorno.');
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

app.get('/api/health', (_req, res) => {
  res.status(200).json({ ok: true, service: 'jdstudio', timestamp: Date.now() });
});

app.post('/api/gemini/storyboard', async (req, res) => {
  try {
    const { prompt, style } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Se requiere una descripción de la escena.' });
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Eres un director profesional de animación 2D. Crea un guion gráfico (storyboard) de 4 fotogramas clave en español para la idea: "${prompt}" en estilo "${style || 'Animación 2D Sencilla'}".`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            timingTips: { type: Type.STRING },
            frames: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  frameNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  actionNotes: { type: Type.STRING },
                  suggestedColor: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    });

    const data = JSON.parse(response.text || '{}');
    res.json(data);
  } catch (error: any) {
    console.error('Gemini storyboard error:', error);
    res.status(500).json({ error: error.message || 'No se pudo generar el storyboard.' });
  }
});

app.post('/api/gemini/animate-tips', async (req, res) => {
  try {
    const { elementDescription } = req.body;
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Dame 3 consejos breves y prácticos en español sobre ritmo, anticipación y estirar/encoger (squash & stretch) para animar en 2D: "${elementDescription || 'personaje saltando'}".`,
    });

    res.json({ tips: response.text });
  } catch (error: any) {
    console.error('Gemini tips error:', error);
    res.status(500).json({ error: error.message || 'No se pudieron obtener consejos.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JDstudio running on port ${PORT}`);
  });
}

startServer();
