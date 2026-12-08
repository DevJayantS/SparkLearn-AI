import { Type } from '@google/genai';

export const COURSE_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const QUIZ_DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
export const QUIZ_STYLES = ['Multiple Choice', 'True / False', 'Mixed'];

export const courseResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Clear, engaging title for the course.' },
    description: { type: Type.STRING, description: 'Concise 2-3 sentence overview of the course.' },
    level: { type: Type.STRING, description: 'Target learner level.' },
    estimatedDuration: { type: Type.STRING, description: 'Realistic estimated completion time, e.g. "2 hours".' },
    learningObjectives: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 5 measurable learning outcomes.',
    },
    modules: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: 'Short module identifier such as mod-1.' },
          title: { type: Type.STRING, description: 'Module title.' },
          summary: { type: Type.STRING, description: 'One-sentence summary of what the module covers.' },
          keyConcepts: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 to 5 core terms or concepts introduced in this module.',
          },
          lessonContent: {
            type: Type.STRING,
            description: 'Clear multi-paragraph explanation teaching the module concepts with concrete examples.',
          },
          practicalExercise: {
            type: Type.STRING,
            description: 'A hands-on activity or reflection prompt for the learner to practice.',
          },
          checkQuestion: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctIndex: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
            },
            required: ['question', 'options', 'correctIndex', 'explanation'],
          },
        },
        required: [
          'id',
          'title',
          'summary',
          'keyConcepts',
          'lessonContent',
          'practicalExercise',
          'checkQuestion',
        ],
      },
    },
  },
  required: [
    'title',
    'description',
    'level',
    'estimatedDuration',
    'learningObjectives',
    'modules',
  ],
};

export const quizResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Clear quiz title.' },
    topic: { type: Type.STRING, description: 'Topic covered by the quiz.' },
    difficulty: { type: Type.STRING, description: 'Quiz difficulty level.' },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: 'Short question id such as q-1.' },
          type: { type: Type.STRING, description: '"multiple-choice" or "true-false".' },
          question: { type: Type.STRING, description: 'The quiz question text.' },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Answer choices (4 options for multiple-choice, 2 options ["True", "False"] for true-false).',
          },
          correctIndex: {
            type: Type.INTEGER,
            description: '0-based index of the correct answer in options.',
          },
          explanation: {
            type: Type.STRING,
            description: 'Brief, helpful explanation of why the correct answer is right.',
          },
        },
        required: ['id', 'type', 'question', 'options', 'correctIndex', 'explanation'],
      },
    },
  },
  required: ['title', 'topic', 'difficulty', 'questions'],
};

export function validateCourseInput(body) {
  const payload = body && typeof body === 'object' ? body : {};
  const topic = typeof payload.topic === 'string' ? payload.topic.trim() : '';
  if (topic.length < 2 || topic.length > 160) {
    return { ok: false, error: 'Topic must be between 2 and 160 characters.' };
  }

  const level = typeof payload.level === 'string' && COURSE_LEVELS.includes(payload.level)
    ? payload.level
    : 'Beginner';

  const rawCount = payload.moduleCount === undefined ? 4 : Number(payload.moduleCount);
  if (!Number.isInteger(rawCount) || rawCount < 3 || rawCount > 8) {
    return { ok: false, error: 'Module count must be an integer between 3 and 8.' };
  }

  const focus = typeof payload.focus === 'string' ? payload.focus.trim().slice(0, 300) : '';

  return {
    ok: true,
    data: {
      topic,
      level,
      moduleCount: rawCount,
      focus,
    },
  };
}

export function validateQuizInput(body) {
  const payload = body && typeof body === 'object' ? body : {};
  const topic = typeof payload.topic === 'string' ? payload.topic.trim() : '';
  if (topic.length < 2 || topic.length > 160) {
    return { ok: false, error: 'Topic must be between 2 and 160 characters.' };
  }

  const difficulty = typeof payload.difficulty === 'string' && QUIZ_DIFFICULTIES.includes(payload.difficulty)
    ? payload.difficulty
    : 'Medium';

  const rawCount = payload.questionCount === undefined ? 5 : Number(payload.questionCount);
  if (!Number.isInteger(rawCount) || rawCount < 3 || rawCount > 15) {
    return { ok: false, error: 'Question count must be an integer between 3 and 15.' };
  }

  const questionStyle = typeof payload.questionStyle === 'string' && QUIZ_STYLES.includes(payload.questionStyle)
    ? payload.questionStyle
    : 'Multiple Choice';

  const courseContext = typeof payload.courseContext === 'string'
    ? payload.courseContext.trim().slice(0, 4000)
    : '';

  return {
    ok: true,
    data: {
      topic,
      difficulty,
      questionCount: rawCount,
      questionStyle,
      courseContext,
    },
  };
}
