const { Events } = require('discord.js');
const { checkRateLimit, takeAction, logAction } = require('../utils/antiNukeUtils');

module.exports = {
    name: Events.GuildBanAdd,
    async execute(ban) {
        // ban.guild, ban.user
        try {
            const auditLogs = await ban.guild.fetchAuditLogs({
                limit: 1,
                type: 22 // MemberBanAdd
            });
            const entry = auditLogs.entries.first();

            if (!entry) return;
            const executor = entry.executor;

            // Important: Don't ban the bot itself if it's doing the banning (e.g. from /ban command)
            // checkRateLimit checks exemption list, so make sure bot ID or owner ID is in exemption list in config.

            if (checkRateLimit(ban.guild.id, executor.id, 'ban')) {
                const banned = await takeAction(ban.guild, executor.id, 'Anti-Nuke: Mass Ban');
                if (banned) {
                    await logAction(ban.guild, executor.id, 'ban', 'Mass Ban');
                }
            }
        } catch (error) {
            console.error('Error in anti-nuke banAdd:', error);
        }
    }
};
