"use client";

import { useState } from "react";
import { emitirOrdemCompraSimulada } from "./acoes";
import { dispararFalhaGlobal } from "../gatilho-falha-global";

export default function PainelFalhas() {
  const [falhaNoFormulario, setFalhaNoFormulario] = useState(false);

  // Erro lancado durante a renderizacao: e isso que o error boundary consegue pegar
  // (erro dentro de onClick/onSubmit nao chega no error.tsx).
  if (falhaNoFormulario) {
    throw new Error("Falha ao processar formulário no client");
  }

  return (
    <>
      <section className="card">
        <h2>1. Erro de renderização no client</h2>
        <p className="info">
          Simula o formulário de cotação quebrando ao processar os dados do fornecedor. Cai no <code>error.tsx</code>{" "}
          deste segmento e o botão de tentar novamente executa o <code>reset()</code>.
        </p>
        <form
          className="formulario"
          onSubmit={(e) => {
            e.preventDefault();
            setFalhaNoFormulario(true);
          }}
        >
          <label className="campo">
            Fornecedor
            <input name="fornecedor" defaultValue="Papelaria Central Ltda" />
          </label>
          <label className="campo">
            Valor unitário (R$)
            <input name="valor" type="number" defaultValue={189.9} step="0.01" />
          </label>
          <div className="acoes">
            <button className="botao botao-vermelho" type="submit">
              Registrar cotação (forçar erro)
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>2. Erro assíncrono em Server Component</h2>
        <p className="info">
          A página de fornecedores homologados consulta o banco no servidor e a consulta falha antes da renderização.
        </p>
        <div className="acoes">
          <a href="/diagnostico/servidor" className="botao botao-vermelho">
            Abrir fornecedores homologados
          </a>
        </div>
      </section>

      <section className="card">
        <h2>3. Erro em Server Action</h2>
        <p className="info">Emissão da Ordem de Compra com a conexão do banco recusada.</p>
        <form action={emitirOrdemCompraSimulada}>
          <input type="hidden" name="requisicao" value="REQ-0042" />
          <div className="acoes">
            <button className="botao botao-vermelho" type="submit">
              Emitir Ordem de Compra (forçar erro)
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>4. Falha crítica no layout raiz</h2>
        <p className="info">
          Quebra o cabeçalho do sistema, que fica no <code>app/layout.tsx</code>. Quem trata é o{" "}
          <code>global-error.tsx</code>. No <code>npm run dev</code> o overlay do Next aparece por cima (feche com Esc);
          para ver a tela final, teste com <code>npm run build</code> + <code>npm start</code>.
        </p>
        <div className="acoes">
          <button className="botao botao-vermelho" type="button" onClick={dispararFalhaGlobal}>
            Derrubar o layout raiz
          </button>
        </div>
      </section>
    </>
  );
}
