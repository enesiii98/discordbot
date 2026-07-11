const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../../database/db');
const { isAdmin } = require('../../utils/permissions');
const { successEmbed, errorEmbed, formatMoney } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('editcampaign')
    .setDescription('Edit a campaign\'s CPM or active status')
    .addStringOption((opt) =>
      opt.setName('name').setDescription('Campaign name').setRequired(true)
    )
    .addNumberOption((opt) =>
      opt.setName('cpm').setDescription('New CPM rate').setRequired(false).setMinValue(0)
    )
    .addBooleanOption((opt) =>
      opt.setName('active').setDescription('Set campaign active/inactive').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('Not Allowed', 'Only admins can edit campaigns.')],
        ephemeral: true,
      });
    }

    const name = interaction.options.getString('name').trim();
    const cpm = interaction.options.getNumber('cpm');
    const active = interaction.options.getBoolean('active');

    const campaigns = db.campaigns();
    if (!campaigns[name]) {
      return interaction.reply({
        embeds: [errorEmbed('Not Found', `No campaign named **${name}** exists.`)],
        ephemeral: true,
      });
    }

    if (cpm === null && active === null) {
      return interaction.reply({
        embeds: [errorEmbed('Nothing To Update', 'Provide a new `cpm` and/or `active` value.')],
        ephemeral: true,
      });
    }

    if (cpm !== null) campaigns[name].cpm = cpm;
    if (active !== null) campaigns[name].active = active;
    db.saveCampaigns(campaigns);

    return interaction.reply({
      embeds: [
        successEmbed(
          '✅ Campaign Updated',
          `**${name}** — CPM: ${formatMoney(campaigns[name].cpm)} — ${campaigns[name].active ? '🟢 Active' : '🔴 Inactive'}`
        ),
      ],
    });
  },
};
