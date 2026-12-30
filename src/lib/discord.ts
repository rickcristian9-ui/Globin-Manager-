export const DISCORD_INVITE = "https://discord.gg/ADBepCvhz";
export const DISCORD_NAME = "Exército Brasileiro do Globin";
export const discordConfigured = () => !!(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET && (process.env.NEXT_PUBLIC_APP_URL || process.env.URL));
