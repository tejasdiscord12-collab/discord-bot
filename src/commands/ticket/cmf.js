const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const path = require('path');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('cmf')
        .setDescription('Sends the ticket panel'),
    async execute(interaction) {
        const bannerPath = path.join(__dirname, '../../../assets/rearmc_banner.jpg');
        const banner = new AttachmentBuilder(bannerPath, { name: 'rearmc_banner.jpg' });

        const embed = new EmbedBuilder()
            .setTitle('<:ticket:1444710285297586357> Welcome to the RearMC Ticket Support Center!')
            .setDescription('Need help or have an issue? You\'re in the right place. Please select the appropriate category below and open a ticket. Our team will get back to you as soon as possible.\n\n' +
                '<a:1405477997670170625:1444710227059409028> **Player Report**\nIf you want to report someone for breaking the rules or hacking, use this ticket.\n\n' +
                '<a:1400305957418045540:1444710364385378457> **General Support**\nFor any general questions or concerns regarding the server, rules, features, or gameplay.\n\n' +
                '<:1400302628851941376:1444710342356631612> **Bug Support**\nFound a bug or glitch? Report it here so we can fix it promptly.\n\n' +
                '⚠️ **Note**: Troll or fake tickets will result in a ticket ban. Please be respectful and only open tickets when necessary.')
            .setColor(0xED4245) // Red color matching the reference image
            .setImage('attachment://rearmc_banner.jpg')
            .setFooter({ text: 'DISCORD.GG/REARMC' });

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('ticket_player_report')
                    .setLabel('Player Report')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji({ id: '1444710227059409028' }),
                new ButtonBuilder()
                    .setCustomId('ticket_general_support')
                    .setLabel('General Support')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji({ id: '1444710364385378457' }),
                new ButtonBuilder()
                    .setCustomId('ticket_bug_support')
                    .setLabel('Bug Support')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji({ id: '1444710342356631612' })
            );

        await interaction.reply({ content: 'Ticket panel sent!', ephemeral: true });
        await interaction.channel.send({ embeds: [embed], components: [row], files: [banner] });
    },
};
