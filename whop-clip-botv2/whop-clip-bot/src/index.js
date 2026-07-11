const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const config = require('./config');
const { loadCommands } = require('./utils/loadCommands');
const { startRefreshScheduler } = require('./schedulers/refreshScheduler');
const { startDailyRecapScheduler } = require('./schedulers/dailyRecap');
const { startWeeklyRecapScheduler } = require('./schedulers/weeklyRecap');

if (!config.token || !config.clientId) {
  console.error('❌ Missing DISCORD_TOKEN or CLIENT_ID. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

// Load commands into a Collection accessible from interactionCreate.
client.commands = new Collection();
for (const [name, command] of loadCommands()) {
  client.commands.set(name, command);
}
console.log(`Loaded ${client.commands.size} command(s).`);

// Load and register events.
const eventsPath = path.join(__dirname, 'events');
for (const file of fs.readdirSync(eventsPath).filter((f) => f.endsWith('.js'))) {
  const event = require(path.join(eventsPath, file));
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args));
  } else {
    client.on(event.name, (...args) => event.execute(...args));
  }
}

client.once('ready', () => {
  startRefreshScheduler(client);
  startDailyRecapScheduler(client);
  startWeeklyRecapScheduler(client);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled promise rejection:', err);
});

client.login(config.token);
