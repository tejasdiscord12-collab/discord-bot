# Deployment Guide

This guide will help you deploy your Discord bot to a Virtual Private Server (VPS) using PM2.

## Prerequisites

- A VPS (Ubuntu/Debian recommended)
- Root access or a user with sudo privileges
- Your bot token

## Step 1: Connect to your VPS

Connect to your server using SSH:

```bash
ssh root@your_server_ip
```

## Step 2: Install Node.js

Install Node.js (version 16 or higher) and npm:

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

Verify installation:
```bash
node -v
npm -v
```

## Step 3: Set up the Bot

1. **Upload your files** to the server (you can use FileZilla or `scp`).
   *Note: Do not upload `node_modules`.*

2. **Navigate to the bot directory**:
   ```bash
   cd /path/to/your/bot
   ```

3. **Install dependencies**:
   ```bash
   npm install
   ```

4. **Create/Update .env file**:
   Ensure your `.env` file is present with your bot token and other configurations.
   ```bash
   nano .env
   ```
   (Paste your env content, save with Ctrl+O, exit with Ctrl+X)

## Step 4: Install PM2

PM2 is a process manager that keeps your bot running 24/7.

```bash
sudo npm install -g pm2
```

## Step 5: Start the Bot

Start the bot using the ecosystem file:

```bash
pm2 start ecosystem.config.js
```

## Step 6: Manage the Bot

- **View logs**: `pm2 logs`
- **Stop bot**: `pm2 stop discord-bot`
- **Restart bot**: `pm2 restart discord-bot`
- **List processes**: `pm2 list`

## Step 7: Setup Startup Hook

Ensure the bot starts automatically if the server reboots:

```bash
pm2 startup
```
(Run the command displayed by the output)

```bash
pm2 save
```

Your bot is now deployed and running! 🚀
