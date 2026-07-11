const { EmbedBuilder } = require('discord.js');

const COLORS = {
  primary: 0x5865f2,
  success: 0x57f287,
  warning: 0xfee75c,
  danger: 0xed4245,
  gold: 0xf1c40f,
};

function baseEmbed(title) {
  return new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(title)
    .setTimestamp();
}

function successEmbed(title, description) {
  return baseEmbed(title).setColor(COLORS.success).setDescription(description || null);
}

function errorEmbed(title, description) {
  return baseEmbed(title).setColor(COLORS.danger).setDescription(description || null);
}

function formatMoney(n) {
  return `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

module.exports = { COLORS, baseEmbed, successEmbed, errorEmbed, formatMoney, formatNumber };
