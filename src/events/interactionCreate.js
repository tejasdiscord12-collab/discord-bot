const { showTicketModal, handleTicketSubmit, handleTicketButtons } = require('../utils/ticketUtils');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction) {
        try {
            if (interaction.isChatInputCommand()) {
                const command = interaction.client.commands.get(interaction.commandName);
                if (!command) return;
                await command.execute(interaction);
            } else if (interaction.isContextMenuCommand()) {
                const command = interaction.client.commands.get(interaction.commandName);
                if (!command) return;
                await command.execute(interaction);
            } else if (interaction.isStringSelectMenu()) {
                if (interaction.customId === 'ticket_category') {
                    await showTicketModal(interaction);
                }
            } else if (interaction.isModalSubmit()) {
                if (interaction.customId.startsWith('ticket_modal_')) {
                    const { handleTicketSubmit } = require('../utils/ticketUtils');
                    await handleTicketSubmit(interaction);
                } else if (interaction.customId === 'ticket_close_modal') {
                    const { handleTicketCloseSubmit } = require('../utils/ticketUtils');
                    await handleTicketCloseSubmit(interaction);
                } else if (interaction.customId.startsWith('mute_modal_')) {
                    const muteContext = require('../commands/moderation/muteContext');
                    await muteContext.handleModal(interaction);
                }
            } else if (interaction.isButton()) {
                // Handle ticket category buttons
                if (['ticket_player_report', 'ticket_general_support', 'ticket_bug_support'].includes(interaction.customId)) {
                    await showTicketModal(interaction);
                }
                // Handle ticket management buttons
                else if (['close_ticket', 'claim_ticket'].includes(interaction.customId)) {
                    await handleTicketButtons(interaction);
                }
            }
        } catch (error) {
            console.error(error);
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({ content: 'There was an error while executing this interaction!', ephemeral: true });
            } else {
                await interaction.reply({ content: 'There was an error while executing this interaction!', ephemeral: true });
            }
        }
    },
};
