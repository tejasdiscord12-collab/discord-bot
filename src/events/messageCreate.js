const fs = require('fs');
const path = require('path');
const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { isExemptedUser, containsProhibitedWord, isSpamming, getMutedRole, parseDuration } = require('../utils/moderationUtils');

const configPath = path.join(__dirname, '../../config.json');

module.exports = {
    name: 'messageCreate',
    async execute(message) {
        if (message.author.bot) return;

        // Load config for dynamic prefix
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        const primaryPrefix = config.prefix || '!';

        // 1. Prefix Command Handling
        if (message.content.startsWith(primaryPrefix) || message.content.startsWith('./')) {
            const prefix = message.content.startsWith(primaryPrefix) ? primaryPrefix : './';
            const args = message.content.slice(prefix.length).trim().split(/ +/);
            const command = args.shift().toLowerCase();

            // Staff Only Commands Check
            if (['mute', 'ban', 'transcript', 'status', 'abuse', 'prefix', 'recoverydm'].includes(command)) {
                if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
                    return message.reply('❌ You do not have permission to use this staff command.');
                }
                console.log(`[DEBUG] Staff command detected: ${prefix}${command} by ${message.author.tag}`);
            }

            // Command: !prefix
            if (command === 'prefix') {
                if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                    return message.reply('❌ You do not have permission to change the prefix.');
                }

                const newPrefix = args[0];
                if (!newPrefix) {
                    return message.reply(`Current prefixes: \`${primaryPrefix}\` and \`./\`. Use \`${primaryPrefix}prefix <new_prefix>\` to change.`);
                }

                config.prefix = newPrefix;
                fs.writeFileSync(configPath, JSON.stringify(config, null, 4));
                return message.reply(`✅ Prefix has been changed to: \`${newPrefix}\``);
            }

            // Command: !status
            if (command === 'status') {
                const serverIp = 'play.rearmc.fun';
                try {
                    const response = await fetch(`https://api.mcsrvstat.us/2/${serverIp}`);
                    const data = await response.json();

                    const statusEmbed = new EmbedBuilder()
                        .setTitle('Server Status: RearMC')
                        .setColor(data.online ? 0x2ECC71 : 0xED4245)
                        .setThumbnail(`https://api.mcsrvstat.us/icon/${serverIp}`);

                    if (data.online) {
                        statusEmbed.addFields(
                            { name: 'Status', value: '🟢 Online', inline: true },
                            { name: 'Players', value: `👤 ${data.players.online}/${data.players.max}`, inline: true },
                            { name: 'Version', value: `🎮 ${data.version}`, inline: true },
                            { name: 'IP Address', value: `🔗 ${serverIp}`, inline: false }
                        );
                        if (data.motd && data.motd.clean) {
                            statusEmbed.setDescription(data.motd.clean.join('\n'));
                        }
                    } else {
                        statusEmbed.setDescription('🔴 The server is currently offline.');
                        statusEmbed.addFields({ name: 'IP Address', value: `🔗 ${serverIp}` });
                    }

                    statusEmbed.setFooter({ text: 'Status updated', iconURL: message.guild.iconURL() }).setTimestamp();
                    await message.reply({ embeds: [statusEmbed] });
                } catch (error) {
                    console.error('Status Error:', error);
                    message.reply('Failed to fetch server status. Please try again later.');
                }
                return;
            }

            // Command: !abuse
            if (command === 'abuse') {
                const subCommand = args[0];
                const word = args[1] ? args[1].toLowerCase() : null;

                try {
                    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

                    if (subCommand === 'add') {
                        if (!word) return message.reply('Usage: `!abuse add <word>`');
                        if (config.prohibitedWords.includes(word)) return message.reply(`"${word}" is already prohibited.`);
                        config.prohibitedWords.push(word);
                        fs.writeFileSync(configPath, JSON.stringify(config, null, 4));
                        await message.reply(`✅ Added "${word}" to prohibited words.`);
                    } else if (subCommand === 'remove') {
                        if (!word) return message.reply('Usage: `!abuse remove <word>`');
                        if (!config.prohibitedWords.includes(word)) return message.reply(`"${word}" is not in the list.`);
                        config.prohibitedWords = config.prohibitedWords.filter(w => w !== word);
                        fs.writeFileSync(configPath, JSON.stringify(config, null, 4));
                        await message.reply(`✅ Removed "${word}" from prohibited words.`);
                    } else if (subCommand === 'list') {
                        const embed = new EmbedBuilder()
                            .setTitle('Prohibited Words')
                            .setColor(0xED4245)
                            .setDescription(config.prohibitedWords.length > 0 ? config.prohibitedWords.join(', ') : 'No words prohibited.')
                            .setTimestamp();
                        await message.reply({ embeds: [embed] });
                    } else {
                        message.reply('Usage: `!abuse <add|remove|list> [word]`');
                    }
                } catch (error) {
                    console.error(error);
                    message.reply('Failed to manage prohibited words.');
                }
                return;
            }

            // Command: !mute
            if (command === 'mute') {
                const target = message.mentions.members.first() || message.guild.members.cache.get(args[0]);
                if (!target) return message.reply('Please mention a valid user to mute.');
                if (target.id === message.author.id) return message.reply('You cannot mute yourself!');
                if (target.permissions.has(PermissionFlagsBits.Administrator)) return message.reply('You cannot mute an administrator!');

                const durationStr = args[1];
                const reason = args.slice(2).join(' ') || 'No reason provided';

                try {
                    const mutedRole = await getMutedRole(message.guild);
                    await target.roles.add(mutedRole);

                    let durationMs = parseDuration(durationStr);
                    let durationText = durationMs ? durationStr : 'Indefinite';

                    const embed = new EmbedBuilder()
                        .setColor(0x00FF00)
                        .setTitle('🔇 User Muted')
                        .addFields(
                            { name: 'User', value: `${target.user.tag}`, inline: true },
                            { name: 'Moderator', value: `${message.author.tag}`, inline: true },
                            { name: 'Duration', value: durationText, inline: true },
                            { name: 'Reason', value: reason }
                        )
                        .setTimestamp();

                    await message.reply({ embeds: [embed] });

                    if (durationMs) {
                        setTimeout(async () => {
                            try {
                                if (target.roles.cache.has(mutedRole.id)) {
                                    await target.roles.remove(mutedRole);
                                    message.channel.send(`🔓 **${target.user.tag}** has been automatically unmuted.`);
                                }
                            } catch (e) { }
                        }, durationMs);
                    }
                } catch (error) {
                    console.error(error);
                    message.reply('Failed to mute the user.');
                }
                return;
            }

            // Command: !ban
            if (command === 'ban') {
                const target = message.mentions.members.first() || message.guild.members.cache.get(args[0]);
                if (!target) return message.reply('Please mention a valid user to ban.');
                if (target.id === message.author.id) return message.reply('You cannot ban yourself!');
                if (target.permissions.has(PermissionFlagsBits.Administrator)) return message.reply('You cannot ban an administrator!');

                const reason = args.slice(1).join(' ') || 'No reason provided';

                try {
                    await target.ban({ reason });
                    const embed = new EmbedBuilder()
                        .setColor(0xFF0000)
                        .setTitle('🔨 User Banned')
                        .addFields(
                            { name: 'User', value: `${target.user.tag}`, inline: true },
                            { name: 'Moderator', value: `${message.author.tag}`, inline: true },
                            { name: 'Reason', value: reason }
                        )
                        .setTimestamp();
                    await message.reply({ embeds: [embed] });
                } catch (error) {
                    console.error(error);
                    message.reply('Failed to ban the user.');
                }
                return;
            }

            // Command: !unban
            if (command === 'unban') {
                const subCommand = args[0];

                if (subCommand === 'all') {
                    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
                        return message.reply('❌ You do not have permission to use this command.');
                    }

                    const excludedIds = message.mentions.users.map(u => u.id);

                    try {
                        const bans = await message.guild.bans.fetch();
                        if (bans.size === 0) return message.reply('There are no banned users.');

                        await message.reply(`🔨 Found ${bans.size} bans. Starting bulk unban${excludedIds.length > 0 ? ` (excluding ${excludedIds.length} users)` : ''}...`);

                        // Fetch an invite link
                        let inviteLink = 'No invite link available';
                        try {
                            const invites = await message.guild.invites.fetch();
                            const invite = invites.first();
                            if (invite) {
                                inviteLink = `https://discord.gg/${invite.code}`;
                            } else {
                                const inviteChannel = message.guild.channels.cache.find(c => c.isTextBased());
                                if (inviteChannel) {
                                    const newInvite = await inviteChannel.createInvite({ maxAge: 0, maxUses: 0 });
                                    inviteLink = `https://discord.gg/${newInvite.code}`;
                                }
                            }
                        } catch (inviteError) {
                            console.log('Error fetching invite:', inviteError);
                        }

                        let unbannedCount = 0;
                        let skippedCount = 0;

                        for (const ban of bans.values()) {
                            if (excludedIds.includes(ban.user.id)) {
                                skippedCount++;
                                continue;
                            }

                            try {
                                // Attempt to DM
                                try {
                                    const dmEmbed = new EmbedBuilder()
                                        .setColor(0x57F287)
                                        .setTitle('🔓 Important Update from ' + message.guild.name)
                                        .setDescription(`This channel got nuked now it fixed join\n\n**Join here:** ${inviteLink}`)
                                        .setTimestamp();
                                    await ban.user.send({ embeds: [dmEmbed] });
                                } catch (e) { }

                                await message.guild.members.unban(ban.user, `Bulk unban requested by ${message.author.tag}`);
                                unbannedCount++;
                            } catch (error) {
                                console.error(`Failed to unban ${ban.user.tag}:`, error);
                            }
                        }

                        const embed = new EmbedBuilder()
                            .setColor(0x57F287)
                            .setTitle('🔨 Bulk Unban Complete')
                            .addFields(
                                { name: 'Unbanned', value: `${unbannedCount}`, inline: true },
                                { name: 'Skipped', value: `${skippedCount}`, inline: true }
                            )
                            .setTimestamp();

                        return await message.channel.send({ embeds: [embed] });
                    } catch (error) {
                        console.error(error);
                        return message.reply('Failed to fetch bans.');
                    }
                } else {
                    // Single unban
                    const targetId = args[0];
                    if (!targetId) return message.reply('Usage: `!unban <id>` or `!unban all [exclusions]`');

                    try {
                        await message.guild.members.unban(targetId, `Requested by ${message.author.tag}`);
                        return message.reply(`✅ Successfully unbanned user ID: \`${targetId}\``);
                    } catch (error) {
                        console.error(error);
                        return message.reply('Failed to unban user. Make sure the ID is correct.');
                    }
                }
            }

            // Command: !recovery / !recovery dm / !recovery dmall
            if (command === 'recoverydm' || command === 'dmrecovery' || (command === 'recovery' && (args[0] === 'dmall' || args[0] === 'dm'))) {
                if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                    return message.reply('❌ You do not have permission to use this command.');
                }

                const statusMsg = await message.reply('🔍 Scanning audit logs for recent unbans...');

                try {
                    const { AuditLogEvent } = require('discord.js');
                    const uniqueUsersMap = new Map();
                    let lastId = null;

                    // Fetch up to 500 entries (5 pages of 100)
                    for (let i = 0; i < 5; i++) {
                        const options = {
                            type: AuditLogEvent.MemberBanRemove,
                            limit: 100
                        };
                        if (lastId) options.before = lastId;

                        console.log(`[PREFIX RECOVERY] Fetching page ${i + 1}...`);
                        const auditLogs = await message.guild.fetchAuditLogs(options);
                        if (!auditLogs.entries || auditLogs.entries.size === 0) {
                            console.log(`[PREFIX RECOVERY] No more entries found on page ${i + 1}`);
                            break;
                        }

                        console.log(`[PREFIX RECOVERY] Found ${auditLogs.entries.size} entries on page ${i + 1}`);

                        auditLogs.entries.forEach(entry => {
                            if (entry.target && !uniqueUsersMap.has(entry.target.id)) {
                                uniqueUsersMap.set(entry.target.id, entry.target);
                            }
                        });

                        lastId = auditLogs.entries.last().id;
                        if (auditLogs.entries.size < 100) break;
                    }

                    const uniqueUsers = Array.from(uniqueUsersMap.values());
                    console.log(`[PREFIX RECOVERY] Total unique users found: ${uniqueUsers.length}`);

                    if (uniqueUsers.length === 0) {
                        return statusMsg.edit('No recent unbans found.');
                    }

                    // Fetch or create invite
                    let inviteLink = 'No invite link available';
                    try {
                        const invites = await message.guild.invites.fetch();
                        const invite = invites.first();
                        if (invite) {
                            inviteLink = `https://discord.gg/${invite.code}`;
                        } else {
                            const inviteChannel = message.guild.channels.cache.find(c => c.isTextBased());
                            if (inviteChannel) {
                                const newInvite = await inviteChannel.createInvite({ maxAge: 0, maxUses: 0 });
                                inviteLink = `https://discord.gg/${newInvite.code}`;
                            }
                        }
                    } catch (e) { }

                    await statusMsg.edit(`🚀 Sending DMs to ${uniqueUsers.length} users with invite link...`);

                    let successCount = 0;
                    let failCount = 0;

                    for (let i = 0; i < uniqueUsers.length; i++) {
                        const user = uniqueUsers[i];
                        try {
                            const dmEmbed = new EmbedBuilder()
                                .setColor(0x57F287)
                                .setTitle('🔓 Important Update from ' + message.guild.name)
                                .setDescription(`This channel got nuked now it fixed join\n\n**Join here:** ${inviteLink}`)
                                .setTimestamp();

                            await user.send({ embeds: [dmEmbed] });
                            successCount++;
                        } catch (dmError) {
                            console.log(`[DM FAIL] User: ${user.tag} | Error: ${dmError.message}`);
                            failCount++;
                        }

                        // Update progress every 5 users or if it's the last one
                        if ((i + 1) % 5 === 0 || i === uniqueUsers.length - 1) {
                            try {
                                await statusMsg.edit(`🚀 Sending DMs: **${i + 1}/${uniqueUsers.length}**\n👤 Last processed: **${user.tag}**\n✅ Success: ${successCount} | ❌ Failed: ${failCount}`);
                            } catch (e) { }
                        }
                    }

                    const finalEmbed = new EmbedBuilder()
                        .setColor(0x57F287)
                        .setTitle('🏁 Recovery Broadcast Complete')
                        .addFields(
                            { name: 'Successful DMs', value: `${successCount}`, inline: true },
                            { name: 'Failed', value: `${failCount}`, inline: true }
                        )
                        .setTimestamp();

                    return await message.channel.send({ embeds: [finalEmbed] });

                } catch (error) {
                    console.error(error);
                    return message.reply('Failed to process recovery DMs.');
                }
            }

            // Command: !role
            if (command === 'role') {
                const subCommand = args[0];
                const action = args[1]; // all
                const separator = args[2]; // exect or except

                if (subCommand === 'removes' && action === 'all') {
                    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                        return message.reply('❌ You do not have permission to use this command.');
                    }

                    const exceptionIds = [];
                    // Check logic for 'exect'
                    if (separator && (separator.toLowerCase() === 'exect' || separator.toLowerCase() === 'except')) {
                        const potentialIds = args.slice(3);
                        potentialIds.forEach(id => {
                            const cleanId = id.replace(/[<@&>]/g, ''); // Remove <@&...> format
                            if (cleanId) exceptionIds.push(cleanId);
                        });
                    }

                    const statusMsg = await message.reply('⚠️ Processing role deletion...');

                    try {
                        const roles = await message.guild.roles.fetch();
                        const botHighestRole = message.guild.members.me.roles.highest;
                        let deletedCount = 0;
                        let failedCount = 0;

                        for (const [id, role] of roles) {
                            // Conditions to skip
                            if (id === message.guild.id) continue; // @everyone
                            if (role.managed) continue; // Bot managed roles
                            if (exceptionIds.includes(id)) continue; // User exceptions
                            if (role.position >= botHighestRole.position) continue; // Hierarchy check

                            try {
                                await role.delete('Mass role removal command');
                                deletedCount++;
                            } catch (error) {
                                failedCount++;
                            }
                        }

                        const embed = new EmbedBuilder()
                            .setColor(0xFF0000)
                            .setTitle('🗑️ All Roles Removed')
                            .setDescription(`Successfully deleted **${deletedCount}** roles.\nFailed to delete **${failedCount}** roles.`)
                            .setTimestamp();

                        await statusMsg.edit({ content: '', embeds: [embed] });

                    } catch (error) {
                        console.error('Role Nuke Error:', error);
                        message.reply('Failed to execute role removal.');
                    }
                }
                return;
            }

            // Command: !transcript
            if (command === 'transcript') {
                const subCommand = args[0];
                if (subCommand === 'channel') {
                    const subSubCommand = args[1];
                    if (subSubCommand === 'set') {
                        const channel = message.mentions.channels.first() || message.guild.channels.cache.get(args[2]);
                        if (!channel || !channel.isTextBased()) {
                            return message.reply('Please mention a valid text channel.');
                        }

                        try {
                            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                            config.transcriptChannelId = channel.id;
                            fs.writeFileSync(configPath, JSON.stringify(config, null, 4));
                            await message.reply(`✅ Transcript channel has been set to ${channel}.`);
                        } catch (error) {
                            console.error(error);
                            message.reply('Failed to update transcript channel configuration.');
                        }
                    } else {
                        message.reply('Usage: `!transcript channel set #channel`');
                    }
                } else {
                    message.reply('Usage: `!transcript channel set #channel`');
                }
                return;
            }
        }

        // 2. IP Auto-Reply (Check BEFORE moderation to prevent deletion)
        const content = message.content.toLowerCase();
        if (content.includes('ip') || content.includes('server ip') || content.includes('domain')) {
            console.log(`[IP REPLY] Sending IP embed to ${message.author.tag}`);
            const ipEmbed = new EmbedBuilder()
                .setColor(0xED4245)
                .setTitle('<a:1326911705816629320:1444710322429755503> RearMC Ip Address')
                .addFields(
                    { name: 'Server IP:', value: 'play.rearmc.fun', inline: false },
                    { name: 'Server Port:', value: '25565 (Java)', inline: false }
                )
                .setFooter({ text: `Requested by ${message.author.username}`, iconURL: message.author.displayAvatarURL() });

            await message.reply({ embeds: [ipEmbed] });

            console.log(`[IP REPLY] Returning early to skip moderation checks`);
            // Skip all moderation checks for IP requests
            return;
        }

        console.log(`[DEBUG] Message did not contain IP keyword, continuing to moderation checks`);

        // 3. Exempted User Check (Owner/Manager) - Skip normal moderation for other messages
        if (isExemptedUser(message.author.id) || message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return;
        }

        // 3. Link Protection
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        if (urlRegex.test(message.content)) {
            try {
                await message.delete();
                const linkEmbed = new EmbedBuilder()
                    .setColor(0xED4245)
                    .setTitle('⚠️ Link Detected')
                    .setDescription(`${message.author}, only Administrators are allowed to post links!`)
                    .setTimestamp();

                return await message.channel.send({ embeds: [linkEmbed] }).then(msg => {
                    setTimeout(() => msg.delete(), 5000);
                });
            } catch (error) {
                console.error('Link Protection Error:', error);
            }
        }

        // 4. Spam Protection
        if (isSpamming(message.author.id)) {
            console.log(`[SPAM] Detected spam from ${message.author.tag}, deleting message: "${message.content}"`);
            try {
                await message.delete();
                const mutedRole = await getMutedRole(message.guild);
                const member = message.guild.members.cache.get(message.author.id);

                if (member && !member.roles.cache.has(mutedRole.id)) {
                    await member.roles.add(mutedRole);
                    const configData = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                    const spamEmbed = new EmbedBuilder()
                        .setColor(0xFF0000)
                        .setTitle('🚫 Auto-Mute: Spam Detected')
                        .setDescription(`${message.author} has been muted for 5 minutes for spamming.`);

                    await message.channel.send({ embeds: [spamEmbed] }).then(msg => {
                        setTimeout(() => msg.delete(), 10000);
                    });

                    setTimeout(async () => {
                        try {
                            await member.roles.remove(mutedRole);
                            await message.channel.send(`🔓 ${message.author.tag} has been automatically unmuted.`);
                        } catch (error) {
                            console.error('Error auto-unmuting:', error);
                        }
                    }, configData.spamProtection.muteDuration);
                }
            } catch (error) {
                console.error('Error handling spam:', error);
            }
            return;
        }

        // 4. Auto Moderation - Prohibited Words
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

                const configData = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                if (configData.logChannelId && configData.logChannelId !== "YOUR_LOG_CHANNEL_ID") {
                    const logChannel = message.guild.channels.cache.get(configData.logChannelId);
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
    },
};
