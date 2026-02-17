const {
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder,
    ChannelType,
    PermissionsBitField,
    EmbedBuilder,
    ButtonBuilder,
    ButtonStyle
} = require('discord.js');

async function showTicketModal(interaction) {
    // Map button custom IDs to category values
    let category;
    let modalTitle;

    if (interaction.isButton()) {
        // Handle button interactions
        if (interaction.customId === 'ticket_player_report') {
            category = 'player_report';
            modalTitle = 'Create Player Report Ticket';
        } else if (interaction.customId === 'ticket_general_support') {
            category = 'general_support';
            modalTitle = 'Create General Support Ticket';
        } else if (interaction.customId === 'ticket_bug_support') {
            category = 'bug_support';
            modalTitle = 'Create Bug Support Ticket';
        }
    } else {
        // Handle select menu interactions (legacy support)
        category = interaction.values[0];
        modalTitle = 'Create Support Ticket';
    }

    const modal = new ModalBuilder()
        .setCustomId(`ticket_modal_${category}`)
        .setTitle(modalTitle);

    const ignInput = new TextInputBuilder()
        .setCustomId('ign')
        .setLabel("What's your Minecraft IGN?")
        .setPlaceholder('Use . before if you are bedrock/pe player')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    const helpInput = new TextInputBuilder()
        .setCustomId('issue')
        .setLabel("What do you need help with?")
        .setPlaceholder('Describe your issue in detail...')
        .setStyle(TextInputStyle.Paragraph)
        .setMaxLength(1000)
        .setRequired(true);

    const timeInput = new TextInputBuilder()
        .setCustomId('time')
        .setLabel("When did this issue start?")
        .setPlaceholder('e.g., Today, Yesterday, Last week...')
        .setStyle(TextInputStyle.Short)
        .setMaxLength(1000)
        .setRequired(true);

    const triedInput = new TextInputBuilder()
        .setCustomId('tried')
        .setLabel("Have you tried any solutions?")
        .setPlaceholder('What have you already tried?')
        .setStyle(TextInputStyle.Paragraph)
        .setMaxLength(1000)
        .setRequired(true);

    const firstActionRow = new ActionRowBuilder().addComponents(ignInput);
    const secondActionRow = new ActionRowBuilder().addComponents(helpInput);
    const thirdActionRow = new ActionRowBuilder().addComponents(timeInput);
    const fourthActionRow = new ActionRowBuilder().addComponents(triedInput);

    modal.addComponents(firstActionRow, secondActionRow, thirdActionRow, fourthActionRow);

    await interaction.showModal(modal);
}

