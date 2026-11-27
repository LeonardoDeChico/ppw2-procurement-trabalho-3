"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/** Falha ao montar a tela de detalhe da requisicao (dados, cotacoes, aprovacoes ou historico). */
export default function ErroRequisicao({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error, {
      tags: { boundary: "requisicao/[id]", modulo: "procurement" },
      extra: { digest: error.digest, url: window.location.pathname },
    });
  }, [error]);

  return (
    <div className="card">
      <h1>Não foi possível abrir esta requisição</h1>
      <p>
        As cotações e o histórico de aprovação desta requisição não puderam ser carregados agora. Nenhuma ação do fluxo
        (aprovação, ajuste, ordem de compra) foi executada.
      </p>
      <p className="erro">{error.message || "Erro inesperado ao carregar a requisição."}</p>
      {error.digest && <p className="info">Código do incidente: {error.digest}</p>}
      <div className="acoes">
        <button className="botao" onClick={() => reset()}>
          Tentar carregar de novo
        </button>
        <a href="/" className="botao botao-cinza">
          Voltar para a lista
        </a>
      </div>
    </div>
  );
}
