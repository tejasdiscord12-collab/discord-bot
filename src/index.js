require('dotenv').config();
const { Client, GatewayIntentBits, Collection, REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildEmojisAndStickers,
        GatewayIntentBits.GuildModeration
    ]
});

client.commands = new Collection();

// Load Commands
const commands = [];
const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
    const commandsPath = path.join(foldersPath, folder);
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        const command = require(filePath);
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
            commands.push(command.data.toJSON());
        } else {
            console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
        }
    }
}

// Load Events
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
    } else {
        client.on(event.name, (...args) => event.execute(...args));
    }
}

// Deploy Commands
const rest = new REST().setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log(`Started refreshing ${commands.length} application (/) commands.`);

        // The put method is used to fully refresh all commands in the guild with the current set
        // For global commands, use Routes.applicationCommands(clientId)
        // But for development, guild commands are faster to update.
        // We'll need the CLIENT_ID and GUILD_ID in .env

        // For now, let's try global commands as it's easier for the user not to configure GUILD_ID if they don't want to.
        // But global commands take time to propagate. 
        // Let's stick to global for simplicity of env vars, but warn user.
        // Actually, let's just use applicationCommands (Global) and hope for the best or ask user for Guild ID if needed.
        // Wait, to use applicationCommands we need client ID.

        // Let's do this inside the ready event or a separate deploy script?
        // Standard practice is often a separate script, but putting it here for simplicity is fine for a small bot.
        // However, we need the Client ID. We can get it from the token but that's complex.
        // Let's just wait for the client to be ready to get the ID? No, REST needs it.
        // We will ask user for CLIENT_ID in .env

    } catch (error) {
        console.error(error);
    }
})();

client.login(process.env.DISCORD_TOKEN);
