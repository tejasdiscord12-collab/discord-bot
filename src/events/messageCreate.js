const fs = require('fs');
const path = require('path');
const { EmbedBuilder } = require('discord.js');
const { isExemptedUser, containsProhibitedWord, isSpamming, getMutedRole } = require('../utils/moderationUtils');

const configPath = path.join(__dirname, '../../config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

module.exports = {
    name: 'messageCreate',
    async execute(message) {
        if (message.author.bot) return;

        // Check if user is exempted (Owner/Manager)
        if (isExemptedUser(message.author.id)) {
            // IP Auto-Reply for exempted users
            const content = message.content.toLowerCase();
            if (content.includes('ip') || content.includes('server ip') || content.includes('domain')) {
                const ipEmbed = new EmbedBuilder()
                    .setColor(0xED4245)
                    .setTitle('<a:1326911705816629320:1444710322429755503> RearMC Ip Address')
                    .addFields(
                        { name: 'Server IP:', value: 'play.rearmc.fun', inline: false },
                        { name: 'Server Port:', value: '25565 (Java)', inline: false }
                    )
                    .setFooter({ text: `Requested by ${message.author.username}`, iconURL: message.author.displayAvatarURL() });

                await message.reply({ embeds: [ipEmbed] });
            }
            return; // Skip all moderation for exempted users
        }

        // Spam Protection
        if (isSpamming(message.author.id)) {
            try {
                await message.delete();

                const mutedRole = await getMutedRole(message.guild);
                const member = message.guild.members.cache.get(message.author.id);

                if (member && !member.roles.cache.has(mutedRole.id)) {
                    await member.roles.add(mutedRole);

                    const spamEmbed = new EmbedBuilder()
                        .setColor(0xFF0000)
                        .setTitle('🚫 Auto-Mute: Spam Detected')
                        .setDescription(`${message.author} has been muted for 5 minutes for spamming.`);

                    await message.channel.send({ embeds: [spamEmbed] }).then(msg => {
                        setTimeout(() => msg.delete(), 10000);
                    });

                    // DM user
                    try {
                        await message.author.send(`You have been muted in **${message.guild.name}** for 5 minutes due to spam/flooding.`);
                    } catch (error) {
                        console.log('Could not DM user');
                    }

                    // Auto-unmute after 5 minutes
                    setTimeout(async () => {
                        try {
                            await member.roles.remove(mutedRole);
                            await message.channel.send(`🔓 ${message.author.tag} has been automatically unmuted.`);
                        } catch (error) {
                            console.error('Error auto-unmuting:', error);
                        }
                    }, config.spamProtection.muteDuration);
                }
            } catch (error) {
                console.error('Error handling spam:', error);
            }
            return;
        }

        // Auto Moderation - Prohibited Words
        const foundWord = containsProhibitedWord(message.content);

        if (foundWord) {
            try {
                await message.delete();

                const warningEmbed = new EmbedBuilder()
                    .setColor(0xFF0000)
                    .setTitle('⚠️ Auto Moderation')
                    .setDescription(`${message.author}, your message was deleted because it contained prohibited content.`);

                await message.channel.send({ embeds: [warningEmbed] }).then(msg => {
                    setTimeout(() => msg.delete(), 5000);
                });

                // DM the user
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setColor(0xFF0000)
                        .setTitle('⚠️ Warning: Prohibited Content')
                        .setDescription(`Your message in **${message.guild.name}** was deleted because it contained inappropriate language.\n\n**Detected:** ||${foundWord}||\n\nPlease follow the server rules.`)
                        .setTimestamp();

                    await message.author.send({ embeds: [dmEmbed] });
                } catch (err) {
                    // Ignore if DM fails (user might have DMs closed)
                }

                // Log to channel if configured
                if (config.logChannelId && config.logChannelId !== "YOUR_LOG_CHANNEL_ID") {
                    const logChannel = message.guild.channels.cache.get(config.logChannelId);
                    if (logChannel) {
                        const logEmbed = new EmbedBuilder()
                            .setColor(0xFFA500)
                            .setTitle('🛡️ Auto Mod Action')
                            .addFields(
                                { name: 'User', value: `${message.author.tag} (${message.author.id})` },
                                { name: 'Content', value: message.content.substring(0, 1024) },
                                { name: 'Channel', value: `${message.channel}` },
                                { name: 'Detected Word', value: foundWord }
                            )
                            .setTimestamp();
                        logChannel.send({ embeds: [logEmbed] });
                    }
                }
            } catch (error) {
                console.error('Error handling prohibited word:', error);
            }
            return;
        }

        // IP Auto-Reply
        const content = message.content.toLowerCase();
        if (content.includes('ip') || content.includes('server ip') || content.includes('domain')) {
            const ipEmbed = new EmbedBuilder()
                .setColor(0xED4245)
                .setTitle('<a:1326911705816629320:1444710322429755503> RearMC Ip Address')
                .addFields(
                    { name: 'Server IP:', value: 'play.rearmc.fun', inline: false },
                    { name: 'Server Port:', value: '25565 (Java)', inline: false }
                )
                .setFooter({ text: `Requested by ${message.author.username}`, iconURL: message.author.displayAvatarURL() });

            await message.reply({ embeds: [ipEmbed] });
        }
    },
};
