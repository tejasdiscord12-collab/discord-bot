const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('channel')
        .setDescription('Channel management commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('deleteall')
                .setDescription('Delete ALL channels in the server (High Risk)')
                .addChannelOption(option => option.setName('exclude1').setDescription('First channel to keep'))
                .addChannelOption(option => option.setName('exclude2').setDescription('Second channel to keep'))
                .addChannelOption(option => option.setName('exclude3').setDescription('Third channel to keep'))
                .addChannelOption(option => option.setName('exclude4').setDescription('Fourth channel to keep'))
                .addChannelOption(option => option.setName('exclude5').setDescription('Fifth channel to keep'))
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'deleteall') {
            const excludedIds = [
                interaction.options.getChannel('exclude1')?.id,
                interaction.options.getChannel('exclude2')?.id,
                interaction.options.getChannel('exclude3')?.id,
                interaction.options.getChannel('exclude4')?.id,
                interaction.options.getChannel('exclude5')?.id,
            ].filter(id => id !== undefined);

            await interaction.reply({
                content: `⚠️ **WARNING:** You are about to delete channels in this server${excludedIds.length > 0 ? ` (excluding ${excludedIds.length} specified channels)` : ''}. This action is irreversible. Starting deletion in 5 seconds...`,
                ephemeral: false
            });

            // Fetch all channels
            if (!interaction.guild) return interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
            const channels = await interaction.guild.channels.fetch();

            // Wait a bit to let the user see the warning
            setTimeout(async () => {
                const toDelete = [];

                for (const channel of channels.values()) {
                    if (channel.id === interaction.channelId) continue;
                    if (excludedIds.includes(channel.id)) continue;
                    toDelete.push(channel);
                }

                // Concurrent deletion for max speed
                const results = await Promise.allSettled(toDelete.map(channel =>
                    channel.delete('Requested by /channel deleteall command')
                ));

                let deletedCount = 0;
                let failedCount = 0;
                results.forEach((result, index) => {
                    if (result.status === 'fulfilled') {
                        deletedCount++;
                    } else {
                        console.error(`Failed to delete channel ${toDelete[index].name}:`, result.reason);
                        failedCount++;
                    }
                });

                const skippedCount = channels.size - toDelete.length - (excludedIds.includes(interaction.channelId) ? 0 : 1);

                // Finally delete the current channel if not excluded
                if (!excludedIds.includes(interaction.channelId)) {
                    try {
                        const currentChannel = interaction.channel;
                        if (currentChannel) {
                            await currentChannel.delete('Requested by /channel deleteall command');
                        }
                    } catch (error) {
                        console.error('Failed to delete the final channel:', error);
                    }
                } else {
                    await interaction.followUp({ content: `✅ Deletion complete. Deleted: ${deletedCount}, Skipped: ${skippedCount}, Failed: ${failedCount}`, ephemeral: true });
                }

                console.log(`Deletion complete. Deleted: ${deletedCount}, Skipped: ${skippedCount}, Failed: ${failedCount}`);
            }, 5000);
        }
    },
};
