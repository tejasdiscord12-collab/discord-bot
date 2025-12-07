const { Events } = require('discord.js');
const { checkRateLimit, takeAction, logAction } = require('../utils/antiNukeUtils');

module.exports = {
    name: Events.ChannelCreate,
    async execute(channel) {
        if (!channel.guild) return;

        try {
            const auditLogs = await channel.guild.fetchAuditLogs({
                limit: 1,
                type: 10 // ChannelCreate
            });
            const entry = auditLogs.entries.first();

            if (!entry) return;
            const executor = entry.executor;

            if (checkRateLimit(channel.guild.id, executor.id, 'channelCreate')) {
                const banned = await takeAction(channel.guild, executor.id, 'Anti-Nuke: Mass Channel Creation');
                if (banned) {
                    await logAction(channel.guild, executor.id, 'channelCreate', 'Mass Channel Creation');
                }
            }
        } catch (error) {
            console.error('Error in anti-nuke channelCreate:', error);
        }
    }
};
