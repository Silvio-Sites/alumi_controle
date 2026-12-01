import { createApp } from "../server/app";

// Vercel invokes this function for /api/* while the static frontend is served
// from dist/public. Express keeps the existing API paths and integrations intact.
const app = createApp();

export default app;
