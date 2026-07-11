/**
 * Revenue = (Views / 1000) * CPM
 */
function calculateEarnings(views, cpm) {
  const v = Number(views) || 0;
  const c = Number(cpm) || 0;
  return Math.round(((v / 1000) * c) * 100) / 100;
}

module.exports = { calculateEarnings };
