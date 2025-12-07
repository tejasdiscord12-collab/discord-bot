const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getMutedRole } = require('../../utils/moderationUtils');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('unmute')
        .setDescription('Unmute a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to unmute')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    async execute(interaction) {
        const user = interaction.options.getUser('user');
        const member = interaction.guild.members.cache.get(user.id);

        if (!member) {
            return interaction.reply({ content: 'User not found in this server.', ephemeral: true });
        }

        try {
            const mutedRole = await getMutedRole(interaction.guild);

            if (!member.roles.cache.has(mutedRole.id)) {
                return interaction.reply({ content: 'This user is not muted.', ephemeral: true });
            }

            await member.roles.remove(mutedRole);

            await interaction.reply({
                content: `✅ ${user.tag} has been unmuted.`,
                ephemeral: false
            });

            // DM the user
            try {
                await user.send(`You have been unmuted in **${interaction.guild.name}**.`);
            } catch (error) {
                console.log('Could not DM user');
            }

        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to unmute user.', ephemeral: true });
        }
    },
};
