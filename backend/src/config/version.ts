/**
 * Application version — single source of truth, read from package.json.
 * Avoids circular dependencies between index.ts and route modules.
 *
 * Uses Bun.file() for native file reading instead of CommonJS require().
 */
const pkg = await Bun.file(new URL("../../package.json", import.meta.url)).json();

export const version: string = pkg.version;
