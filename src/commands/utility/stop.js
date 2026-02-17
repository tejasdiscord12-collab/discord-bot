const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stop')
        .setDescription('Gracefully shuts down the bot.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(interaction) {
        await interaction.reply({ content: '🛑 Shutting down...', ephemeral: true });

        console.log(`Stop command initiated by ${interaction.user.tag}`);

        // Graceful shutdown
        setTimeout(() => {
            interaction.client.destroy();
            process.exit(0);
        }, 1000);
    },
};
