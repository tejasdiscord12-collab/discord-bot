const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check bot latency and status'),
    async execute(interaction) {
        const sent = await interaction.reply({ content: 'Pinging...', fetchReply: true });
        const latency = sent.createdTimestamp - interaction.createdTimestamp;
        const apiLatency = Math.round(interaction.client.ws.ping);

        // Determine latency quality
        let latencyEmoji = '🟢';
        let latencyStatus = 'Excellent';
        if (latency > 200) {
            latencyEmoji = '🟡';
            latencyStatus = 'Good';
        }
        if (latency > 400) {
            latencyEmoji = '🟠';
            latencyStatus = 'Fair';
        }
        if (latency > 600) {
            latencyEmoji = '🔴';
            latencyStatus = 'Poor';
        }

        const uptime = process.uptime();
        const days = Math.floor(uptime / 86400);
        const hours = Math.floor(uptime / 3600) % 24;
        const minutes = Math.floor(uptime / 60) % 60;
        const seconds = Math.floor(uptime % 60);

        const uptimeString = `${days}d ${hours}h ${minutes}m ${seconds}s`;

        const embed = new EmbedBuilder()
            .setColor(0xED4245)
            .setTitle('🏓 Pong!')
            .setDescription(`${latencyEmoji} **Status:** ${latencyStatus}`)
            .addFields(
                { name: '⚡ Bot Latency', value: `\`${latency}ms\``, inline: true },
                { name: '📡 API Latency', value: `\`${apiLatency}ms\``, inline: true },
                { name: '⏰ Uptime', value: `\`${uptimeString}\``, inline: false }
            )
            .setFooter({
                text: `RearMC Bot • Requested by ${interaction.user.tag}`,
                iconURL: interaction.user.displayAvatarURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.editReply({ content: null, embeds: [embed] });
    },
};
