const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const warningsPath = path.join(__dirname, '../../../data/warnings.json');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('warnings')
        .setDescription('View warnings for a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to check')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
    async execute(interaction) {
        const user = interaction.options.getUser('user');

        let warnings = {};
        try {
            if (fs.existsSync(warningsPath)) {
                warnings = JSON.parse(fs.readFileSync(warningsPath, 'utf8'));
            }
        } catch (err) {
            console.error('Error reading warnings file:', err);
        }

        const userWarnings = warnings[user.id] || [];

        if (userWarnings.length === 0) {
            return interaction.reply({ content: `${user.tag} has no warnings.`, ephemeral: true });
        }

        const embed = new EmbedBuilder()
            .setColor(0xFFA500)
            .setTitle(`Warnings for ${user.tag}`)
            .setThumbnail(user.displayAvatarURL())
            .setTimestamp();

        userWarnings.forEach((warn, index) => {
            embed.addFields({
                name: `Warning ${index + 1}`,
                value: `**Reason:** ${warn.reason}\n**Moderator:** <@${warn.moderator}>\n**Date:** <t:${Math.floor(warn.timestamp / 1000)}:d>`
            });
        });

        await interaction.reply({ embeds: [embed] });
    },
};
