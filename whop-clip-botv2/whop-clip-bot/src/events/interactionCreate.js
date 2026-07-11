const { errorEmbed } = require('../utils/embeds');

module.exports = {
  once: false,
  name: 'interactionCreate',
  async execute(interaction) {
    const commands = interaction.client.commands;

    if (interaction.isAutocomplete()) {
      const command = commands.get(interaction.commandName);
      if (!command?.autocomplete) return;
      try {
        await command.autocomplete(interaction);
      } catch (err) {
        console.error(`[autocomplete] ${interaction.commandName} failed:`, err);
      }
      return;
    }

    if (!interaction.isChatInputCommand()) return;

    const command = commands.get(interaction.commandName);
    if (!command) {
      console.warn(`[interactionCreate] Unknown command: ${interaction.commandName}`);
      return;
    }

    try {
      await command.execute(interaction);
    } catch (err) {
      console.error(`[interactionCreate] Error running /${interaction.commandName}:`, err);
      const payload = {
        embeds: [errorEmbed('Something Went Wrong', 'That command hit an unexpected error. Check the bot logs for details.')],
        ephemeral: true,
      };
      try {
        if (interaction.deferred || interaction.replied) {
          await interaction.editReply(payload);
        } else {
          await interaction.reply(payload);
        }
      } catch (replyErr) {
        console.error('[interactionCreate] Failed to send error reply:', replyErr);
      }
    }
  },
};
