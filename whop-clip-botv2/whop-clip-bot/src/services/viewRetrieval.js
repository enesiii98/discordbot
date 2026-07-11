const axios = require('axios');
const { detectPlatform } = require('../utils/platform');

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
};

const TIMEOUT_MS = 10000;

/**
 * NOTE ON RELIABILITY:
 * YouTube's public watch-page HTML reliably embeds a view count, so that
 * handler works consistently without an API key.
 * TikTok and Instagram render most content client-side via JavaScript and
 * actively fight scraping (rate limits, login walls, layout changes). Their
 * handlers here are BEST EFFORT: they will work sometimes and silently fail
 * other times. That is expected, not a bug. Whenever automatic retrieval
 * fails, fall back to /setviews. Treat /setviews as the reliable path for
 * TikTok and Instagram, not just an emergency backup.
 */

async function getYouTubeViews(url) {
  try {
    const res = await axios.get(url, { headers: HEADERS, timeout: TIMEOUT_MS });
    const html = res.data;

    // Primary: the ytInitialData/videoDetails blob has a plain "viewCount":"12345"
    let match = html.match(/"viewCount":"(\d+)"/);
    if (match) return parseInt(match[1], 10);

    // Secondary: og meta interactionCount (less common on shorts)
    match = html.match(/itemprop="interactionCount" content="(\d+)"/);
    if (match) return parseInt(match[1], 10);

    return null;
  } catch (err) {
    console.error('[viewRetrieval] YouTube fetch failed:', err.message);
    return null;
  }
}

async function getTikTokViews(url) {
  try {
    const res = await axios.get(url, { headers: HEADERS, timeout: TIMEOUT_MS });
    const html = res.data;

    // TikTok embeds a JSON blob with play count under varying key names
    // depending on the page bundle version. Try the common ones.
    let match =
      html.match(/"playCount":(\d+)/) ||
      html.match(/"stats":\{[^}]*"playCount":(\d+)/);
    if (match) return parseInt(match[1], 10);

    return null;
  } catch (err) {
    console.error('[viewRetrieval] TikTok fetch failed:', err.message);
    return null;
  }
}

async function getInstagramViews(url) {
  try {
    const res = await axios.get(url, { headers: HEADERS, timeout: TIMEOUT_MS });
    const html = res.data;

    // Instagram sometimes exposes a video_view_count in embedded JSON for
    // public reels. This frequently fails once a login wall is served instead.
    let match =
      html.match(/"video_view_count":(\d+)/) ||
      html.match(/"play_count":(\d+)/);
    if (match) return parseInt(match[1], 10);

    return null;
  } catch (err) {
    console.error('[viewRetrieval] Instagram fetch failed:', err.message);
    return null;
  }
}

/**
 * Unified entry point. Returns { views: number|null, platform: string }
 */
async function getViews(url) {
  const platform = detectPlatform(url);
  let views = null;

  switch (platform) {
    case 'youtube':
      views = await getYouTubeViews(url);
      break;
    case 'tiktok':
      views = await getTikTokViews(url);
      break;
    case 'instagram':
      views = await getInstagramViews(url);
      break;
    default:
      views = null;
  }

  return { views, platform };
}

module.exports = { getViews, getYouTubeViews, getTikTokViews, getInstagramViews };
