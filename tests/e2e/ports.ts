/** The preview server of the browser tests. `E2E_PORT` moves it, so two work folders can test at the same time. */
export const PREVIEW_PORT = Number(process.env.E2E_PORT ?? 4173);
/** The first port of server.ts, one per worker from here on. */
export const FIRST_PORT = PREVIEW_PORT + 1;
