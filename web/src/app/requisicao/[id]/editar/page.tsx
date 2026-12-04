"use client";

import { use, useEffect, useState } from "react";
import { alterarDadosRequisicao } from "@/lib/commands";
import { RequisicaoEdicaoDto, buscarRequisicaoParaEdicao } from "@/lib/queries";
import FormularioRequisicao from "../../../formulario-requisicao";

export default function EditarRequisicaoPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const [requisicao, setRequisicao] = useState<RequisicaoEdicaoDto | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    buscarRequisicaoParaEdicao(id).then(setRequisicao).catch((e) => setErro(e.message));
  }, [id]);

  if (erro) return <p className="erro">{erro}</p>;
  if (!requisicao) return <p className="vazio">Carregando...</p>;

  return (
    <>
      <div className="cabecalho-pagina">
        <h1>Alterar {requisicao.codigo}</h1>
        <a href={`/requisicao/${id}`} className="botao botao-cinza">
          ← Voltar
        </a>
      </div>

      <FormularioRequisicao
        inicial={requisicao}
        textoBotao="Salvar alterações"
        aoSalvar={async (dados) => {
          await alterarDadosRequisicao(id, dados);
          window.location.href = `/requisicao/${id}`;
        }}
      />
    </>
  );
}
