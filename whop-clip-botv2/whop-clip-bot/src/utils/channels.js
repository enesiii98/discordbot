const { ChannelType } = require('discord.js');
const config = require('../config');

/**
 * Finds a text channel in the guild by its configured logical name
 * (e.g. 'clipVault' -> looks for a channel literally named 'clip-vault').
 * Returns null if not found (e.g. /setupserver was never run).
 */
function findChannel(guild, key) {
  if (!guild) return null;
  const name = config.channels[key];
  if (!name) return null;
  return (
    guild.channels.cache.find(
      (c) => c.type === ChannelType.GuildText && c.name === name
    ) || null
  );
}

async function postTo(guild, key, payload) {
  const channel = findChannel(guild, key);
  if (!channel) return null;
  try {
    return await channel.send(payload);
  } catch (err) {
    console.error(`[channels] failed to post to #${config.channels[key]}:`, err.message);
    return null;
  }
}

module.exports = { findChannel, postTo };
