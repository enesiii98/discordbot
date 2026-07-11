const XP_VALUES = {
  submission: 10,
  milestone1k: 20,
  milestone10k: 50,
  milestone100k: 200,
  goalCompleted: 25,
  streak7day: 100,
};

const VIEW_MILESTONES = [
  { threshold: 100000, xp: XP_VALUES.milestone100k, key: 'm100k' },
  { threshold: 10000, xp: XP_VALUES.milestone10k, key: 'm10k' },
  { threshold: 1000, xp: XP_VALUES.milestone1k, key: 'm1k' },
];

/**
 * Given a clip's view count and the milestones it has already earned XP for,
 * return which NEW milestones were just crossed (highest first) and the XP total.
 * `earned` is an array of milestone keys already awarded for this clip.
 */
function checkViewMilestones(views, earnedKeys = []) {
  const newlyEarned = [];
  let xpGained = 0;
  for (const m of VIEW_MILESTONES) {
    if (views >= m.threshold && !earnedKeys.includes(m.key)) {
      newlyEarned.push(m.key);
      xpGained += m.xp;
    }
  }
  return { newlyEarned, xpGained };
}

module.exports = { XP_VALUES, VIEW_MILESTONES, checkViewMilestones };
