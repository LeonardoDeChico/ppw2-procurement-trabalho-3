/*
 * LADO DE LEITURA do front.
 * So GET. Cada funcao devolve o DTO de leitura moldado no backend para uma tela
 * (espelho de server/src/modules/procurement/dtos). Nada aqui altera dados.
 */
import { chamar } from "./api";

export type Acao =
  | "editar"
  | "registrarCotacao"
  | "removerCotacao"
  | "enviarParaAprovacao"
  | "aprovar"
  | "rejeitar"
  | "solicitarAjuste"
  | "emitirOrdemCompra"
  | "cancelar";

export type UsuarioOpcaoDto = { id: number; nome: string; papel: string; rotulo: string };

export type AlcadaDto = {
  id: number;
  valorMinimo: number;
  aprovacoesNecessarias: number;
  solicitantePodeAprovar: boolean;
};

export type RequisicaoResumoDto = {
  id: number;
  codigo: string;
  titulo: string;
  item: string;
  quantidade: number;
  prioridade: string;
  status: string;
  solicitante: string;
  totalCotacoes: number;
  cotacoesExigidas: number;
  valorEstimado: number | null;
  criadaEm: string;
};

export type RequisicaoDetalheDto = {
  id: number;
  codigo: string;
  titulo: string;
  item: string;
  quantidade: number;
  centroCusto: string;
  prioridade: string;
  justificativa: string | null;
  status: string;
  solicitante: string;
  criadaEm: string;
  atualizadaEm: string | null;
  cotacoes: {
    id: number;
    fornecedor: string;
    valorUnitario: number;
    prazoDias: number;
    observacao: string | null;
    melhorOferta: boolean;
  }[];
  totalCotacoes: number;
  cotacoesExigidas: number;
  valorTotal: number;
  alcada: { valorMinimo: number; aprovacoesNecessarias: number; solicitantePodeAprovar: boolean } | null;
  aprovacoes: {
    id: number;
    aprovadorNome: string;
    aprovadorPapel: string;
    justificativa: string | null;
    aprovadaEm: string;
  }[];
  totalAprovacoes: number;
  ordemCompra: { numero: string; fornecedor: string; valorTotal: number; emitidaEm: string } | null;
  acoesDisponiveis: { acao: Acao; exigeJustificativa: boolean }[];
  historico: {
    id: number;
    estadoAnterior: string | null;
    novoEstado: string;
    acao: string;
    autor: string;
    justificativa: string | null;
    criadoEm: string;
  }[];
};

export type RequisicaoEdicaoDto = {
  id: number;
  codigo: string;
  titulo: string;
  item: string;
  quantidade: number;
  centroCusto: string;
  prioridade: string;
  justificativa: string;
};

export const listarUsuarios = () => chamar<UsuarioOpcaoDto[]>("/usuarios");
export const listarAlcadas = () => chamar<AlcadaDto[]>("/alcadas");
export const listarRequisicoesResumo = () => chamar<RequisicaoResumoDto[]>("/requisicoes");
export const buscarRequisicaoPorId = (id: number) => chamar<RequisicaoDetalheDto>(`/requisicoes/${id}`);
export const buscarRequisicaoParaEdicao = (id: number) =>
  chamar<RequisicaoEdicaoDto>(`/requisicoes/${id}/formulario`);
