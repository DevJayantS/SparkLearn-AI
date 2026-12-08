import cors from 'cors';
import express from 'express';
import { createGeminiService, ApiError } from './geminiService.js';
import { validateCourseInput, validateQuizInput } from './schemas.js';

export function createApp({ config, geminiService } = {}) {
  const app = express();
  const model = config?.geminiModel || 'gemini-2.5-flash';
  const defaultApiKey = config?.geminiApiKey || '';
  const hasServerKey = Boolean(defaultApiKey && defaultApiKey !== 'your_gemini_api_key_here');

  const service =
    geminiService ||
    createGeminiService({
      defaultApiKey,
      defaultModel: model,
    });

  app.use(
    cors({
      origin: config?.clientOrigin || 'http://localhost:5173',
    }),
  );
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasServerKey,
      model,
    });
  });

  app.post('/api/generate-course', async (req, res, next) => {
    try {
      const validation = validateCourseInput(req.body);
      if (!validation.ok) {
        return res.status(400).json({ error: validation.error });
      }

      const headerKey = typeof req.headers['x-gemini-api-key'] === 'string'
        ? req.headers['x-gemini-api-key']
        : '';

      const course = await service.generateCourse(validation.data, headerKey);
      return res.json({ course });
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/generate-quiz', async (req, res, next) => {
    try {
      const validation = validateQuizInput(req.body);
      if (!validation.ok) {
        return res.status(400).json({ error: validation.error });
      }

      const headerKey = typeof req.headers['x-gemini-api-key'] === 'string'
        ? req.headers['x-gemini-api-key']
        : '';

      const quiz = await service.generateQuiz(validation.data, headerKey);
      return res.json({ quiz });
    } catch (err) {
      return next(err);
    }
  });

  app.use((err, _req, res, _next) => {
    if (err instanceof ApiError) {
      return res.status(err.status).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Unexpected server error.' });
  });

  return app;
}