async function handleTicketSubmit(interaction) {
    try {
        const category = interaction.customId.replace('ticket_modal_', '');
        const ign = interaction.fields.getTextInputValue('ign');
        const issue = interaction.fields.getTextInputValue('issue');
        const time = interaction.fields.getTextInputValue('time');
        const tried = interaction.fields.getTextInputValue('tried');

        // Create Channel
        // We need a category ID for tickets, or just create in root.
        // For now, creating in root or under a specific category if we knew it.
        // We'll just create it in the guild.

        const channelName = `ticket-${Math.floor(1000 + Math.random() * 9000)}`;

        console.log(`Creating ticket channel: ${channelName}`);

        const ticketChannel = await interaction.guild.channels.create({
            name: channelName,
            type: ChannelType.GuildText,
            permissionOverwrites: [
                {
                    id: interaction.guild.id,
                    deny: [PermissionsBitField.Flags.ViewChannel],
                },
                {
                    id: interaction.user.id,
                    allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory],
                },
                {
                    id: interaction.client.user.id,
                    allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory],
                },
                // Add support role permissions here if we knew the ID.
                // For now, we'll assume the bot has admin perms to see it.
            ],
        });

        console.log(`Ticket channel created: ${ticketChannel.id}`);

        const embed = new EmbedBuilder()
            .setTitle('Support Ticket')
            .setDescription(`Welcome to your support ticket, ${interaction.user}!\n\nOur support team has been notified and will assist you shortly.\nPlease provide any additional details about your issue below.`)
            .setColor(0x2B2D31)
            .addFields(
                { name: 'Ticket Information', value: `• Category: ${category.replace('_', ' ').toUpperCase()}\n• Subject: ${category.replace('_', ' ').toUpperCase()} Request\n• Created: <t:${Math.floor(Date.now() / 1000)}:R>` },
                { name: 'Issue Description', value: `**What's your Minecraft IGN?:**\n${ign}\n**What do you need help with?:**\n${issue}\n**When did this issue start?:**\n${time}\n**Have you tried any solutions?:**\n${tried}` }
            )
            .setImage('https://media.discordapp.net/attachments/1111111111111111111/1111111111111111111/TICKETS.png') // Placeholder or use the one from image if I could extract it. I'll use a generic placeholder or leave it blank if I can't find a good one. The user provided images, I can't easily get the URL from the uploaded image unless I host it. I will omit the image for now or use a placeholder.
            .setFooter({ text: 'PortalMC Support System • Ticket Management', iconURL: interaction.guild.iconURL() })
            .setTimestamp();

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('close_ticket')
                    .setLabel('Close Ticket')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('🚪'), // Using a door or similar
                new ButtonBuilder()
                    .setCustomId('claim_ticket')
                    .setLabel('Claim Ticket')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('✋')
            );

        console.log(`Sending message to ticket channel: ${ticketChannel.id}`);
        await ticketChannel.send({ content: `${interaction.user}`, embeds: [embed], components: [row] });

        await interaction.reply({ content: `Ticket created: ${ticketChannel}`, ephemeral: true });
    } catch (error) {
        console.error('Error creating ticket:', error);
        await interaction.reply({ content: '❌ There was an error creating your ticket. Please contact an administrator.', ephemeral: true }).catch(console.error);
    }
}

async function handleTicketCloseModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('ticket_close_modal')
        .setTitle('Close Ticket');

    const reasonInput = new TextInputBuilder()
        .setCustomId('close_reason')
        .setLabel('Reason for closing')
        .setPlaceholder('Provide a reason for closing this ticket...')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setMaxLength(1000);

    const row = new ActionRowBuilder().addComponents(reasonInput);
    modal.addComponents(row);

    await interaction.showModal(modal);
}

async function handleTicketCloseSubmit(interaction) {
    const reason = interaction.fields.getTextInputValue('close_reason');
    await interaction.reply({ content: 'Generating transcript and closing ticket...', ephemeral: true });

    try {
        await generateTranscript(interaction, reason);
    } catch (error) {
        console.error('Transcript Error:', error);
        await interaction.followUp({ content: 'Failed to generate transcript, but closing ticket anyway.', ephemeral: true });
    }

    setTimeout(() => interaction.channel.delete(), 5000);
}

async function handleTicketButtons(interaction) {
    if (interaction.customId === 'close_ticket') {
        await handleTicketCloseModal(interaction);
    } else if (interaction.customId === 'claim_ticket') {
        const claimEmbed = new EmbedBuilder()
            .setColor(0x57F287)
            .setDescription(`✋ This ticket has been claimed by ${interaction.user}`);

        await interaction.reply({ embeds: [claimEmbed] });

        // Disable claim button
        const row = ActionRowBuilder.from(interaction.message.components[0]);
        row.components[1].setDisabled(true).setLabel(`Claimed by ${interaction.user.username}`);
        await interaction.message.edit({ components: [row] });
    }
}

