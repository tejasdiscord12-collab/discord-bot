const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('abuse')
        .setDescription('Manage prohibited words')
        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setDescription('Add a word to the prohibited list')
                .addStringOption(option =>
                    option.setName('word')
                        .setDescription('The word to prohibit')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Remove a word from the prohibited list')
                .addStringOption(option =>
                    option.setName('word')
                        .setDescription('The word to remove')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('List all prohibited words')
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const configPath = path.join(__dirname, '../../../config.json');

        try {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

            if (subcommand === 'add') {
                const word = interaction.options.getString('word').toLowerCase();
                if (config.prohibitedWords.includes(word)) {
                    return interaction.reply({ content: `"${word}" is already in the list.`, ephemeral: true });
                }

                config.prohibitedWords.push(word);
                fs.writeFileSync(configPath, JSON.stringify(config, null, 4));

                await interaction.reply({ content: `Added "${word}" to prohibited words.`, ephemeral: true });
            } else if (subcommand === 'remove') {
                const word = interaction.options.getString('word').toLowerCase();
                if (!config.prohibitedWords.includes(word)) {
                    return interaction.reply({ content: `"${word}" is not in the list.`, ephemeral: true });
                }

                config.prohibitedWords = config.prohibitedWords.filter(w => w !== word);
                fs.writeFileSync(configPath, JSON.stringify(config, null, 4));

                await interaction.reply({ content: `Removed "${word}" from prohibited words.`, ephemeral: true });
            } else if (subcommand === 'list') {
                const embed = new EmbedBuilder()
                    .setTitle('Prohibited Words')
                    .setColor(0xED4245)
                    .setDescription(config.prohibitedWords.length > 0 ? config.prohibitedWords.join(', ') : 'No words prohibited.')
                    .setTimestamp();

                await interaction.reply({ embeds: [embed], ephemeral: true });
            }
        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to manage prohibited words.', ephemeral: true });
        }
    },
};
