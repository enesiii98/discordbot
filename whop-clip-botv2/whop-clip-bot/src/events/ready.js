module.exports = {
  once: true,
  // discord.js v14.16+ renamed this to 'clientReady' but 'ready' still fires
  // as an alias, so 'ready' is used here for the widest compatibility.
  name: 'ready',
  execute(client) {
    console.log(`✅ Logged in as ${client.user.tag}`);
    console.log(`   Serving ${client.guilds.cache.size} guild(s).`);
    console.log('   If /setupserver has not been run yet, run it now in your server.');
  },
};
