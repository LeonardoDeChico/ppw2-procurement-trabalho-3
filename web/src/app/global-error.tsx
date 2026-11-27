"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import "./globals.css";

/**
 * Ultima barreira: pega o que estourou no layout raiz (app/layout.tsx).
 * Como o layout inteiro cai junto, este componente precisa ter o proprio <html> e <body>.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error, {
      level: "fatal",
      tags: { boundary: "global-error", rota: "layout-raiz" },
      extra: { digest: error.digest },
    });
  }, [error]);

  return (
    <html lang="pt-BR">
      <body>
        <main className="container" style={{ paddingTop: 48 }}>
          <div className="card">
            <h1>O sistema de compras ficou indisponível</h1>
            <p>
              Ocorreu uma falha grave ao montar a estrutura do Procurement. Nenhuma requisição, cotação ou aprovação
              foi alterada: as operações só são gravadas quando a API confirma.
            </p>
            <p className="info">
              A equipe de suporte já foi avisada automaticamente.
              {error.digest && (
                <>
                  {" "}
                  Código do incidente: <code>{error.digest}</code>
                </>
              )}
            </p>
            <div className="acoes">
              <button className="botao" onClick={() => reset()}>
                Tentar novamente
              </button>
              <a href="/" className="botao botao-cinza">
                Voltar para as requisições
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
