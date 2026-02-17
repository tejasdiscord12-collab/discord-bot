# VPS Deployment Checklist

## Before You Start
- [ ] VPS IP address: ________________
- [ ] VPS root password or SSH key
- [ ] Bot is working locally
- [ ] `.env` file has correct token

## Step-by-Step Deployment

### 1. Upload Bot to VPS

**Option A: Using SCP (Simple)**
```bash
# From your Mac terminal (not VPS)
cd /Users/tejas/Documents
scp -r bot root@YOUR_VPS_IP:/root/discord-bot
```

**Option B: Using Git (Recommended)**
```bash
# First, push to GitHub from your Mac
cd /Users/tejas/Documents/bot
git add .
git commit -m "Deploy to VPS"
git push

# Then on VPS, clone it
ssh root@YOUR_VPS_IP
git clone YOUR_GITHUB_REPO_URL discord-bot
cd discord-bot
```

### 2. Connect to VPS and Setup

```bash
# Connect to your VPS
ssh root@YOUR_VPS_IP

# Navigate to bot directory
cd discord-bot  # or wherever you uploaded it

# Make setup script executable
chmod +x vps-setup.sh

# Run the setup script
./vps-setup.sh
```

### 3. Configure Environment

```bash
# Edit .env file on VPS
nano .env

# Make sure it has:
# DISCORD_TOKEN=your_bot_token_here
# CLIENT_ID=your_client_id_here

# Save: Ctrl+O, then Enter
# Exit: Ctrl+X
```

### 4. Verify Bot is Running

```bash
# Check PM2 status
pm2 list

# View logs
pm2 logs

# If you see "Ready! Logged in as..." - SUCCESS! ✅
```

## Useful Commands

### Managing the Bot
```bash
pm2 restart discord-bot    # Restart bot
pm2 stop discord-bot       # Stop bot
pm2 logs discord-bot       # View logs
pm2 list                   # List all processes
```

### Updating the Bot
```bash
# If using Git
cd discord-bot
git pull
npm install
pm2 restart discord-bot

# If using SCP, just upload files again and restart
pm2 restart discord-bot
```

### Troubleshooting
```bash
# View detailed logs
pm2 logs discord-bot --lines 100

# Check if Node.js is installed
node -v

# Check if bot files are present
ls -la

# Manually test the bot
node src/index.js
# (Press Ctrl+C to stop, then use PM2 to run it properly)
```

## Security Tips
- [ ] Change default SSH port (optional but recommended)
- [ ] Set up a firewall
- [ ] Don't share your `.env` file
- [ ] Use SSH keys instead of passwords

## Done! 🎉
Your bot should now be running 24/7 on your VPS!
