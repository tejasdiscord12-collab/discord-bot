#!/bin/bash

echo "🚀 Discord Bot VPS Setup Script"
echo "================================"

# Update system
echo "📦 Updating system packages..."
sudo apt-get update

# Install Node.js 18
echo "📦 Installing Node.js..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
echo "✅ Node.js version:"
node -v
echo "✅ NPM version:"
npm -v

# Install dependencies
echo "📦 Installing bot dependencies..."
npm install

# Install PM2 globally
echo "📦 Installing PM2..."
sudo npm install -g pm2

# Start the bot
echo "🤖 Starting Discord bot..."
pm2 start ecosystem.config.js

# Setup auto-restart on reboot
echo "⚙️ Setting up auto-restart..."
pm2 startup
pm2 save

echo ""
echo "✅ Bot deployment complete!"
echo ""
echo "Useful commands:"
echo "  pm2 logs          - View bot logs"
echo "  pm2 restart all   - Restart the bot"
echo "  pm2 stop all      - Stop the bot"
echo "  pm2 list          - List all processes"
