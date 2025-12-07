module.exports = {
    apps: [{
        name: "discord-bot",
        script: "src/index.js",
        watch: true,
        ignore_watch: ["node_modules", "data"],
        env: {
            NODE_ENV: "development",
        },
        env_production: {
            NODE_ENV: "production",
        }
    }]
}
