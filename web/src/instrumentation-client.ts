// Inicializacao do SDK no navegador. Roda antes da hidratacao da pagina.
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
  release: process.env.NEXT_PUBLIC_APP_VERSION ?? "procurement-web@0.0.1",
  tracesSampleRate: 0.1,
  initialScope: {
    tags: { aplicacao: "procurement-web", camada: "navegador" },
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
