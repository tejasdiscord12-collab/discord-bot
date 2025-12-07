const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getMutedRole, parseDuration } = require('../../utils/moderationUtils');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mute')
        .setDescription('Mute a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to mute')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('duration')
                .setDescription('Duration (e.g., 10m, 1h, 1d). Leave empty for indefinite.')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for mute')
                .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    async execute(interaction) {
        const user = interaction.options.getUser('user');
        const member = interaction.guild.members.cache.get(user.id);
        const durationStr = interaction.options.getString('duration');
        const reason = interaction.options.getString('reason') || 'No reason provided';

        if (!member) {
            return interaction.reply({ content: 'User not found in this server.', ephemeral: true });
        }

        if (member.id === interaction.user.id) {
            return interaction.reply({ content: 'You cannot mute yourself!', ephemeral: true });
        }

        if (member.permissions.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({ content: 'Cannot mute an administrator!', ephemeral: true });
        }

        try {
            const mutedRole = await getMutedRole(interaction.guild);
            await member.roles.add(mutedRole);

            let durationMs = 0;
            let durationText = 'Indefinite';

            if (durationStr) {
                durationMs = parseDuration(durationStr);
                if (!durationMs) {
                    return interaction.reply({ content: 'Invalid duration format. Use 10m, 1h, 1d, etc.', ephemeral: true });
                }
                durationText = durationStr;
            }

            const { EmbedBuilder } = require('discord.js');
            const embed = new EmbedBuilder()
                .setColor(0x00FF00) // Green for success
                .setTitle('🔇 User Muted')
                .addFields(
                    { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
                    { name: 'Moderator', value: `${interaction.user.tag}`, inline: true },
                    { name: 'Duration', value: durationText, inline: true },
                    { name: 'Reason', value: reason }
                )
                .setThumbnail(user.displayAvatarURL())
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });

            // DM the user
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor(0xFF0000)
                    .setTitle('🔇 You have been Muted')
                    .setDescription(`You were muted in **${interaction.guild.name}**`)
                    .addFields(
                        { name: 'Duration', value: durationText, inline: true },
                        { name: 'Reason', value: reason, inline: true }
                    )
                    .setTimestamp();
                await user.send({ embeds: [dmEmbed] });
            } catch (error) {
                console.log('Could not DM user');
            }

            // Auto-unmute after duration
            if (durationMs > 0) {
                setTimeout(async () => {
                    try {
                        // Check if still muted before unmuting
                        if (member.roles.cache.has(mutedRole.id)) {
                            await member.roles.remove(mutedRole);
                            const unmuteEmbed = new EmbedBuilder()
                                .setColor(0x00FF00)
                                .setDescription(`🔓 **${user.tag}** has been automatically unmuted.`);
                            await interaction.channel.send({ embeds: [unmuteEmbed] });
                        }
                    } catch (error) {
                        console.error('Error auto-unmuting:', error);
                    }
                }, durationMs);
            }

        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to mute user.', ephemeral: true });
        }
    },
};
