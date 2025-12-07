const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const warningsPath = path.join(__dirname, '../../../data/warnings.json');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('warn')
        .setDescription('Warns a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to warn')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('The reason for the warning')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers), // Restrict to mods
    async execute(interaction) {
        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason');

        // Load warnings
        let warnings = {};
        try {
            if (fs.existsSync(warningsPath)) {
                warnings = JSON.parse(fs.readFileSync(warningsPath, 'utf8'));
            }
        } catch (err) {
            console.error('Error reading warnings file:', err);
        }

        // Add warning
        if (!warnings[user.id]) {
            warnings[user.id] = [];
        }

        const warningData = {
            moderator: interaction.user.id,
            reason: reason,
            timestamp: Date.now()
        };

        warnings[user.id].push(warningData);

        // Save warnings
        try {
            fs.writeFileSync(warningsPath, JSON.stringify(warnings, null, 4));
        } catch (err) {
            console.error('Error writing warnings file:', err);
            return interaction.reply({ content: 'Failed to save warning.', ephemeral: true });
        }

        // Send DM
        try {
            await user.send(`You have been warned in ${interaction.guild.name} for: ${reason}`);
        } catch (err) {
            console.log(`Could not send DM to ${user.tag}`);
        }

        const embed = new EmbedBuilder()
            .setColor(0xFFA500)
            .setTitle('User Warned')
            .setDescription(`${user} has been warned.`)
            .addFields(
                { name: 'Reason', value: reason },
                { name: 'Moderator', value: `${interaction.user}` }
            )
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },
};
