import { useId, useRef, useState } from 'react';
import { generateCourse } from '../api.js';

const SAMPLE_TOPICS = [
  'TypeScript Generics',
  'REST APIs with Node.js',
  'Photosynthesis & Cellular Respiration',
  'Personal Finance Fundamentals',
];

function formatCourseMarkdown(course) {
  const lines = [
    `# ${course.title}`,
    '',
    course.description,
    '',
    `- **Level:** ${course.level}`,
    `- **Estimated Duration:** ${course.estimatedDuration}`,
    '',
    '## Learning Objectives',
    ...course.learningObjectives.map((obj) => `- ${obj}`),
    '',
  ];

  course.modules.forEach((mod, i) => {
    lines.push(`## Module ${i + 1}: ${mod.title}`);
    lines.push('', mod.summary, '');
    lines.push('### Key Concepts', ...mod.keyConcepts.map((c) => `- ${c}`), '');
    lines.push('### Lesson', mod.lessonContent, '');
    lines.push('### Practical Exercise', mod.practicalExercise, '');
    if (mod.checkQuestion?.question) {
      lines.push(
        '### Quick Check',
        mod.checkQuestion.question,
        ...mod.checkQuestion.options.map((opt, idx) => `${idx + 1}. ${opt}`),
        '',
        `**Answer:** ${mod.checkQuestion.options[mod.checkQuestion.correctIndex] || ''} — ${mod.checkQuestion.explanation}`,
        '',
      );
    }
  });

  return lines.join('\n');
}

