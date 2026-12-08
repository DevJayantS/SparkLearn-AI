const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) {
    throw new Error('Unable to reach backend server.');
  }
  return res.json();
}

async function postJson(url, payload, apiKey) {
  const headers = {
    'Content-Type': 'application/json',
  };
  if (apiKey && apiKey.trim()) {
    headers['x-gemini-api-key'] = apiKey.trim();
  }

  const res = await fetch(`${API_BASE}${url}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}.`);
  }
  return data;
}

export async function generateCourse(payload, apiKey) {
  const data = await postJson('/api/generate-course', payload, apiKey);
  return data.course;
}

export async function generateQuiz(payload, apiKey) {
  const data = await postJson('/api/generate-quiz', payload, apiKey);
  return data.quiz;
}
