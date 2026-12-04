/*
 * LADO DE ESCRITA do front.
 * Uma funcao por intencao de negocio (espelho de server/src/modules/procurement/commands).
 * Elas devolvem no maximo o id do que foi criado; para ver o resultado,
 * a tela chama de novo uma funcao de queries.ts.
 */
import { chamar } from "./api";

/** Contrato de entrada do formulario de requisicao. */
export type DadosRequisicao = {
  titulo: string;
  item: string;
  quantidade: number;
  centroCusto: string;
  prioridade: string;
  justificativa?: string;
};

export type DadosCotacao = {
  fornecedor: string;
  valorUnitario: number;
  prazoDias: number;
  observacao?: string;
};

type IdCriado = { id: number };

// ---------------- cadastro

export const abrirRequisicao = (dados: DadosRequisicao) => chamar<IdCriado>("/requisicoes", "POST", dados);

export const alterarDadosRequisicao = (id: number, dados: DadosRequisicao) =>
  chamar<void>(`/requisicoes/${id}`, "PUT", dados);

export const registrarCotacao = (id: number, dados: DadosCotacao) =>
  chamar<IdCriado>(`/requisicoes/${id}/cotacoes`, "POST", dados);

export const removerCotacao = (id: number, cotacaoId: number) =>
  chamar<void>(`/requisicoes/${id}/cotacoes/${cotacaoId}`, "DELETE");

// ---------------- fluxo (o status so muda por aqui)

export const enviarParaAprovacao = (id: number) => chamar<void>(`/requisicoes/${id}/enviar`, "POST");

export const aprovarRequisicao = (id: number, justificativa?: string) =>
  chamar<void>(`/requisicoes/${id}/aprovar`, "POST", { justificativa });

export const rejeitarRequisicao = (id: number, justificativa?: string) =>
  chamar<void>(`/requisicoes/${id}/rejeitar`, "POST", { justificativa });

export const solicitarAjuste = (id: number, justificativa?: string) =>
  chamar<void>(`/requisicoes/${id}/solicitar-ajuste`, "POST", { justificativa });

export const cancelarRequisicao = (id: number, justificativa?: string) =>
  chamar<void>(`/requisicoes/${id}/cancelar`, "POST", { justificativa });

export const emitirOrdemCompra = (id: number) => chamar<IdCriado>(`/requisicoes/${id}/ordem-compra`, "POST");
