const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('lock')
        .setDescription('Lock the current channel.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    async execute(interaction) {
        try {
            await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                SendMessages: false,
            });
            await interaction.reply({ content: '🔒 Channel has been locked.', ephemeral: false });
        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to lock the channel.', ephemeral: true });
        }
    },
};
