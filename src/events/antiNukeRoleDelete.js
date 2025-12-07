const { Events } = require('discord.js');
const { checkRateLimit, takeAction, logAction } = require('../utils/antiNukeUtils');

module.exports = {
    name: Events.GuildRoleDelete,
    async execute(role) {
        if (!role.guild) return;

        try {
            const auditLogs = await role.guild.fetchAuditLogs({
                limit: 1,
                type: 32 // RoleDelete
            });
            const entry = auditLogs.entries.first();

            if (!entry) return;
            const executor = entry.executor;

            if (checkRateLimit(role.guild.id, executor.id, 'roleDelete')) {
                const banned = await takeAction(role.guild, executor.id, 'Anti-Nuke: Mass Role Deletion');
                if (banned) {
                    await logAction(role.guild, executor.id, 'roleDelete', 'Mass Role Deletion');
                }
            }
        } catch (error) {
            console.error('Error in anti-nuke roleDelete:', error);
        }
    }
};
