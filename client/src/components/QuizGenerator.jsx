import { useEffect, useId, useRef, useState } from 'react';
import { generateQuiz } from '../api.js';

const QUIZ_SAMPLES = [
  'JavaScript Promises & Async/Await',
  'HTTP Status Codes',
  'World Geography Capitals',
  'SQL Joins & Indexing',
];

export default function QuizGenerator({
  apiKey,
  quiz,
  prefill,
  onClearPrefill,
  onQuizGenerated,
  onSaveQuiz,
  onAnnounce,
}) {
  const topicInputRef = useRef(null);
  const topicId = useId();
  const topicHintId = useId();
  const topicErrorId = useId();
  const countId = useId();

  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [questionStyle, setQuestionStyle] = useState('Multiple Choice');
  const [courseContext, setCourseContext] = useState('');
  const [topicInvalid, setTopicInvalid] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  // Interactive player state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState({});
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (prefill) {
      setTopic(prefill.topic || '');
      setCourseContext(prefill.courseContext || '');
      setTopicInvalid(false);
      onClearPrefill?.();
    }
  }, [prefill, onClearPrefill]);

  useEffect(() => {
    setCurrentIdx(0);
    setAnswers({});
    setChecked({});
    setFinished(false);
    setSavedNotice(false);
  }, [quiz]);

  function validateTopicField(value) {
    const trimmed = value.trim();
    return trimmed.length >= 2 && trimmed.length <= 160;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSavedNotice(false);

    if (!validateTopicField(topic)) {
      setTopicInvalid(true);
      topicInputRef.current?.focus();
      onAnnounce('Please enter a quiz topic between 2 and 160 characters.');
      return;
    }

    setIsLoading(true);
    onAnnounce('Generating quiz with Gemini. Please wait.');

    try {
      const generated = await generateQuiz(
        {
          topic: topic.trim(),
          difficulty,
          questionCount: Number(questionCount),
          questionStyle,
          courseContext,
        },
        apiKey,
      );
      onQuizGenerated(generated);
      onAnnounce(`Quiz "${generated.title}" generated with ${generated.questions.length} questions.`);
    } catch (err) {
      setError(err.message || 'Failed to generate quiz.');
      onAnnounce(`Error: ${err.message || 'Failed to generate quiz.'}`);
    } finally {
      setIsLoading(false);
    }
  }

  function handleRetake() {
    setCurrentIdx(0);
    setAnswers({});
    setChecked({});
    setFinished(false);
    onAnnounce('Quiz reset. Ready to retake.');
  }

  function handleSave() {
    if (!quiz) return;
    onSaveQuiz(quiz);
    setSavedNotice(true);
    onAnnounce('Quiz saved to your library.');
  }

  const questions = quiz?.questions || [];
  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.keys(checked).length;
  const correctCount = questions.reduce(
    (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
    0,
  );

  return (
    <div className={`generator-grid ${quiz ? 'has-output' : ''}`}>
      <section className="card" aria-labelledby="quiz-form-heading">
        <h2 id="quiz-form-heading" style={{ marginTop: 0 }}>
          Generate a Quiz
        </h2>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {courseContext && (
          <div className="alert alert-info">
            <span>Using your generated course content as quiz context.</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setCourseContext('')}
            >
              Clear Context
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate aria-labelledby="quiz-form-heading">
          <div className="form-field">
            <label htmlFor={topicId}>
              Quiz Topic <span aria-hidden="true">*</span>
            </label>
            <span id={topicHintId} className="field-hint">
              Enter any subject or skill to test (2–160 characters).
            </span>
            <input
              ref={topicInputRef}
              id={topicId}
              name="topic"
              type="text"
              className={`text-input ${topicInvalid ? 'user-invalid-fallback' : ''}`}
              value={topic}
              onChange={(e) => {
                const next = e.target.value;
                setTopic(next);
                if (topicInvalid && validateTopicField(next)) {
                  setTopicInvalid(false);
                }
              }}
              onBlur={() => {
                if (topic.length > 0) setTopicInvalid(!validateTopicField(topic));
              }}
              required
              minLength={2}
              maxLength={160}
              placeholder="e.g., React Hooks & State Management"
              aria-invalid={topicInvalid ? 'true' : 'false'}
              aria-describedby={topicInvalid ? `${topicHintId} ${topicErrorId}` : topicHintId}
            />
            <div id={topicErrorId} className="error-msg">
              <span role="img" aria-label="Error">
                ⚠️
              </span>{' '}
              Enter a quiz topic between 2 and 160 characters.
            </div>

            <div className="chip-list" aria-label="Example quiz topics">
              {QUIZ_SAMPLES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  className="chip-btn"
                  onClick={() => {
                    setTopic(sample);
                    setTopicInvalid(false);
                  }}
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <fieldset className="form-fieldset">
            <legend>Difficulty</legend>
            <div className="radio-group">
              {['Easy', 'Medium', 'Hard'].map((opt) => (
                <label key={opt} className="radio-label">
                  <input
                    type="radio"
                    name="quizDifficulty"
                    value={opt}
                    checked={difficulty === opt}
                    onChange={() => setDifficulty(opt)}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="form-fieldset">
            <legend>Question Style</legend>
            <div className="radio-group">
              {['Multiple Choice', 'True / False', 'Mixed'].map((opt) => (
                <label key={opt} className="radio-label">
                  <input
                    type="radio"
                    name="questionStyle"
                    value={opt}
                    checked={questionStyle === opt}
                    onChange={() => setQuestionStyle(opt)}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="form-field">
            <label htmlFor={countId}>Number of Questions</label>
            <div className="range-row">
              <input
                id={countId}
                name="questionCount"
                type="range"
                className="range-input"
                min={3}
                max={15}
                step={1}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
              />
              <span className="range-badge" aria-live="polite">
                {questionCount}
              </span>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={isLoading} aria-busy={isLoading}>
            {isLoading ? 'Generating Quiz...' : 'Generate Quiz'}
          </button>
        </form>
      </section>

      {quiz && (
        <section className="card" aria-labelledby="generated-quiz-title">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '0.75rem',
            }}
          >
            <div>
              <h2 id="generated-quiz-title" style={{ marginTop: 0, marginBottom: '0.35rem' }}>
                {quiz.title}
              </h2>
              <div className="course-header-meta" style={{ marginBlock: 0 }}>
                <span className="pill pill-brand">{quiz.difficulty}</span>
                <span className="pill">{questions.length} questions</span>
              </div>
            </div>
            <button type="button" className="btn btn-sm" onClick={handleSave}>
              {savedNotice ? 'Saved to Library' : 'Save to Library'}
            </button>
          </div>

          <div className="progress-wrap">
            <div className="progress-header">
              <span>Quiz Progress</span>
              <span>
                {answeredCount} of {questions.length} checked
              </span>
            </div>
            <progress max={questions.length || 1} value={answeredCount}>
              {answeredCount} / {questions.length}
            </progress>
          </div>

          {!finished && currentQuestion ? (
            <div>
              <p className="field-hint" style={{ marginBottom: '0.5rem' }}>
                Question {currentIdx + 1} of {questions.length}
              </p>

              <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
                <legend style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  {currentQuestion.question}
                </legend>

                <div className="option-list">
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = answers[currentQuestion.id] === idx;
                    const isChecked = Boolean(checked[currentQuestion.id]);
                    const isCorrect = idx === currentQuestion.correctIndex;
                    let cls = 'option-item';
                    if (isChecked && isCorrect) cls += ' is-correct';
                    else if (isChecked && isSelected && !isCorrect) cls += ' is-wrong';
                    else if (isSelected) cls += ' is-selected';

                    return (
                      <label key={idx} className={cls}>
                        <input
                          type="radio"
                          name={`quiz-q-${currentQuestion.id}`}
                          checked={isSelected}
                          disabled={isChecked}
                          onChange={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [currentQuestion.id]: idx,
                            }))
                          }
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {checked[currentQuestion.id] && (
                <div
                  className={`alert ${
                    answers[currentQuestion.id] === currentQuestion.correctIndex
                      ? 'alert-success'
                      : 'alert-error'
                  }`}
                  role="status"
                >
                  <span>
                    {answers[currentQuestion.id] === currentQuestion.correctIndex
                      ? 'Correct! '
                      : 'Incorrect. '}
                    {currentQuestion.explanation}
                  </span>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  marginTop: '1rem',
                }}
              >
                <button
                  type="button"
                  className="btn"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                >
                  Previous
                </button>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {!checked[currentQuestion.id] ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={answers[currentQuestion.id] === undefined}
                      onClick={() => {
                        setChecked((prev) => ({
                          ...prev,
                          [currentQuestion.id]: true,
                        }));
                        const right = answers[currentQuestion.id] === currentQuestion.correctIndex;
                        onAnnounce(
                          `${right ? 'Correct.' : 'Incorrect.'} ${currentQuestion.explanation}`,
                        );
                      }}
                    >
                      Check Answer
                    </button>
                  ) : currentIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setCurrentIdx((i) => i + 1)}
                    >
                      Next Question
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        setFinished(true);
                        onAnnounce(`Quiz complete. You scored ${correctCount} out of ${questions.length}.`);
                      }}
                    >
                      View Results
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div>
              <h3>Quiz Results</h3>
              <div className="quiz-summary-score">
                {correctCount} / {questions.length} (
                {questions.length ? Math.round((correctCount / questions.length) * 100) : 0}%)
              </div>
              <p className="field-hint">
                Review each question and explanation below, or retake the quiz.
              </p>

              <div className="course-actions" style={{ marginBottom: '1.25rem' }}>
                <button type="button" className="btn btn-primary" onClick={handleRetake}>
                  Retake Quiz
                </button>
              </div>

              {questions.map((q, idx) => {
                const chosen = answers[q.id];
                const right = chosen === q.correctIndex;
                return (
                  <div key={q.id} className="review-item">
                    <p style={{ margin: '0 0 0.35rem', fontWeight: 700 }}>
                      {idx + 1}. {q.question}
                    </p>
                    <p style={{ margin: '0 0 0.25rem' }}>
                      <strong style={{ color: right ? 'var(--success)' : 'var(--error)' }}>
                        {right ? '✓ Correct' : '✗ Incorrect'}
                      </strong>{' '}
                      — Your answer: {chosen !== undefined ? q.options[chosen] : 'Unanswered'}
                      {!right && ` | Correct answer: ${q.options[q.correctIndex]}`}
                    </p>
                    <p className="field-hint" style={{ margin: 0 }}>
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
