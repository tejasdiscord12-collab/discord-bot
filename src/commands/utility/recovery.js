const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, AuditLogEvent } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('recovery')
        .setDescription('User recovery commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('dmall')
                .setDescription('DM all users who were recently unbanned with an invite link')
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'dmall') {
            await interaction.reply({ content: '🔍 Fetching audit logs for recent unbans...', ephemeral: true });

            try {
                const uniqueUsersMap = new Map();
                let lastId = null;

                // Fetch up to 500 entries (5 pages of 100)
                for (let i = 0; i < 5; i++) {
                    const options = {
                        type: AuditLogEvent.MemberBanRemove,
                        limit: 100
                    };
                    if (lastId) options.before = lastId;

                    console.log(`[RECOVERY] Fetching page ${i + 1}...`);
                    const auditLogs = await interaction.guild.fetchAuditLogs(options);
                    if (!auditLogs.entries || auditLogs.entries.size === 0) {
                        console.log(`[RECOVERY] No more entries found on page ${i + 1}`);
                        break;
                    }

                    console.log(`[RECOVERY] Found ${auditLogs.entries.size} entries on page ${i + 1}`);

                    auditLogs.entries.forEach(entry => {
                        if (entry.target && !uniqueUsersMap.has(entry.target.id)) {
                            uniqueUsersMap.set(entry.target.id, entry.target);
                        }
                    });

                    lastId = auditLogs.entries.last().id;
                    if (auditLogs.entries.size < 100) break;
                }

                const uniqueUsers = Array.from(uniqueUsersMap.values());
                console.log(`[RECOVERY] Total unique users found: ${uniqueUsers.length}`);

                if (uniqueUsers.length === 0) {
                    return interaction.editReply({ content: 'No recent unbans found in the audit logs.' });
                }

                await interaction.editReply({ content: `🔨 Found ${uniqueUsers.length} previously unbanned users. Creating invite link...` });

                // Fetch or create an invite link
                let inviteLink = 'No invite link available';
                try {
                    const invites = await interaction.guild.invites.fetch();
                    const invite = invites.first();
                    if (invite) {
                        inviteLink = `https://discord.gg/${invite.code}`;
                    } else {
                        const inviteChannel = interaction.guild.channels.cache.find(c => c.isTextBased());
                        if (inviteChannel) {
                            const newInvite = await inviteChannel.createInvite({ maxAge: 0, maxUses: 0 });
                            inviteLink = `https://discord.gg/${newInvite.code}`;
                        }
                    }
                } catch (inviteError) {
                    console.log('Error fetching invite:', inviteError);
                }

                await interaction.editReply({ content: `🚀 Sending DMs to ${uniqueUsers.length} users. This may take a moment... (Successfully DMed: 0)` });

                let successCount = 0;
                let failCount = 0;

                for (let i = 0; i < uniqueUsers.length; i++) {
                    const user = uniqueUsers[i];
                    try {
                        const dmEmbed = new EmbedBuilder()
                            .setColor(0x57F287)
                            .setTitle('🔓 Important Update from ' + interaction.guild.name)
                            .setDescription(`This channel got nuked now it fixed join\n\n**Join here:** ${inviteLink}`)
                            .setTimestamp();

                        await user.send({ embeds: [dmEmbed] });
                        successCount++;
                    } catch (dmError) {
                        console.log(`Could not DM user ${user.tag} (${user.id}): ${dmError.message}`);
                        failCount++;
                    }

                    // Update progress every 5 users
                    if ((i + 1) % 5 === 0 || i === uniqueUsers.length - 1) {
                        try {
                            await interaction.editReply({
                                content: `🚀 Sending DMs: **${i + 1}/${uniqueUsers.length}** users processed... (Success: ${successCount}, Failed: ${failCount})`
                            });
                        } catch (e) { }
                    }
                }

                const finalEmbed = new EmbedBuilder()
                    .setColor(0x57F287)
                    .setTitle('🏁 Recovery Broadcast Complete')
                    .addFields(
                        { name: 'Successful DMs', value: `${successCount}`, inline: true },
                        { name: 'Failed (Closed DMs)', value: `${failCount}`, inline: true }
                    )
                    .setDescription(`Message sent: "This channel got nuked now it fixed join"`)
                    .setTimestamp();

                await interaction.followUp({ embeds: [finalEmbed], ephemeral: false });

            } catch (error) {
                console.error('Recovery DM Error:', error);
                await interaction.editReply({ content: 'Failed to process user recovery.' });
            }
        }
    },
};
