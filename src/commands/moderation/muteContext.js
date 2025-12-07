const { ContextMenuCommandBuilder, ApplicationCommandType, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, PermissionFlagsBits } = require('discord.js');
const { getMutedRole, parseDuration } = require('../../utils/moderationUtils');

module.exports = {
    data: new ContextMenuCommandBuilder()
        .setName('Mute User')
        .setType(ApplicationCommandType.User)
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    async execute(interaction) {
        const targetUser = interaction.targetUser;
        const member = interaction.guild.members.cache.get(targetUser.id);

        if (!member) {
            return interaction.reply({ content: 'User not found in this server.', ephemeral: true });
        }

        if (member.id === interaction.user.id) {
            return interaction.reply({ content: 'You cannot mute yourself!', ephemeral: true });
        }

        if (member.permissions.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({ content: 'Cannot mute an administrator!', ephemeral: true });
        }

        const modal = new ModalBuilder()
            .setCustomId(`mute_modal_${targetUser.id}`)
            .setTitle(`Mute ${targetUser.username}`);

        const durationInput = new TextInputBuilder()
            .setCustomId('duration')
            .setLabel("Duration (e.g. 10m, 1h). Empty = Indefinite")
            .setStyle(TextInputStyle.Short)
            .setRequired(false);

        const reasonInput = new TextInputBuilder()
            .setCustomId('reason')
            .setLabel("Reason for mute")
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(false);

        const firstActionRow = new ActionRowBuilder().addComponents(durationInput);
        const secondActionRow = new ActionRowBuilder().addComponents(reasonInput);

        modal.addComponents(firstActionRow, secondActionRow);

        await interaction.showModal(modal);
    },

    async handleModal(interaction) {
        const targetUserId = interaction.customId.split('_')[2];
        const targetUser = await interaction.client.users.fetch(targetUserId);
        const member = interaction.guild.members.cache.get(targetUserId);

        const durationStr = interaction.fields.getTextInputValue('duration');
        const reason = interaction.fields.getTextInputValue('reason') || 'No reason provided';

        if (!member) {
            return interaction.reply({ content: 'User no longer in server.', ephemeral: true });
        }

        try {
            const mutedRole = await getMutedRole(interaction.guild);
            await member.roles.add(mutedRole);

            let durationMs = 0;
            let durationText = 'indefinitely';

            if (durationStr) {
                durationMs = parseDuration(durationStr);
                if (!durationMs) {
                    return interaction.reply({ content: 'Invalid duration format. Use 10m, 1h, 1d, etc.', ephemeral: true });
                }
                durationText = `for ${durationStr}`;
            }

            await interaction.reply({
                content: `✅ ${targetUser.tag} has been muted ${durationText}.\n**Reason:** ${reason}`,
                ephemeral: false
            });

            // DM the user
            try {
                await targetUser.send(`You have been muted in **${interaction.guild.name}** ${durationText}.\n**Reason:** ${reason}`);
            } catch (error) {
                console.log('Could not DM user');
            }

            // Auto-unmute after duration
            if (durationMs > 0) {
                setTimeout(async () => {
                    try {
                        if (member.roles.cache.has(mutedRole.id)) {
                            await member.roles.remove(mutedRole);
                            await interaction.channel.send(`🔓 ${targetUser.tag} has been automatically unmuted.`);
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
    }
};
