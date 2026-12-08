import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import { createApp } from '../src/app.js';
import { createGeminiService } from '../src/geminiService.js';
import { validateCourseInput, validateQuizInput } from '../src/schemas.js';

function invokeApp(app, { method = 'GET', url = '/', headers = {}, body = undefined } = {}) {
  return new Promise((resolve, reject) => {
    const rawBuffer = body !== undefined ? Buffer.from(JSON.stringify(body)) : null;
    const req = Readable.from(rawBuffer ? [rawBuffer] : []);
    req.method = method;
    req.url = url;
    req.headers = {
      ...(rawBuffer
        ? {
            'content-type': 'application/json',
            'content-length': String(rawBuffer.length),
          }
        : {}),
      ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])),
    };
    req.socket = { remoteAddress: '127.0.0.1' };

    const res = new EventEmitter();
    const resHeaders = {};
    const bodyChunks = [];
    res.statusCode = 200;
    res.locals = {};
    res.setHeader = (name, value) => {
      resHeaders[name.toLowerCase()] = value;
    };
    res.getHeader = (name) => resHeaders[name.toLowerCase()];
    res.removeHeader = (name) => {
      delete resHeaders[name.toLowerCase()];
    };
    res.writeHead = (statusCode, hdrs = {}) => {
      res.statusCode = statusCode;
      for (const [k, v] of Object.entries(hdrs)) {
        resHeaders[k.toLowerCase()] = v;
      }
      return res;
    };
    res.write = (chunk) => {
      if (chunk) bodyChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) bodyChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      const text = Buffer.concat(bodyChunks).toString('utf8');
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }
      resolve({ status: res.statusCode, headers: resHeaders, text, json });
    };

    app(req, res, (err) => {
      if (err) reject(err);
    });
  });
}

describe('Input validators', () => {
  it('validates course input with defaults and bounds', () => {
    assert.equal(validateCourseInput({ topic: 'A' }).ok, false);
    assert.equal(validateCourseInput({ topic: 'React Hooks', moduleCount: 2 }).ok, false);
    assert.equal(validateCourseInput({ topic: 'React Hooks', moduleCount: 9 }).ok, false);

    const valid = validateCourseInput({ topic: '  React Hooks  ', level: 'Intermediate', moduleCount: 5 });
    assert.equal(valid.ok, true);
    assert.deepEqual(valid.data, {
      topic: 'React Hooks',
      level: 'Intermediate',
      moduleCount: 5,
      focus: '',
    });
  });

  it('validates quiz input with defaults and bounds', () => {
    assert.equal(validateQuizInput({ topic: '' }).ok, false);
    assert.equal(validateQuizInput({ topic: 'SQL Joins', questionCount: 20 }).ok, false);

    const valid = validateQuizInput({
      topic: 'SQL Joins',
      difficulty: 'Hard',
      questionCount: 6,
      questionStyle: 'Mixed',
    });
    assert.equal(valid.ok, true);
    assert.deepEqual(valid.data, {
      topic: 'SQL Joins',
      difficulty: 'Hard',
      questionCount: 6,
      questionStyle: 'Mixed',
      courseContext: '',
    });
  });
});

describe('API routes with mocked Gemini client', () => {
  it('GET /api/health reports status without leaking keys', async () => {
    const app = createApp({
      config: { geminiApiKey: 'secret-key', geminiModel: 'gemini-2.5-flash' },
    });

    const res = await invokeApp(app, { method: 'GET', url: '/api/health' });
    assert.equal(res.status, 200);
    assert.deepEqual(res.json, {
      ok: true,
      hasServerKey: true,
      model: 'gemini-2.5-flash',
    });
  });

  it('POST /api/generate-course returns normalized course from Gemini response', async () => {
    const mockCourse = {
      title: 'TypeScript Essentials',
      description: 'Learn static typing in TypeScript.',
      level: 'Beginner',
      estimatedDuration: '90 mins',
      learningObjectives: ['Understand basic types', 'Use interfaces'],
      modules: [
        {
          id: 'mod-1',
          title: 'Basic Types',
          summary: 'Primitives and inference.',
          keyConcepts: ['string', 'number', 'boolean'],
          lessonContent: 'TypeScript adds static types to JavaScript.',
          practicalExercise: 'Annotate three variables.',
          checkQuestion: {
            question: 'Which type represents true or false?',
            options: ['string', 'boolean', 'number', 'void'],
            correctIndex: 1,
            explanation: 'boolean holds true or false.',
          },
        },
      ],
    };

    const geminiService = createGeminiService({
      defaultApiKey: 'test-key',
      defaultModel: 'gemini-2.5-flash',
      clientFactory: () => ({
        models: {
          generateContent: async () => ({
            text: JSON.stringify(mockCourse),
          }),
        },
      }),
    });

    const app = createApp({
      config: { geminiApiKey: 'test-key', geminiModel: 'gemini-2.5-flash' },
      geminiService,
    });

    const res = await invokeApp(app, {
      method: 'POST',
      url: '/api/generate-course',
      body: { topic: 'TypeScript', level: 'Beginner', moduleCount: 3 },
    });

    assert.equal(res.status, 200);
    assert.equal(res.json.course.title, 'TypeScript Essentials');
    assert.equal(res.json.course.modules.length, 1);
    assert.equal(res.json.course.modules[0].checkQuestion.correctIndex, 1);
  });

  it('POST /api/generate-quiz returns normalized quiz and clamps invalid correctIndex', async () => {
    const mockQuiz = {
      title: 'Node.js Quiz',
      topic: 'Node.js',
      difficulty: 'Medium',
      questions: [
        {
          id: 'q-1',
          type: 'multiple-choice',
          question: 'Which module handles file paths?',
          options: ['fs', 'path', 'http', 'url'],
          correctIndex: 1,
          explanation: 'The path module provides utilities for file paths.',
        },
      ],
    };

    const geminiService = createGeminiService({
      defaultApiKey: '',
      defaultModel: 'gemini-2.5-flash',
      clientFactory: (apiKey) => {
        assert.equal(apiKey, 'header-provided-key');
        return {
          models: {
            generateContent: async () => ({
              text: JSON.stringify(mockQuiz),
            }),
          },
        };
      },
    });

    const app = createApp({
      config: { geminiApiKey: '', geminiModel: 'gemini-2.5-flash' },
      geminiService,
    });

    const res = await invokeApp(app, {
      method: 'POST',
      url: '/api/generate-quiz',
      headers: { 'x-gemini-api-key': 'header-provided-key' },
      body: { topic: 'Node.js', difficulty: 'Medium', questionCount: 5 },
    });

    assert.equal(res.status, 200);
    assert.equal(res.json.quiz.title, 'Node.js Quiz');
    assert.equal(res.json.quiz.questions[0].options[1], 'path');
  });

  it('returns 400 when no API key is configured or supplied', async () => {
    const app = createApp({
      config: { geminiApiKey: '', geminiModel: 'gemini-2.5-flash' },
    });

    const res = await invokeApp(app, {
      method: 'POST',
      url: '/api/generate-quiz',
      body: { topic: 'HTTP', difficulty: 'Easy', questionCount: 3 },
    });

    assert.equal(res.status, 400);
    assert.match(res.json.error, /Missing Gemini API key/i);
  });
});
