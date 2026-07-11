const { REST, Routes } = require('discord.js');
const config = require('./config');
const { loadCommands } = require('./utils/loadCommands');
const db = require('./database/db');

async function main() {
  if (!config.token || !config.clientId) {
    console.error('Missing DISCORD_TOKEN or CLIENT_ID in your .env file.');
    process.exit(1);
  }

  const commands = [...loadCommands().values()].map((c) => c.data.toJSON());
  const rest = new REST({ version: '10' }).setToken(config.token);

  // Prefer an explicit GUILD_ID, then a saved one from a prior /setupserver run,
  // then fall back to global registration (slower to propagate, works everywhere).
  const savedGuildId = db.config().guildId;
  const guildId = config.guildId || savedGuildId;

  try {
    if (guildId) {
      console.log(`Registering ${commands.length} commands to guild ${guildId} (instant)...`);
      await rest.put(Routes.applicationGuildCommands(config.clientId, guildId), { body: commands });
    } else {
      console.log(`Registering ${commands.length} commands globally (can take up to 1 hour to propagate)...`);
      await rest.put(Routes.applicationCommands(config.clientId), { body: commands });
    }
    console.log('✅ Slash commands registered successfully.');
  } catch (err) {
    console.error('❌ Failed to register commands:', err);
    process.exit(1);
  }
}

main();
