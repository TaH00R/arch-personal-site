// Fetches GitHub once for every visitor. Browsers calling GitHub directly share
// a limit of 60 requests an hour per IP, which a college network soon uses up.
const GITHUB_API = "https://api.github.com";
// Keep in sync with assets/data/stats.js.
const USERNAME = "TaH00R";

async function github(path) {
  const token = process.env.GITHUB_TOKEN?.trim();
  const response = await fetch(GITHUB_API + path, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "stats-page",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`GitHub API returned HTTP ${response.status}.`);
  return response.json();
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }

  try {
    const [profile, allRepositories] = await Promise.all([
      github(`/users/${USERNAME}`),
      github(`/users/${USERNAME}/repos?sort=updated&per_page=100&type=owner`),
    ]);
    const repositories = allRepositories
      .filter((repo) => !repo.private && repo.name !== USERNAME)
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      .slice(0, 4);

    const totals = new Map();
    const languageMaps = await Promise.all(
      repositories.map((repo) => github(`/repos/${repo.full_name}/languages`)),
    );
    for (const languageMap of languageMaps) {
      for (const [name, bytes] of Object.entries(languageMap)) {
        totals.set(name, (totals.get(name) || 0) + bytes);
      }
    }

    // Vercel's CDN keeps the answer for an hour, then refreshes it in the background.
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=604800");
    return res.status(200).json({
      ok: true,
      profile: {
        id: profile.id,
        login: profile.login,
        name: profile.name,
        bio: profile.bio,
        avatar_url: profile.avatar_url,
        html_url: profile.html_url,
        public_repos: profile.public_repos,
        followers: profile.followers,
        following: profile.following,
        public_gists: profile.public_gists,
      },
      extras: {
        ok: true,
        publicRepoCount: profile.public_repos,
        repositories: repositories.map((repo) => ({
          name: repo.name,
          description: repo.description,
          html_url: repo.html_url,
          language: repo.language,
          stargazers_count: repo.stargazers_count,
        })),
        languages: [...totals.entries()]
          .map(([name, bytes]) => ({ name, bytes }))
          .sort((a, b) => b.bytes - a.bytes)
          .slice(0, 6),
      },
    });
  } catch (error) {
    console.error("GitHub API error:", error);
    return res.status(502).json({ ok: false, error: "Unable to retrieve GitHub data right now." });
  }
};
