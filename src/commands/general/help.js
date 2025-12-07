const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Displays a list of available commands'),
    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setColor(0xED4245) // RearMC red theme
            .setTitle('<:ticket:1444710285297586357> RearMC Bot Commands')
            .setDescription('Welcome to the RearMC command center! Here are all available commands:')
            .addFields(
                {
                    name: '\n<a:1405477997670170625:1444710227059409028> **Moderation Commands**',
                    value: '```/mute <user> [duration] [reason] - Mute a user\n/unmute <user> - Unmute a user\n/ban <user> [reason] - Ban a user\n/kick <user> [reason] - Kick a user\n/warn <user> <reason> - Warn a user\n/warnings <user> - View user warnings```',
                    inline: false
                },
                {
                    name: '\n<:ticket:1444710285297586357> **Ticket System**',
                    value: '```/cmf - Setup the ticket support panel```',
                    inline: false
                },
                {
                    name: '\n<a:1400305957418045540:1444710364385378457> **Utility Commands**',
                    value: '```/serverinfo - View detailed server statistics\n/ping - Check bot latency and status\n/help - Display this help menu```',
                    inline: false
                },
                {
                    name: '\n🛡️ **Auto-Moderation**',
                    value: '• Filters prohibited words in multiple languages\n• Detects spam and auto-mutes offenders\n• Auto-replies with server IP when asked\n• Exempts Owner and Manager roles',
                    inline: false
                }
            )
            .setThumbnail(interaction.guild.iconURL({ dynamic: true }))
            .setFooter({
                text: `RearMC Bot • Requested by ${interaction.user.tag}`,
                iconURL: interaction.user.displayAvatarURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },
};
