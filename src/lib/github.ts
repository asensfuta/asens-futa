/** GitHub username verification + public stats (no OAuth, zero cost). */
export type GitHubProfile = {
  login: string;
  avatar_url: string;
  html_url: string;
  public_repos: number;
  followers: number;
  bio: string | null;
};

export async function fetchGitHubProfile(
  username: string
): Promise<GitHubProfile | null> {
  const clean = username.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\/.*$/, "");
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/.test(clean)) return null;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "asens-showcase",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  try {
    const res = await fetch(`https://api.github.com/users/${clean}`, {
      headers,
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as GitHubProfile & { message?: string };
    if (data.message) return null;
    return {
      login: data.login,
      avatar_url: data.avatar_url,
      html_url: data.html_url,
      public_repos: data.public_repos ?? 0,
      followers: data.followers ?? 0,
      bio: data.bio ?? null,
    };
  } catch {
    return null;
  }
}

export type GitHubRepoInfo = {
  name: string;
  description: string | null;
  homepage: string | null;
  tags: string[];
};

export async function fetchGitHubRepo(
  repoUrl: string
): Promise<GitHubRepoInfo | null> {
  const match = repoUrl
    .trim()
    .match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git|\/.*)?$/i);
  if (!match) return null;
  const [, owner, repo] = match;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "asens-showcase",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers,
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      name?: string;
      description?: string | null;
      homepage?: string | null;
      language?: string | null;
      topics?: string[];
    };

    const rawTags = [
      ...(data.language ? [data.language] : []),
      ...(Array.isArray(data.topics) ? data.topics : []),
    ];
    const seen = new Set<string>();
    const tags: string[] = [];
    for (const t of rawTags) {
      const clean = t.trim();
      if (!clean || clean.length > 24) continue;
      const lower = clean.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      tags.push(clean);
      if (tags.length >= 8) break;
    }

    return {
      name: data.name ?? repo,
      description: data.description ?? null,
      homepage:
        data.homepage && /^https?:\/\//i.test(data.homepage)
          ? data.homepage
          : null,
      tags,
    };
  } catch {
    return null;
  }
}
