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
            // Add support role permissions here if we knew the ID.
            // For now, we'll assume the bot has admin perms to see it.
        ],
    });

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

    await ticketChannel.send({ content: `${interaction.user}`, embeds: [embed], components: [row] });

    await interaction.reply({ content: `Ticket created: ${ticketChannel}`, ephemeral: true });
}

async function handleTicketButtons(interaction) {
    if (interaction.customId === 'close_ticket') {
        await interaction.reply({ content: 'Deleting ticket in 5 seconds...', ephemeral: true });
        setTimeout(() => interaction.channel.delete(), 5000);
    } else if (interaction.customId === 'claim_ticket') {
        await interaction.reply({ content: `Ticket claimed by ${interaction.user}`, ephemeral: false });
        // Logic to update permissions or embed could go here
    }
}

module.exports = { showTicketModal, handleTicketSubmit, handleTicketButtons };
