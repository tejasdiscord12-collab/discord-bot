const { Events } = require('discord.js');
const { checkRateLimit, takeAction, logAction } = require('../utils/antiNukeUtils');

module.exports = {
    name: Events.ChannelDelete,
    async execute(channel) {
        if (!channel.guild) return;

        // Fetch audit logs to find executor
        try {
            const auditLogs = await channel.guild.fetchAuditLogs({
                limit: 1,
                type: 12 // ChannelDelete
            });
            const entry = auditLogs.entries.first();

            if (!entry) return; // Can't find who did it
            const executor = entry.executor;

            // Check limits (using 5 seconds window buffer to catch multiple deletes)
            // Note: entry.createdTimestamp is when the action happened. 
            // Better to track by executor.id

            // NOTE: Audit logs might be slightly delayed or cached. 
            // We use the executor logic.

            if (checkRateLimit(channel.guild.id, executor.id, 'channelDelete')) {
                const banned = await takeAction(channel.guild, executor.id, 'Anti-Nuke: Mass Channel Deletion');
                if (banned) {
                    await logAction(channel.guild, executor.id, 'channelDelete', 'Mass Channel Deletion');
                }
            }
        } catch (error) {
            console.error('Error in anti-nuke channelDelete:', error);
        }
    }
};
