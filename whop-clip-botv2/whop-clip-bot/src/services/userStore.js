const db = require('../database/db');

function defaultUser(username) {
  return {
    username,
    totalClips: 0,
    totalViews: 0,
    totalEarnings: 0,
    xp: 0,
    level: 1,
    currentStreak: 0,
    longestStreak: 0,
    lastSubmissionDate: null,
    achievements: [],
    dailyGoal: null, // { amount, progress, date, completed }
  };
}

function getOrCreateUser(userId, username) {
  const users = db.users();
  if (!users[userId]) {
    users[userId] = defaultUser(username);
    db.saveUsers(users);
  } else if (username && users[userId].username !== username) {
    users[userId].username = username;
    db.saveUsers(users);
  }
  return users[userId];
}

function saveUser(userId, userObj) {
  const users = db.users();
  users[userId] = userObj;
  db.saveUsers(users);
}

module.exports = { defaultUser, getOrCreateUser, saveUser };
