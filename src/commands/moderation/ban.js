const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ban')
        .setDescription('Ban a user from the server')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to ban')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for ban')
                .setRequired(false))
        .addIntegerOption(option =>
            option.setName('delete_days')
                .setDescription('Days of messages to delete (0-7)')
                .setRequired(false)
                .setMinValue(0)
                .setMaxValue(7))
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

    async execute(interaction) {
        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason') || 'No reason provided';
        const deleteDays = interaction.options.getInteger('delete_days') || 0;

        if (user.id === interaction.user.id) {
            return interaction.reply({ content: 'You cannot ban yourself!', ephemeral: true });
        }

        const member = interaction.guild.members.cache.get(user.id);
        if (member && member.permissions.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({ content: 'Cannot ban an administrator!', ephemeral: true });
        }

        try {
            const { EmbedBuilder } = require('discord.js');

            // DM the user before banning
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor(0xFF0000)
                    .setTitle('🔨 You have been Banned')
                    .setDescription(`You were banned from **${interaction.guild.name}**`)
                    .addFields({ name: 'Reason', value: reason })
                    .setTimestamp();
                await user.send({ embeds: [dmEmbed] });
            } catch (error) {
                console.log('Could not DM user');
            }

            await interaction.guild.members.ban(user, {
                deleteMessageSeconds: deleteDays * 24 * 60 * 60,
                reason: reason
            });

            const embed = new EmbedBuilder()
                .setColor(0xFF0000) // Red for ban
                .setTitle('🔨 User Banned')
                .addFields(
                    { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
                    { name: 'Moderator', value: `${interaction.user.tag}`, inline: true },
                    { name: 'Reason', value: reason }
                )
                .setThumbnail(user.displayAvatarURL())
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });

        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to ban user.', ephemeral: true });
        }
    },
};
