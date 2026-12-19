const API = "https://api.github.com";
const HEADERS = { "User-Agent": "night-crew-hackathon", Accept: "application/vnd.github+json" };

async function getJson(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${url}`);
  return res.json();
}

export async function fetchOpenIssues(owner, repo) {
  const issues = await getJson(`${API}/repos/${owner}/${repo}/issues?state=open&per_page=50`);
  return issues
    .filter((i) => !i.pull_request)
    .map((i) => ({ id: i.id, number: i.number, title: i.title, createdAt: i.created_at, url: i.html_url }));
}

export async function fetchRecentRepos(owner, limit = 15) {
  const repos = await getJson(`${API}/users/${owner}/repos?per_page=100&sort=pushed`);
  return repos.slice(0, limit).map((r) => ({
    name: r.full_name,
    openIssues: r.open_issues_count,
    pushedAt: r.pushed_at,
    hasLicense: Boolean(r.license),
    hasDescription: Boolean(r.description),
  }));
}
