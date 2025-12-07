const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('kick')
        .setDescription('Kick a user from the server')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to kick')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for kick')
                .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

    async execute(interaction) {
        const user = interaction.options.getUser('user');
        const member = interaction.guild.members.cache.get(user.id);
        const reason = interaction.options.getString('reason') || 'No reason provided';

        if (!member) {
            return interaction.reply({ content: 'User not found in this server.', ephemeral: true });
        }

        if (user.id === interaction.user.id) {
            return interaction.reply({ content: 'You cannot kick yourself!', ephemeral: true });
        }

        if (member.permissions.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({ content: 'Cannot kick an administrator!', ephemeral: true });
        }

        try {
            // DM the user before kicking
            try {
                await user.send(`You have been kicked from **${interaction.guild.name}**.\n**Reason:** ${reason}`);
            } catch (error) {
                console.log('Could not DM user');
            }

            await member.kick(reason);

            await interaction.reply({
                content: `✅ ${user.tag} has been kicked.\n**Reason:** ${reason}`,
                ephemeral: false
            });

        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to kick user.', ephemeral: true });
        }
    },
};
