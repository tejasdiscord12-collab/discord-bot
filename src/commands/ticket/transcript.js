const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('transcript')
        .setDescription('Manage ticket transcripts')
        .addSubcommand(subcommand =>
            subcommand
                .setName('channel')
                .setDescription('Set the transcript channel')
                .addChannelOption(option =>
                    option.setName('target')
                        .setDescription('The channel to send transcripts to')
                        .addChannelTypes(ChannelType.GuildText)
                        .setRequired(true)
                )
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(interaction) {
        if (interaction.options.getSubcommand() === 'channel') {
            const channel = interaction.options.getChannel('target');
            const configPath = path.join(__dirname, '../../../config.json');

            try {
                const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                config.transcriptChannelId = channel.id;
                fs.writeFileSync(configPath, JSON.stringify(config, null, 4));

                await interaction.reply({ content: `Transcript channel has been set to ${channel}.`, ephemeral: true });
            } catch (error) {
                console.error(error);
                await interaction.reply({ content: 'Failed to update transcript channel configuration.', ephemeral: true });
            }
        }
    },
};
