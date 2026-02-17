const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('unban')
        .setDescription('Unban management commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('all')
                .setDescription('Unban ALL members from the server (with optional exclusions)')
                .addUserOption(option => option.setName('exclude1').setDescription('First user to keep banned'))
                .addUserOption(option => option.setName('exclude2').setDescription('Second user to keep banned'))
                .addUserOption(option => option.setName('exclude3').setDescription('Third user to keep banned'))
                .addUserOption(option => option.setName('exclude4').setDescription('Fourth user to keep banned'))
                .addUserOption(option => option.setName('exclude5').setDescription('Fifth user to keep banned'))
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'all') {
            const excludedIds = [
                interaction.options.getUser('exclude1')?.id,
                interaction.options.getUser('exclude2')?.id,
                interaction.options.getUser('exclude3')?.id,
                interaction.options.getUser('exclude4')?.id,
                interaction.options.getUser('exclude5')?.id,
            ].filter(id => id !== undefined);

            await interaction.reply({ content: '🔍 Fetching ban list...', ephemeral: true });

            try {
                const bans = await interaction.guild.bans.fetch();

                if (bans.size === 0) {
                    return interaction.editReply({ content: 'There are no banned users in this server.' });
                }

                await interaction.editReply({
                    content: `🔨 Found ${bans.size} banned users. Starting bulk unban${excludedIds.length > 0 ? ` (excluding ${excludedIds.length} specified users)` : ''}...`
                });

                // Fetch an invite link
                let inviteLink = 'No invite link available';
                try {
                    const invites = await interaction.guild.invites.fetch();
                    const invite = invites.first();
                    if (invite) {
                        inviteLink = `https://discord.gg/${invite.code}`;
                    } else {
                        // Try to create an invite if none exist in the current channel or any channel
                        const inviteChannel = interaction.guild.channels.cache.find(c => c.isTextBased());
                        if (inviteChannel) {
                            const newInvite = await inviteChannel.createInvite({ maxAge: 0, maxUses: 0 });
                            inviteLink = `https://discord.gg/${newInvite.code}`;
                        }
                    }
                } catch (inviteError) {
                    console.log('Error fetching invite:', inviteError);
                }

                for (const ban of bans.values()) {
                    if (excludedIds.includes(ban.user.id)) {
                        skippedCount++;
                        continue;
                    }

                    try {
                        // Attempt to DM the user
                        try {
                            const dmEmbed = new EmbedBuilder()
                                .setColor(0x57F287)
                                .setTitle('🔓 Important Update from ' + interaction.guild.name)
                                .setDescription(`This channel got nuked now it fixed join\n\n**Join here:** ${inviteLink}`)
                                .setTimestamp();
                            await ban.user.send({ embeds: [dmEmbed] });
                        } catch (dmError) {
                            console.log(`Could not DM user ${ban.user.tag} (probably closed DMs)`);
                        }

                        await interaction.guild.members.unban(ban.user, `Bulk unban requested by ${interaction.user.tag}`);
                        unbannedCount++;
                    } catch (error) {
                        console.error(`Failed to unban user ${ban.user.tag}:`, error);
                        failedCount++;
                    }
                }

                const embed = new EmbedBuilder()
                    .setColor(0x57F287) // Green
                    .setTitle('🔨 Bulk Unban Complete')
                    .addFields(
                        { name: 'Unbanned', value: `${unbannedCount}`, inline: true },
                        { name: 'Skipped (Excluded)', value: `${skippedCount}`, inline: true },
                        { name: 'Failed', value: `${failedCount}`, inline: true }
                    )
                    .setTimestamp();

                await interaction.followUp({ embeds: [embed], ephemeral: false });

            } catch (error) {
                console.error('Error fetching bans:', error);
                await interaction.editReply({ content: 'Failed to fetch the ban list.' });
            }
        }
    },
};
