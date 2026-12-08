import { GoogleGenAI } from '@google/genai';
import { courseResponseSchema, quizResponseSchema } from './schemas.js';

export class ApiError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function buildCoursePrompt({ topic, level, moduleCount, focus }) {
  const focusLine = focus ? `Specific learner focus or goals: ${focus}\n` : '';
  return [
    `Create a well-structured, practical ${level}-level mini-course on "${topic}".`,
    focusLine.trim(),
    `Generate exactly ${moduleCount} progressive modules that take the learner from fundamentals to practical application.`,
    'For each module, provide:',
    '- Clear, engaging lessonContent (2 to 4 concise paragraphs with concrete examples).',
    '- 3 to 5 keyConcepts.',
    '- A concrete practicalExercise.',
    '- One checkQuestion with 4 options and a valid 0-based correctIndex (0 to 3).',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildQuizPrompt({ topic, difficulty, questionCount, questionStyle, courseContext }) {
  const styleInstruction =
    questionStyle === 'True / False'
      ? 'All questions must be True / False with options ["True", "False"] and type "true-false".'
      : questionStyle === 'Mixed'
        ? 'Mix Multiple Choice (4 options, type "multiple-choice") and True / False (options ["True", "False"], type "true-false").'
        : 'All questions must be Multiple Choice with 4 plausible options and type "multiple-choice".';

  const contextBlock = courseContext
    ? `\nBase the questions primarily on these course topics/notes:\n${courseContext}\n`
    : '';

  return [
    `Create a ${difficulty}-difficulty quiz on "${topic}" with exactly ${questionCount} questions.`,
    styleInstruction,
    contextBlock.trim(),
    'Ensure each question has unambiguous wording, one strictly correct answer, a valid 0-based correctIndex, and a concise explanation.',
  ]
    .filter(Boolean)
    .join('\n');
}

function normalizeQuizQuestions(questions) {
  if (!Array.isArray(questions)) return [];
  return questions.map((q, index) => {
    const options = Array.isArray(q.options) && q.options.length >= 2 ? q.options : ['True', 'False'];
    const maxIdx = options.length - 1;
    const rawIdx = Number(q.correctIndex);
    const correctIndex = Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx <= maxIdx ? rawIdx : 0;

    return {
      id: q.id || `q-${index + 1}`,
      type: options.length === 2 ? 'true-false' : 'multiple-choice',
      question: String(q.question || '').trim(),
      options: options.map((opt) => String(opt)),
      correctIndex,
      explanation: String(q.explanation || 'No explanation provided.').trim(),
    };
  });
}

function normalizeCourse(course) {
  const modules = Array.isArray(course.modules)
    ? course.modules.map((mod, index) => {
        const check = mod.checkQuestion || {};
        const options = Array.isArray(check.options) && check.options.length >= 2
          ? check.options.map((o) => String(o))
          : ['Option A', 'Option B'];
        const rawIdx = Number(check.correctIndex);
        const correctIndex =
          Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < options.length ? rawIdx : 0;

        return {
          id: mod.id || `mod-${index + 1}`,
          title: String(mod.title || `Module ${index + 1}`),
          summary: String(mod.summary || ''),
          keyConcepts: Array.isArray(mod.keyConcepts) ? mod.keyConcepts.map(String) : [],
          lessonContent: String(mod.lessonContent || ''),
          practicalExercise: String(mod.practicalExercise || ''),
          checkQuestion: {
            question: String(check.question || ''),
            options,
            correctIndex,
            explanation: String(check.explanation || ''),
          },
        };
      })
    : [];

  return {
    title: String(course.title || 'Untitled Course'),
    description: String(course.description || ''),
    level: String(course.level || 'Beginner'),
    estimatedDuration: String(course.estimatedDuration || '1 hour'),
    learningObjectives: Array.isArray(course.learningObjectives)
      ? course.learningObjectives.map(String)
      : [],
    modules,
  };
}

function mapGeminiError(err) {
  if (err instanceof ApiError) return err;
  const status = err?.status || err?.statusCode;
  const message = err?.message || 'Failed to generate content from Gemini API.';

  if (status === 401 || status === 403 || /API_KEY_INVALID|API key not valid|unauthorized/i.test(message)) {
    return new ApiError('Gemini API key is invalid or unauthorized. Please verify your key.', 401);
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|rate limit|quota/i.test(message)) {
    return new ApiError('Gemini API rate limit or quota exceeded. Please try again shortly.', 429);
  }
  return new ApiError(message, status && status >= 400 && status < 600 ? status : 502);
}

export function createGeminiService({ defaultApiKey, defaultModel, clientFactory } = {}) {
  const makeClient =
    clientFactory ||
    ((apiKey) =>
      new GoogleGenAI({
        apiKey,
      }));

  function resolveApiKey(overrideApiKey) {
    const key = (overrideApiKey || defaultApiKey || '').trim();
    if (!key || key === 'your_gemini_api_key_here') {
      throw new ApiError(
        'Missing Gemini API key. Add GEMINI_API_KEY in server/.env or provide one in API Settings.',
        400,
      );
    }
    return key;
  }

  async function generateStructured({ apiKey, prompt, schema, systemInstruction }) {
    const resolvedKey = resolveApiKey(apiKey);
    const ai = makeClient(resolvedKey);

    try {
      const response = await ai.models.generateContent({
        model: defaultModel || 'gemini-2.5-flash',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: schema,
          temperature: 0.7,
        },
      });

      const rawText = typeof response?.text === 'string' ? response.text.trim() : '';
      if (!rawText) {
        throw new ApiError('Gemini API returned an empty response.', 502);
      }

      try {
        return JSON.parse(rawText);
      } catch {
        throw new ApiError('Gemini API returned invalid JSON output.', 502);
      }
    } catch (err) {
      throw mapGeminiError(err);
    }
  }

  return {
    async generateCourse(input, apiKey) {
      const prompt = buildCoursePrompt(input);
      const raw = await generateStructured({
        apiKey,
        prompt,
        schema: courseResponseSchema,
        systemInstruction:
          'You are an expert instructional designer who creates clear, accurate, engaging courses.',
      });
      return normalizeCourse(raw);
    },

    async generateQuiz(input, apiKey) {
      const prompt = buildQuizPrompt(input);
      const raw = await generateStructured({
        apiKey,
        prompt,
        schema: quizResponseSchema,
        systemInstruction:
          'You are an expert educator who writes accurate, unambiguous assessment questions with clear explanations.',
      });
      return {
        title: String(raw.title || `${input.topic} Quiz`),
        topic: String(raw.topic || input.topic),
        difficulty: String(raw.difficulty || input.difficulty),
        questions: normalizeQuizQuestions(raw.questions),
      };
    },
  };
}
