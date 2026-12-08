const COURSES_KEY = 'sparklearn_saved_courses_v1';
const QUIZZES_KEY = 'sparklearn_saved_quizzes_v1';
const SESSION_API_KEY = 'sparklearn_gemini_api_key';

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadSavedCourses() {
  return safeRead(COURSES_KEY, []);
}

export function saveCourseToLibrary(course) {
  const items = loadSavedCourses();
  const entry = {
    id: `course-${Date.now()}`,
    savedAt: new Date().toISOString(),
    course,
  };
  const next = [entry, ...items].slice(0, 20);
  safeWrite(COURSES_KEY, next);
  return next;
}

export function deleteCourseFromLibrary(id) {
  const next = loadSavedCourses().filter((item) => item.id !== id);
  safeWrite(COURSES_KEY, next);
  return next;
}

export function loadSavedQuizzes() {
  return safeRead(QUIZZES_KEY, []);
}

export function saveQuizToLibrary(quiz) {
  const items = loadSavedQuizzes();
  const entry = {
    id: `quiz-${Date.now()}`,
    savedAt: new Date().toISOString(),
    quiz,
  };
  const next = [entry, ...items].slice(0, 20);
  safeWrite(QUIZZES_KEY, next);
  return next;
}

export function deleteQuizFromLibrary(id) {
  const next = loadSavedQuizzes().filter((item) => item.id !== id);
  safeWrite(QUIZZES_KEY, next);
  return next;
}

export function loadSessionApiKey() {
  try {
    return sessionStorage.getItem(SESSION_API_KEY) || '';
  } catch {
    return '';
  }
}

export function saveSessionApiKey(value) {
  try {
    if (value && value.trim()) {
      sessionStorage.setItem(SESSION_API_KEY, value.trim());
    } else {
      sessionStorage.removeItem(SESSION_API_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
