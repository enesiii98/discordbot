const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../../database/db');
const { isAdmin } = require('../../utils/permissions');
const { successEmbed, errorEmbed, formatMoney } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('addcampaign')
    .setDescription('Create a new clipping campaign')
    .addStringOption((opt) =>
      opt.setName('name').setDescription('Campaign name').setRequired(true)
    )
    .addNumberOption((opt) =>
      opt.setName('cpm').setDescription('CPM rate (earnings per 1000 views)').setRequired(true).setMinValue(0)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('Not Allowed', 'Only admins can add campaigns.')],
        ephemeral: true,
      });
    }

    const name = interaction.options.getString('name').trim();
    const cpm = interaction.options.getNumber('cpm');

    const campaigns = db.campaigns();
    if (campaigns[name]) {
      return interaction.reply({
        embeds: [errorEmbed('Campaign Exists', `A campaign named **${name}** already exists. Use /editcampaign to change its CPM.`)],
        ephemeral: true,
      });
    }

    campaigns[name] = {
      cpm,
      createdAt: new Date().toISOString(),
      active: true,
    };
    db.saveCampaigns(campaigns);

    return interaction.reply({
      embeds: [successEmbed('✅ Campaign Created', `**${name}** — CPM: ${formatMoney(cpm)}`)],
    });
  },
};
