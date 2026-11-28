const axios = require('axios');

/**
 * Fetches public GitHub profile and repositories via GitHub REST API v3.
 * Never fabricates stats on failure.
 */
async function fetchGitHubPublicProfile(username) {
  const clean = String(username || '').trim();
  if (!clean) throw new Error('GitHub username is required.');

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SkillMint-Mobile-App',
  };

  const [userRes, reposRes] = await Promise.all([
    axios.get(`https://api.github.com/users/${encodeURIComponent(clean)}`, { headers, timeout: 6000 }),
    axios.get(`https://api.github.com/users/${encodeURIComponent(clean)}/repos?sort=updated&per_page=15`, {
      headers,
      timeout: 6000,
    }),
  ]);

  const langCounts = {};
  (reposRes.data || []).forEach((r) => {
    if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
  });
  const topLanguages = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([lang]) => lang);

  return {
    publicRepos: userRes.data.public_repos || 0,
    followers: userRes.data.followers || 0,
    following: userRes.data.following || 0,
    avatarUrl: userRes.data.avatar_url || '',
    bio: userRes.data.bio || '',
    topLanguages,
    lastSyncedAt: new Date(),
    isLiveSynced: true,
  };
}

/**
 * Attempts to read public Codolio profile data via Codolio's observed public profile endpoint.
 * Note: Codolio does not publish an official public developer API; if unavailable, rate-limited,
 * or empty, this clearly reports unavailability so the app falls back to manual/demo mode
 * without ever fabricating real-time coding statistics.
 */
async function tryFetchCodolioPublicProfile(usernameOrUrl) {
  const raw = String(usernameOrUrl || '').trim();
  if (!raw) {
    return { supported: false, reason: 'No Codolio username or profile URL provided.' };
  }

  let userKey = raw;
  if (raw.includes('codolio.com')) {
    const parts = raw.replace(/\/+$/, '').split('/');
    userKey = parts[parts.length - 1];
  }

  try {
    const response = await axios.get(
      `https://api.codolio.com/github/profile?userKey=${encodeURIComponent(userKey)}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'SkillMint-Mobile-App',
        },
        timeout: 5500,
      }
    );

    const payload = response.data && (response.data.data || response.data);
    if (!payload || typeof payload !== 'object') {
      return {
        supported: false,
        userKey,
        reason: 'Codolio returned an unrecognized response format.',
      };
    }

    // Extract fields only if present in actual response
    const total = Number(payload.totalQuestions || payload.totalSolved || 0);
    if (!total && !payload.platformProfiles) {
      return {
        supported: false,
        userKey,
        reason: 'Public stats were not exposed by Codolio for this profile.',
      };
    }

    return {
      supported: true,
      userKey,
      data: payload,
    };
  } catch (err) {
    const status = err.response ? err.response.status : null;
    return {
      supported: false,
      userKey,
      reason:
        status === 404
          ? `Codolio profile "${userKey}" was not found publicly.`
          : 'Codolio does not provide an officially supported public API or is currently unreachable. Use Manual Entry or Demo Insights Mode.',
    };
  }
}

module.exports = { fetchGitHubPublicProfile, tryFetchCodolioPublicProfile };