export default function CourseGenerator({
  apiKey,
  course,
  onCourseGenerated,
  onSaveCourse,
  onCreateQuizFromCourse,
  onAnnounce,
}) {
  const topicInputRef = useRef(null);
  const topicId = useId();
  const topicHintId = useId();
  const topicErrorId = useId();
  const modulesId = useId();
  const focusId = useId();

  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState('Beginner');
  const [moduleCount, setModuleCount] = useState(4);
  const [focus, setFocus] = useState('');
  const [topicInvalid, setTopicInvalid] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const [completedModules, setCompletedModules] = useState({});
  const [checkSelections, setCheckSelections] = useState({});
  const [checkRevealed, setCheckRevealed] = useState({});

  function validateTopicField(value) {
    const trimmed = value.trim();
    return trimmed.length >= 2 && trimmed.length <= 160;
  }

  function handleTopicBlur() {
    if (topic.length > 0) {
      setTopicInvalid(!validateTopicField(topic));
    }
  }

  function handleTopicChange(nextValue) {
    setTopic(nextValue);
    if (topicInvalid && validateTopicField(nextValue)) {
      setTopicInvalid(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSavedNotice(false);

    if (!validateTopicField(topic)) {
      setTopicInvalid(true);
      topicInputRef.current?.focus();
      onAnnounce('Please enter a course topic between 2 and 160 characters.');
      return;
    }

    setIsLoading(true);
    onAnnounce('Generating course with Gemini. Please wait.');

    try {
      const generated = await generateCourse(
        {
          topic: topic.trim(),
          level,
          moduleCount: Number(moduleCount),
          focus: focus.trim(),
        },
        apiKey,
      );
      onCourseGenerated(generated);
      setActiveModuleIndex(0);
      setCompletedModules({});
      setCheckSelections({});
      setCheckRevealed({});
      onAnnounce(`Course "${generated.title}" generated with ${generated.modules.length} modules.`);
    } catch (err) {
      setError(err.message || 'Failed to generate course.');
      onAnnounce(`Error: ${err.message || 'Failed to generate course.'}`);
    } finally {
      setIsLoading(false);
    }
  }

  function handleExportMarkdown() {
    if (!course) return;
    const blob = new Blob([formatCourseMarkdown(course)], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${course.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleSave() {
    if (!course) return;
    onSaveCourse(course);
    setSavedNotice(true);
    onAnnounce('Course saved to your library.');
  }

  const modules = course?.modules || [];
  const activeModule = modules[activeModuleIndex] || modules[0];
  const completedCount = modules.filter((m) => completedModules[m.id]).length;

  return (
    <div className={`generator-grid ${course ? 'has-output' : ''}`}>
      <section className="card" aria-labelledby="course-form-heading">
        <h2 id="course-form-heading" style={{ marginTop: 0 }}>
          Generate a Course
        </h2>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate aria-labelledby="course-form-heading">
          <div className="form-field">
            <label htmlFor={topicId}>
              Course Topic <span aria-hidden="true">*</span>
            </label>
            <span id={topicHintId} className="field-hint">
              Enter any subject, skill, or concept (2–160 characters).
            </span>
            <input
              ref={topicInputRef}
              id={topicId}
              name="topic"
              type="text"
              className={`text-input ${topicInvalid ? 'user-invalid-fallback' : ''}`}
              value={topic}
              onChange={(e) => handleTopicChange(e.target.value)}
              onBlur={handleTopicBlur}
              required
              minLength={2}
              maxLength={160}
              placeholder="e.g., Modern CSS Grid & Flexbox"
              aria-invalid={topicInvalid ? 'true' : 'false'}
              aria-describedby={topicInvalid ? `${topicHintId} ${topicErrorId}` : topicHintId}
            />
            <div id={topicErrorId} className="error-msg">
              <span role="img" aria-label="Error">
                ⚠️
              </span>{' '}
              Enter a course topic between 2 and 160 characters.
            </div>

            <div className="chip-list" aria-label="Example topics">
              {SAMPLE_TOPICS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  className="chip-btn"
                  onClick={() => {
                    handleTopicChange(sample);
                    setTopicInvalid(false);
                  }}
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <fieldset className="form-fieldset">
            <legend>Difficulty Level</legend>
            <div className="radio-group">
              {['Beginner', 'Intermediate', 'Advanced'].map((opt) => (
                <label key={opt} className="radio-label">
                  <input
                    type="radio"
                    name="courseLevel"
                    value={opt}
                    checked={level === opt}
                    onChange={() => setLevel(opt)}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="form-field">
            <label htmlFor={modulesId}>Number of Modules</label>
            <div className="range-row">
              <input
                id={modulesId}
                name="moduleCount"
                type="range"
                className="range-input"
                min={3}
                max={8}
                step={1}
                value={moduleCount}
                onChange={(e) => setModuleCount(Number(e.target.value))}
              />
              <span className="range-badge" aria-live="polite">
                {moduleCount}
              </span>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor={focusId}>Learning Focus (Optional)</label>
            <span className="field-hint">
              Highlight specific goals, tools, or real-world examples you want included.
            </span>
            <textarea
              id={focusId}
              name="focus"
              className="textarea-input"
              maxLength={300}
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              placeholder="e.g., Focus on practical coding examples and common pitfalls."
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={isLoading} aria-busy={isLoading}>
            {isLoading ? 'Generating Course...' : 'Generate Course'}
          </button>
        </form>
      </section>

      {course && (
        <section className="card" aria-labelledby="generated-course-title">
          <h2 id="generated-course-title" style={{ marginTop: 0, marginBottom: '0.4rem' }}>
            {course.title}
          </h2>
          <p style={{ marginTop: 0 }}>{course.description}</p>

          <div className="course-header-meta">
            <span className="pill pill-brand">{course.level}</span>
            <span className="pill">{course.estimatedDuration}</span>
            <span className="pill">{modules.length} modules</span>
          </div>

          {course.learningObjectives?.length > 0 && (
            <div>
              <h3>Learning Objectives</h3>
              <ul>
                {course.learningObjectives.map((obj, idx) => (
                  <li key={idx}>{obj}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="progress-wrap">
            <div className="progress-header">
              <span>Course Progress</span>
              <span>
                {completedCount} of {modules.length} completed
              </span>
            </div>
            <progress max={modules.length || 1} value={completedCount}>
              {completedCount} / {modules.length}
            </progress>
          </div>

          <div className="course-actions">
            <button type="button" className="btn btn-primary" onClick={() => onCreateQuizFromCourse(course)}>
              Generate Quiz from Course
            </button>
            <button type="button" className="btn" onClick={handleSave}>
              {savedNotice ? 'Saved to Library' : 'Save to Library'}
            </button>
            <button type="button" className="btn" onClick={handleExportMarkdown}>
              Export Markdown
            </button>
          </div>

          <nav className="module-nav" aria-label="Course modules">
            {modules.map((mod, idx) => {
              const isActive = idx === activeModuleIndex;
              const isDone = Boolean(completedModules[mod.id]);
              return (
                <button
                  key={mod.id}
                  type="button"
                  className={`module-tab ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => setActiveModuleIndex(idx)}
                >
                  <span>{isDone ? '✓' : `${idx + 1}.`}</span>
                  <span>{mod.title}</span>
                </button>
              );
            })}
          </nav>

          {activeModule && (
            <article aria-labelledby="active-module-heading">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <h3 id="active-module-heading" style={{ margin: 0 }}>
                  Module {activeModuleIndex + 1}: {activeModule.title}
                </h3>
                <button
                  type="button"
                  className="btn btn-sm"
                  aria-pressed={Boolean(completedModules[activeModule.id])}
                  onClick={() =>
                    setCompletedModules((prev) => ({
                      ...prev,
                      [activeModule.id]: !prev[activeModule.id],
                    }))
                  }
                >
                  {completedModules[activeModule.id] ? 'Completed ✓' : 'Mark Complete'}
                </button>
              </div>

              <p className="field-hint" style={{ marginTop: '0.4rem' }}>
                {activeModule.summary}
              </p>

              {activeModule.keyConcepts?.length > 0 && (
                <div className="course-header-meta" aria-label="Key concepts">
                  {activeModule.keyConcepts.map((concept, idx) => (
                    <span key={idx} className="pill">
                      {concept}
                    </span>
                  ))}
                </div>
              )}

              <div className="lesson-paragraphs">
                {activeModule.lessonContent
                  .split(/\n{2,}/)
                  .filter((p) => p.trim())
                  .map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
              </div>

              <div className="exercise-box">
                <strong>Practical Exercise:</strong>
                <p style={{ margin: '0.35rem 0 0' }}>{activeModule.practicalExercise}</p>
              </div>

              {activeModule.checkQuestion?.question && (
                <div className="check-box">
                  <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
                    <legend style={{ fontWeight: 700, marginBottom: '0.5rem' }}>
                      Quick Check: {activeModule.checkQuestion.question}
                    </legend>
                    <div className="option-list">
                      {activeModule.checkQuestion.options.map((option, optIdx) => {
                        const selected = checkSelections[activeModule.id] === optIdx;
                        const revealed = Boolean(checkRevealed[activeModule.id]);
                        const isCorrect = optIdx === activeModule.checkQuestion.correctIndex;
                        let itemClass = 'option-item';
                        if (revealed && isCorrect) itemClass += ' is-correct';
                        else if (revealed && selected && !isCorrect) itemClass += ' is-wrong';
                        else if (selected) itemClass += ' is-selected';

                        return (
                          <label key={optIdx} className={itemClass}>
                            <input
                              type="radio"
                              name={`check-${activeModule.id}`}
                              checked={selected}
                              disabled={revealed}
                              onChange={() =>
                                setCheckSelections((prev) => ({
                                  ...prev,
                                  [activeModule.id]: optIdx,
                                }))
                              }
                            />
                            <span>{option}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  {!checkRevealed[activeModule.id] ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      disabled={checkSelections[activeModule.id] === undefined}
                      onClick={() =>
                        setCheckRevealed((prev) => ({
                          ...prev,
                          [activeModule.id]: true,
                        }))
                      }
                    >
                      Check Answer
                    </button>
                  ) : (
                    <div
                      className={`alert ${
                        checkSelections[activeModule.id] === activeModule.checkQuestion.correctIndex
                          ? 'alert-success'
                          : 'alert-error'
                      }`}
                      role="status"
                      style={{ marginBottom: 0 }}
                    >
                      <span>
                        {checkSelections[activeModule.id] === activeModule.checkQuestion.correctIndex
                          ? 'Correct! '
                          : 'Not quite. '}
                        {activeModule.checkQuestion.explanation}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: '1.25rem',
                  gap: '0.75rem',
                }}
              >
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={activeModuleIndex === 0}
                  onClick={() => setActiveModuleIndex((i) => Math.max(0, i - 1))}
                >
                  Previous Module
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={activeModuleIndex >= modules.length - 1}
                  onClick={() => setActiveModuleIndex((i) => Math.min(modules.length - 1, i + 1))}
                >
                  Next Module
                </button>
              </div>
            </article>
          )}
        </section>
      )}
    </div>
  );
}
