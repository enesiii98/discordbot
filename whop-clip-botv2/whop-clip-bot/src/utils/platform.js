/**
 * Detect which platform a clip URL belongs to.
 * Returns one of: 'youtube', 'tiktok', 'instagram', 'unknown'
 */
function detectPlatform(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();

    if (host.includes('youtube.com') || host.includes('youtu.be')) return 'youtube';
    if (host.includes('tiktok.com')) return 'tiktok';
    if (host.includes('instagram.com')) return 'instagram';
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

function isValidUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

module.exports = { detectPlatform, isValidUrl };
