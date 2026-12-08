import dotenv from 'dotenv';

dotenv.config();

export function getConfig() {
  return {
    port: Number(process.env.PORT) || 3001,
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim(),
    clientOrigin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').trim(),
  };
}
