// Inicializacao do SDK no runtime Node.js (Server Components, Server Actions e rotas).
// O GlitchTip aceita o mesmo protocolo do Sentry, por isso usamos o @sentry/nextjs direto.
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
  release: process.env.NEXT_PUBLIC_APP_VERSION ?? "procurement-web@0.0.1",
  tracesSampleRate: 0.1,
  initialScope: {
    tags: { aplicacao: "procurement-web", camada: "servidor" },
  },
});
