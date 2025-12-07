const fs = require('fs');
const path = require('path');
const { EmbedBuilder, PermissionsBitField } = require('discord.js');

const configPath = path.join(__dirname, '../../config.json');
let config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

// Reload config periodically or on demand (simple version: just read here)
// In a real app we might watch the file, but for now we'll assume static or re-read if needed.

// Tracking maps
// key: `guildId-userId-action` -> value: [timestamps]
const actionTracker = new Map();

/**
 * Check if a user is surpassing the rate limit for a specific action
 * @param {string} guildId 
 * @param {string} userId 
 * @param {string} action - 'channelDelete', 'channelCreate', etc.
 * @returns {boolean} - True if limit exceeded (should take action)
 */
function checkRateLimit(guildId, userId, action) {
    if (!config.antiNuke.enabled) return false;
    if (config.exemptedUserIds.includes(userId)) return false;

    const key = `${guildId}-${userId}-${action}`;
    const now = Date.now();
    const timestamps = actionTracker.get(key) || [];

    const limit = config.antiNuke[action]?.limit || 5;
    const window = config.antiNuke[action]?.window || 10000;

    // Filter out old timestamps
    const recentTimestamps = timestamps.filter(t => now - t < window);
    recentTimestamps.push(now);

    actionTracker.set(key, recentTimestamps);

    return recentTimestamps.length > limit;
}

/**
 * Take action against a nuker (ban)
 */
async function takeAction(guild, userId, reason) {
    try {
        const member = await guild.members.fetch(userId).catch(() => null);
        if (member) {
            if (member.bannable) {
                await member.ban({ reason: `[Anti-Nuke] ${reason}` });
                return true;
            }
        } else {
            // Force ban by ID if member object not found
            await guild.members.ban(userId, { reason: `[Anti-Nuke] ${reason}` });
            return true;
        }
    } catch (error) {
        console.error(`Failed to ban potential nuker ${userId}:`, error);
        return false;
    }
    return false;
}

/**
 * Log the anti-nuke action
 */
async function logAction(guild, userId, action, reason) {
    if (!config.logChannelId || config.logChannelId === "YOUR_LOG_CHANNEL_ID") return;

    const logChannel = guild.channels.cache.get(config.logChannelId);
    if (!logChannel) return;

    const embed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('🚨 Anti-Nuke Triggered')
        .setDescription(`**User:** <@${userId}> (${userId})\n**Action:** ${action}\n**Reason:** ${config.antiNuke[action]?.limit} actions in ${config.antiNuke[action]?.window / 1000}s\n**Outcome:** Banned`)
        .setTimestamp();

    await logChannel.send({ embeds: [embed] });
}

module.exports = {
    checkRateLimit,
    takeAction,
    logAction
};
