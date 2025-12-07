const { PermissionsBitField } = require('discord.js');
const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '../../config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

// Spam tracking
const userMessageTimestamps = new Map();

/**
 * Check if user is exempted from moderation
 */
function isExemptedUser(userId) {
    return config.exemptedUserIds.includes(userId);
}

/**
 * Create or get muted role
 */
async function getMutedRole(guild) {
    let mutedRole = guild.roles.cache.find(role => role.name === 'Muted');

    if (!mutedRole) {
        try {
            mutedRole = await guild.roles.create({
                name: 'Muted',
                color: 0x808080,
                permissions: []
            });

            // Update all channels to deny Send Messages for muted role
            guild.channels.cache.forEach(async (channel) => {
                await channel.permissionOverwrites.create(mutedRole, {
                    SendMessages: false,
                    AddReactions: false,
                    Speak: false
                });
            });
        } catch (error) {
            console.error('Error creating muted role:', error);
        }
    }

    return mutedRole;
}

/**
 * Normalize text for abuse detection (removes spaces, special chars, handles l33t speak)
 */
function normalizeText(text) {
    return text
        .toLowerCase()
        .replace(/\s+/g, '') // Remove spaces
        .replace(/[^a-z0-9]/g, '') // Remove special characters
        .replace(/0/g, 'o')
        .replace(/1/g, 'i')
        .replace(/3/g, 'e')
        .replace(/4/g, 'a')
        .replace(/5/g, 's')
        .replace(/7/g, 't')
        .replace(/8/g, 'b')
        .replace(/@/g, 'a')
        .replace(/\$/g, 's')
        .replace(/!/g, 'i');
}

/**
 * Check if message contains prohibited words
 */
function containsProhibitedWord(message) {
    const normalized = normalizeText(message);
    const content = message.toLowerCase();

    for (const word of config.prohibitedWords) {
        const normalizedWord = normalizeText(word);

        // Check both normalized and original
        if (normalized.includes(normalizedWord) || content.includes(word.toLowerCase())) {
            return word;
        }
    }

    return null;
}

/**
 * Track spam and detect if user is spamming
 */
function isSpamming(userId) {
    const now = Date.now();
    const timestamps = userMessageTimestamps.get(userId) || [];

    // Filter timestamps within the time window
    const recentMessages = timestamps.filter(
        timestamp => now - timestamp < config.spamProtection.timeWindow
    );

    // Add current message timestamp
    recentMessages.push(now);
    userMessageTimestamps.set(userId, recentMessages);

    // Check if exceeded limit
    return recentMessages.length > config.spamProtection.messageLimit;
}

/**
 * Clear spam tracking for a user
 */
function clearSpamTracking(userId) {
    userMessageTimestamps.delete(userId);
}

/**
 * Parse duration string to milliseconds
 * @param {string} durationStr - e.g., "10m", "1h", "1d"
 * @returns {number|null} - Duration in milliseconds or null if invalid
 */
function parseDuration(durationStr) {
    if (!durationStr) return null;

    const regex = /^(\d+)([mhd])$/;
    const match = durationStr.toLowerCase().match(regex);

    if (!match) return null;

    const value = parseInt(match[1]);
    const unit = match[2];

    switch (unit) {
        case 'm': return value * 60 * 1000;
        case 'h': return value * 60 * 60 * 1000;
        case 'd': return value * 24 * 60 * 60 * 1000;
        default: return null;
    }
}

module.exports = {
    isExemptedUser,
    getMutedRole,
    normalizeText,
    containsProhibitedWord,
    isSpamming,
    clearSpamTracking,
    parseDuration
};
