import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchHealth } from './api.js';
import ApiKeyDialog from './components/ApiKeyDialog.jsx';
import CourseGenerator from './components/CourseGenerator.jsx';
import QuizGenerator from './components/QuizGenerator.jsx';
import SavedLibrary from './components/SavedLibrary.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import {
  deleteCourseFromLibrary,
  deleteQuizFromLibrary,
  loadSavedCourses,
  loadSavedQuizzes,
  loadSessionApiKey,
  saveCourseToLibrary,
  saveQuizToLibrary,
  saveSessionApiKey,
} from './storage.js';

const TABS = [
  { id: 'course', label: 'Course Generator' },
  { id: 'quiz', label: 'Quiz Generator' },
  { id: 'library', label: 'Saved Library' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('course');
  const [health, setHealth] = useState({ ok: true, hasServerKey: true, model: 'gemini-2.5-flash', checked: false });
  const [apiKey, setApiKey] = useState(() => loadSessionApiKey());
  const [keyDialogOpen, setKeyDialogOpen] = useState(false);

  const [activeCourse, setActiveCourse] = useState(null);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizPrefill, setQuizPrefill] = useState(null);

  const [savedCourses, setSavedCourses] = useState(() => loadSavedCourses());
  const [savedQuizzes, setSavedQuizzes] = useState(() => loadSavedQuizzes());
  const [announcement, setAnnouncement] = useState('');

  const tabRefs = useRef([]);

  useEffect(() => {
    const active = TABS.find((t) => t.id === activeTab);
    document.title = `${active?.label || 'Studio'} | SparkLearn AI`;
  }, [activeTab]);

  useEffect(() => {
    let cancelled = false;
    fetchHealth()
      .then((data) => {
        if (!cancelled) {
          setHealth({
            ok: Boolean(data.ok),
            hasServerKey: Boolean(data.hasServerKey),
            model: data.model || 'gemini-2.5-flash',
            checked: true,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHealth({
            ok: false,
            hasServerKey: false,
            model: 'gemini-2.5-flash',
            checked: true,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveApiKey = useCallback((nextKey) => {
    setApiKey(nextKey);
    saveSessionApiKey(nextKey);
  }, []);

  const handleCreateQuizFromCourse = useCallback((course) => {
    const summaryContext = course.modules
      .map((mod, idx) => `Module ${idx + 1}: ${mod.title} — ${mod.summary} (Concepts: ${mod.keyConcepts.join(', ')})`)
      .join('\n');

    setQuizPrefill({
      topic: course.title,
      courseContext: summaryContext,
    });
    setActiveTab('quiz');
    setAnnouncement(`Switched to Quiz Generator using context from "${course.title}".`);
  }, []);

  function handleTabKeyDown(e, index) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIdx = (index + 1) % TABS.length;
      setActiveTab(TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIdx = (index - 1 + TABS.length) % TABS.length;
      setActiveTab(TABS[prevIdx].id);
      tabRefs.current[prevIdx]?.focus();
    }
  }

  const totalSaved = savedCourses.length + savedQuizzes.length;
  const needsApiKey = health.checked && health.ok && !health.hasServerKey && !apiKey;

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <header className="app-header">
        <div className="header-inner">
          <div className="brand-block">
            <div className="brand-mark" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 3 2 8l10 5 10-5-10-5Z" />
                <path d="M6 10.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.5" />
              </svg>
            </div>
            <div>
              <h1 className="brand-title">SparkLearn AI</h1>
              <p className="brand-subtitle">Course &amp; Quiz Generator powered by Gemini ({health.model})</p>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setKeyDialogOpen(true)}
            >
              {apiKey ? 'API Key: Session Set' : health.hasServerKey ? 'API Key: Server Ready' : 'Set API Key'}
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="main-content">
        <div className="visually-hidden" aria-live="polite">
          {announcement}
        </div>

        {health.checked && !health.ok && (
          <div className="alert alert-error" role="alert">
            <span>
              Backend server is not reachable. Start the Node.js server (`npm run dev:server`) on port 3001.
            </span>
          </div>
        )}

        {needsApiKey && (
          <div className="alert alert-warning" role="status">
            <span>
              No <code>GEMINI_API_KEY</code> is configured in <code>server/.env</code>. Add it there or click{' '}
              <strong>Set API Key</strong> above to test with a session key.
            </span>
            <button type="button" className="btn btn-sm" onClick={() => setKeyDialogOpen(true)}>
              Set API Key
            </button>
          </div>
        )}

        <div className="tabs-bar" role="tablist" aria-label="Workspace tools">
          {TABS.map((tab, idx) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                className="tab-btn"
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                <span>{tab.label}</span>
                {tab.id === 'library' && <span className="tab-badge">{totalSaved}</span>}
              </button>
            );
          })}
        </div>

        <div
          id="panel-course"
          role="tabpanel"
          aria-labelledby="tab-course"
          hidden={activeTab !== 'course'}
        >
          {activeTab === 'course' && (
            <CourseGenerator
              apiKey={apiKey}
              course={activeCourse}
              onCourseGenerated={setActiveCourse}
              onSaveCourse={(course) => setSavedCourses(saveCourseToLibrary(course))}
              onCreateQuizFromCourse={handleCreateQuizFromCourse}
              onAnnounce={setAnnouncement}
            />
          )}
        </div>

        <div
          id="panel-quiz"
          role="tabpanel"
          aria-labelledby="tab-quiz"
          hidden={activeTab !== 'quiz'}
        >
          {activeTab === 'quiz' && (
            <QuizGenerator
              apiKey={apiKey}
              quiz={activeQuiz}
              prefill={quizPrefill}
              onClearPrefill={() => setQuizPrefill(null)}
              onQuizGenerated={setActiveQuiz}
              onSaveQuiz={(quiz) => setSavedQuizzes(saveQuizToLibrary(quiz))}
              onAnnounce={setAnnouncement}
            />
          )}
        </div>

        <div
          id="panel-library"
          role="tabpanel"
          aria-labelledby="tab-library"
          hidden={activeTab !== 'library'}
        >
          {activeTab === 'library' && (
            <SavedLibrary
              courses={savedCourses}
              quizzes={savedQuizzes}
              onOpenCourse={(course) => {
                setActiveCourse(course);
                setActiveTab('course');
              }}
              onDeleteCourse={(id) => setSavedCourses(deleteCourseFromLibrary(id))}
              onOpenQuiz={(quiz) => {
                setActiveQuiz(quiz);
                setActiveTab('quiz');
              }}
              onDeleteQuiz={(id) => setSavedQuizzes(deleteQuizFromLibrary(id))}
            />
          )}
        </div>
      </main>

      <footer className="app-footer">
        SparkLearn AI — React + Node.js + Gemini API
      </footer>

      <ApiKeyDialog
        open={keyDialogOpen}
        onClose={() => setKeyDialogOpen(false)}
        apiKey={apiKey}
        onSaveApiKey={handleSaveApiKey}
        hasServerKey={health.hasServerKey}
      />
    </div>
  );
}
