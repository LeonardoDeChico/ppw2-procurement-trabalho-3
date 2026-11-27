import * as Sentry from "@sentry/nextjs";

// O Next chama register() uma vez quando o servidor sobe.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("../sentry.server.config");
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("../sentry.edge.config");
  }
}

// Erros de Server Components, Server Actions e Route Handlers que chegam ao Next.
export const onRequestError = Sentry.captureRequestError;
