import "dotenv-flow/config";

const DEFAULT_TIMEZONE = "Asia/Kathmandu";

// Fall back to the default (instead of failing every report query) if the
// configured value is not a valid IANA timezone name.
function resolveTimezone(value) {
    const tz = (value || DEFAULT_TIMEZONE).trim();
    try {
        new Intl.DateTimeFormat("en", { timeZone: tz });
        return tz;
    } catch {
        console.warn(`Invalid STORE_TIMEZONE "${tz}", using ${DEFAULT_TIMEZONE}`);
        return DEFAULT_TIMEZONE;
    }
}


export const config = {
    PORT: process.env.PORT || 5000,
    NODE_ENV: process.env.NODE_ENV || "development",
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRATION: process.env.JWT_EXPIRATION || "30d",
    // Client
    CLIENT_URL: process.env.CLIENT_URL || "http://localhost:3000",
    // IANA timezone that defines "today / this week / this month" in reports
    STORE_TIMEZONE: resolveTimezone(process.env.STORE_TIMEZONE),
};