async function generateTranscript(interaction, reason = 'No reason specified') {
    const fs = require('fs');
    const path = require('path');
    const { AttachmentBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

    const configPath = path.join(__dirname, '../../config.json');
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

    if (!config.transcriptChannelId || config.transcriptChannelId === "YOUR_TRANSCRIPT_CHANNEL_ID") {
        console.log('No transcript channel configured.');
        return;
    }

    const transcriptChannel = interaction.guild.channels.cache.get(config.transcriptChannelId);
    if (!transcriptChannel) {
        console.log('Transcript channel not found.');
        return;
    }

    // Fetch all messages
    let allMessages = [];
    let lastId;

    while (true) {
        const options = { limit: 100 };
        if (lastId) options.before = lastId;

        const messages = await interaction.channel.messages.fetch(options);
        allMessages.push(...messages.values());
        if (messages.size < 100) break;
        lastId = messages.last().id;
    }

    allMessages.reverse();

    // Extract Info
    const ticketId = interaction.channel.name.split('-')[1] || 'Unknown';
    const openerMsg = allMessages.find(m => m.embeds.length > 0 && m.embeds[0].title === 'Support Ticket');
    const opener = openerMsg ? openerMsg.mentions.users.first() : 'Unknown';

    // Find who claimed the ticket
    const claimMsg = allMessages.find(m => m.embeds.length > 0 && m.embeds[0].description && m.embeds[0].description.includes('claimed by'));
    const claimer = claimMsg ? claimMsg.mentions.users.first() : 'Not claimed';

    const openTime = interaction.channel.createdAt;
    const closedTime = new Date();

    // Build Transcript Text File
    let transcriptText = `TICKET TRANSCRIPT - ${interaction.channel.name}\n`;
    transcriptText += `==================================================\n`;
    transcriptText += `Ticket ID: ${ticketId}\n`;
    transcriptText += `Opened By: ${opener ? opener.tag : 'Unknown'}\n`;
    transcriptText += `Closed By: ${interaction.user.tag}\n`;
    transcriptText += `Claimed By: ${claimer && claimer.tag ? claimer.tag : 'Not claimed'}\n`;
    transcriptText += `Open Time: ${openTime.toLocaleString()}\n`;
    transcriptText += `Closed At: ${closedTime.toLocaleString()}\n`;
    transcriptText += `==================================================\n\n`;

    for (const msg of allMessages) {
        if (msg.author.bot && msg.embeds.length > 0 && msg.embeds[0].title === 'Support Ticket') continue;
        const timestamp = msg.createdAt.toLocaleString();
        transcriptText += `[${timestamp}] ${msg.author.tag}: ${msg.content}\n`;
        if (msg.attachments.size > 0) {
            msg.attachments.forEach(att => transcriptText += `[ATTACHMENT] ${att.url}\n`);
        }
    }

    const buffer = Buffer.from(transcriptText, 'utf-8');
    const attachment = new AttachmentBuilder(buffer, { name: `transcript-${ticketId}.txt` });

    // Build "Ticket Closed" Embed (Matching Image)
    const closedEmbed = new EmbedBuilder()
        .setTitle('Ticket Closed')
        .setColor(0x2ECC71) // Green border like in the image
        .addFields(
            { name: '🎫 Ticket ID', value: `${ticketId}`, inline: true },
            { name: '👤 Opened By', value: opener ? `${opener}` : 'Unknown', inline: true },
            { name: '🔒 Closed By', value: `${interaction.user}`, inline: true },
            { name: '⏰ Open Time', value: `<t:${Math.floor(openTime.getTime() / 1000)}:f>`, inline: true },
            { name: '✋ Claimed By', value: claimer && claimer.id ? `${claimer}` : 'Not claimed', inline: true },
            { name: '📝 Reason', value: reason, inline: false }
        )
        .setTimestamp();

    // Add button for transcript link (placeholder as we can't get the file link before sending)
    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('view_transcript_placeholder')
                .setLabel('View Online Transcript')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📄') // Standard document emoji
        );

    const sentLog = await transcriptChannel.send({ embeds: [closedEmbed], files: [attachment], components: [row] });

    // Update button with the actual file link if desired (or just leave as is since file is attached)
    // Most professional bots actually have a web view. Since we don't, we'll just link to the message for now or omit.
    // The image shows a link icon on the button.
}

module.exports = { showTicketModal, handleTicketSubmit, handleTicketButtons, handleTicketCloseSubmit };
