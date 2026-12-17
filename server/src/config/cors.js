export const isProduction =
  process.env.NODE_ENV === "production" || process.env.MODE === "production";

export const clientUrls = (process.env.CLIENT_URL || "")
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

const allowedOrigins = new Set([
  ...clientUrls,
  "https://socialgram-puce.vercel.app",
]);

// localhost and LAN addresses, so the app can be tested from phones on the same network
const LOCAL_ORIGIN =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[\w-]+\.local)(:\d+)?$/;

export const corsOrigin = (origin, callback) => {
  // Requests without an Origin header (curl, server-to-server) are not subject to CORS
  const allowed =
    !origin ||
    !isProduction ||
    allowedOrigins.has(origin) ||
    LOCAL_ORIGIN.test(origin);
  callback(null, allowed);
};
