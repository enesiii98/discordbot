const { SlashCommandBuilder, ChannelType, PermissionFlagsBits } = require('discord.js');
const config = require('../../config');
const db = require('../../database/db');
const { isAdmin } = require('../../utils/permissions');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setupserver')
    .setDescription('Create (or verify) all categories and channels this bot needs')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('Not Allowed', 'Only admins can run /setupserver.')],
        ephemeral: true,
      });
    }

    await interaction.deferReply();
    const guild = interaction.guild;
    const created = [];
    const skipped = [];

    for (const group of config.serverStructure) {
      let category = guild.channels.cache.find(
        (c) => c.type === ChannelType.GuildCategory && c.name === group.category
      );

      if (!category) {
        category = await guild.channels.create({
          name: group.category,
          type: ChannelType.GuildCategory,
        });
        created.push(`Category: ${group.category}`);
      } else {
        skipped.push(`Category: ${group.category}`);
      }

      for (const chName of group.channels) {
        const existing = guild.channels.cache.find(
          (c) => c.type === ChannelType.GuildText && c.name === chName && c.parentId === category.id
        );
        if (existing) {
          skipped.push(`#${chName}`);
          continue;
        }
        await guild.channels.create({
          name: chName,
          type: ChannelType.GuildText,
          parent: category.id,
        });
        created.push(`#${chName}`);
      }
    }

    // Persist which guild the bot is configured for.
    const cfg = db.config();
    cfg.guildId = guild.id;
    cfg.setupComplete = true;
    db.saveConfig(cfg);

    const embed = successEmbed(
      '✅ Server Setup Complete',
      `**Created (${created.length}):**\n${created.length ? created.join('\n') : '_nothing new_'}\n\n**Already existed (${skipped.length}):**\n${skipped.length ? skipped.join('\n') : '_none_'}`
    );

    return interaction.editReply({ embeds: [embed] });
  },
};
