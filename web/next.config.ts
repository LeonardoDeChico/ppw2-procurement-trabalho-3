import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  /* opções padrão */
};

// O envio de source maps fica desligado: o GlitchTip local nao precisa de token
// e o stack trace em desenvolvimento ja vem com o codigo original.
export default withSentryConfig(nextConfig, {
  silent: true,
  telemetry: false,
  sourcemaps: { disable: true },
});
