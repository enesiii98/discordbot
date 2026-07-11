const { SlashCommandBuilder } = require('discord.js');
const db = require('../../database/db');
const { baseEmbed, errorEmbed, formatMoney } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('campaigns')
    .setDescription('List all campaigns'),

  async execute(interaction) {
    const campaigns = db.campaigns();
    const names = Object.keys(campaigns);

    if (names.length === 0) {
      return interaction.reply({
        embeds: [errorEmbed('No Campaigns Yet', 'Use /addcampaign to create one.')],
      });
    }

    const lines = names.map((name) => {
      const c = campaigns[name];
      const status = c.active ? '🟢 Active' : '🔴 Inactive';
      const created = new Date(c.createdAt).toLocaleDateString();
      return `**${name}** — CPM ${formatMoney(c.cpm)} — ${status} — created ${created}`;
    });

    const embed = baseEmbed('📢 Campaigns').setDescription(lines.join('\n'));
    return interaction.reply({ embeds: [embed] });
  },
};
