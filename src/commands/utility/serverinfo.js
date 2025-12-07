const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('serverinfo')
        .setDescription('Displays detailed information about the server'),
    async execute(interaction) {
        const { guild } = interaction;
        const owner = await guild.fetchOwner();

        const tierEmojis = {
            0: '⚪',
            1: '🟣',
            2: '🟣🟣',
            3: '🟣🟣🟣'
        };

        const tierNames = {
            0: 'No Boost',
            1: 'Level 1',
            2: 'Level 2',
            3: 'Level 3'
        };

        const verificationLevels = {
            0: 'None',
            1: 'Low',
            2: 'Medium',
            3: 'High',
            4: 'Very High'
        };

        const textChannels = guild.channels.cache.filter(c => c.type === 0).size;
        const voiceChannels = guild.channels.cache.filter(c => c.type === 2).size;
        const categories = guild.channels.cache.filter(c => c.type === 4).size;

        const embed = new EmbedBuilder()
            .setColor(0xED4245)
            .setAuthor({
                name: guild.name,
                iconURL: guild.iconURL({ dynamic: true })
            })
            .setTitle('📊 Server Information')
            .setDescription(`**${guild.description || 'No description set'}**`)
            .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
            .addFields(
                {
                    name: '👑 Owner',
                    value: `${owner.user.tag}\n\`${owner.user.id}\``,
                    inline: true
                },
                {
                    name: '📅 Created',
                    value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`,
                    inline: true
                },
                {
                    name: '🔐 Verification',
                    value: verificationLevels[guild.verificationLevel],
                    inline: true
                },
                {
                    name: '👥 Members',
                    value: `**Total:** ${guild.memberCount}\n**Humans:** ${guild.members.cache.filter(m => !m.user.bot).size}\n**Bots:** ${guild.members.cache.filter(m => m.user.bot).size}`,
                    inline: true
                },
                {
                    name: '💬 Channels',
                    value: `**Total:** ${guild.channels.cache.size}\n**Text:** ${textChannels}\n**Voice:** ${voiceChannels}\n**Categories:** ${categories}`,
                    inline: true
                },
                {
                    name: '🎭 Roles',
                    value: `${guild.roles.cache.size} roles`,
                    inline: true
                },
                {
                    name: '😀 Emojis',
                    value: `**Total:** ${guild.emojis.cache.size}\n**Static:** ${guild.emojis.cache.filter(e => !e.animated).size}\n**Animated:** ${guild.emojis.cache.filter(e => e.animated).size}`,
                    inline: true
                },
                {
                    name: `${tierEmojis[guild.premiumTier]} Boost Status`,
                    value: `**Level:** ${tierNames[guild.premiumTier]}\n**Boosts:** ${guild.premiumSubscriptionCount || 0}`,
                    inline: true
                },
                {
                    name: '🆔 Server ID',
                    value: `\`${guild.id}\``,
                    inline: true
                }
            )
            .setImage(guild.bannerURL({ size: 1024 }))
            .setFooter({
                text: `RearMC • Requested by ${interaction.user.tag}`,
                iconURL: interaction.user.displayAvatarURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },
};
