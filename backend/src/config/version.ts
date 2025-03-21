/**
 * Application version — single source of truth, read from package.json.
 * Avoids circular dependencies between index.ts and route modules.
 */
const { version } = require("../../package.json") as { version: string };

export { version };
