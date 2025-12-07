const { REST, Routes } = require('discord.js');

module.exports = {
    name: 'ready',
    once: true,
    async execute(client) {
        console.log(`Ready! Logged in as ${client.user.tag}`);

        const commands = [];
        client.commands.forEach(command => {
            commands.push(command.data.toJSON());
        });

        const rest = new REST().setToken(process.env.DISCORD_TOKEN);

        try {
            console.log(`Started refreshing ${commands.length} application (/) commands.`);

            // Register commands to guilds the bot is in
            const guildIds = [process.env.GUILD_ID_1, process.env.GUILD_ID_2].filter(Boolean);

            for (const guildId of guildIds) {
                // Check if bot is in this guild
                const guild = client.guilds.cache.get(guildId);
                if (!guild) {
                    console.log(`Skipping guild ${guildId} - bot is not a member`);
                    continue;
                }

                try {
                    await rest.put(
                        Routes.applicationGuildCommands(client.user.id, guildId),
                        { body: commands },
                    );
                    console.log(`✅ Successfully registered ${commands.length} commands to ${guild.name}`);
                } catch (error) {
                    console.error(`Failed to register commands to guild ${guildId}:`, error.message);
                }
            }

            console.log(`Command registration complete!`);
        } catch (error) {
            console.error(error);
        }
    },
};
