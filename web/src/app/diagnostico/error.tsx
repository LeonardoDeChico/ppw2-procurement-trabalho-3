"use client";

import * as Sentry from "@sentry/nextjs";
import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";

/** Error boundary do painel de diagnostico (cenarios de falha do fluxo de compras). */
export default function ErroDiagnostico({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();

  useEffect(() => {
    Sentry.captureException(error, {
      tags: { boundary: "diagnostico", modulo: "procurement" },
      extra: { digest: error.digest, url: window.location.pathname },
    });
  }, [error]);

  // Se o erro veio do servidor, so o reset() renderiza de novo o que ja estava em cache.
  // O refresh busca o Server Component outra vez antes de tentar.
  function tentarNovamente() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <div className="card">
      <h1>A operação de compra não pôde ser concluída</h1>
      <p>
        O pedido não foi processado: a requisição continua no mesmo status e nenhuma cotação ou ordem de compra foi
        gravada pela metade.
      </p>
      <p className="erro">{error.message || "Falha inesperada."}</p>
      {error.digest && <p className="info">Código do incidente (servidor): {error.digest}</p>}
      <div className="acoes">
        <button className="botao" onClick={tentarNovamente}>
          Tentar novamente
        </button>
        <a href="/diagnostico" className="botao botao-cinza">
          Voltar ao painel
        </a>
      </div>
    </div>
  );
}
