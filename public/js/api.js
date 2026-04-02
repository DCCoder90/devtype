const BASE = '/api';

async function request(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
  return res.json();
}

export const api = {
  getLanguages:    ()              => request('/languages'),
  getRandomSnippet:(langId)        => request(`/snippets/${langId}/random`),
  getNextSnippet:  (langId, excId) => request(`/snippets/${langId}/next?exclude=${encodeURIComponent(excId)}`),
  postScore:       (score)         => fetch(`${BASE}/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(score),
  }),
};
