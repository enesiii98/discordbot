const { PermissionFlagsBits } = require('discord.js');
const config = require('../config');

function isAdmin(interaction) {
  if (config.adminUserIds.includes(interaction.user.id)) return true;
  if (interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return true;
  return false;
}

module.exports = { isAdmin };
