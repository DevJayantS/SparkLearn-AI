export default function SavedLibrary({
  courses,
  quizzes,
  onOpenCourse,
  onDeleteCourse,
  onOpenQuiz,
  onDeleteQuiz,
}) {
  return (
    <div>
      <section className="card">
        <h2 style={{ marginTop: 0 }}>Saved Courses ({courses.length})</h2>
        {courses.length === 0 ? (
          <p className="field-hint">
            No saved courses yet. Generate a course and click &ldquo;Save to Library&rdquo; to keep it here.
          </p>
        ) : (
          <div className="library-grid">
            {courses.map((item) => (
              <article key={item.id} className="library-card">
                <div>
                  <h3 style={{ marginTop: 0, marginBottom: '0.35rem' }}>{item.course.title}</h3>
                  <p className="field-hint" style={{ margin: '0 0 0.65rem' }}>
                    {item.course.description}
                  </p>
                  <div className="course-header-meta" style={{ marginBlock: 0 }}>
                    <span className="pill">{item.course.level}</span>
                    <span className="pill">{item.course.modules.length} modules</span>
                  </div>
                </div>
                <div className="course-actions" style={{ marginBlockStart: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenCourse(item.course)}
                  >
                    Open Course
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onDeleteCourse(item.id)}
                    aria-label={`Delete saved course ${item.course.title}`}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Saved Quizzes ({quizzes.length})</h2>
        {quizzes.length === 0 ? (
          <p className="field-hint">
            No saved quizzes yet. Generate a quiz and click &ldquo;Save to Library&rdquo; to replay it anytime.
          </p>
        ) : (
          <div className="library-grid">
            {quizzes.map((item) => (
              <article key={item.id} className="library-card">
                <div>
                  <h3 style={{ marginTop: 0, marginBottom: '0.35rem' }}>{item.quiz.title}</h3>
                  <p className="field-hint" style={{ margin: '0 0 0.65rem' }}>
                    Topic: {item.quiz.topic}
                  </p>
                  <div className="course-header-meta" style={{ marginBlock: 0 }}>
                    <span className="pill">{item.quiz.difficulty}</span>
                    <span className="pill">{item.quiz.questions.length} questions</span>
                  </div>
                </div>
                <div className="course-actions" style={{ marginBlockStart: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenQuiz(item.quiz)}
                  >
                    Take Quiz
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onDeleteQuiz(item.id)}
                    aria-label={`Delete saved quiz ${item.quiz.title}`}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
