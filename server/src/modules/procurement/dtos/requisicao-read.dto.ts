import { AcaoDisponivel } from '../domain/maquina-estados/maquina-estados';

/*
 * MODELOS DE LEITURA (Read Models / projecoes).
 *
 * Cada tipo aqui e moldado para UMA tela do Next.js:
 *  - campos ja achatados (ex.: "solicitante" e o nome, nao um objeto Usuario)
 *  - joins ja resolvidos (ex.: fornecedor da ordem de compra)
 *  - contadores prontos (totalCotacoes, totalAprovacoes)
 *  - codigo de exibicao pronto (REQ-0001)
 *
 * Eles NAO sao a entidade Requisicao do dominio e nunca sao usados para gravar.
 */

/** Tela: lista de requisicoes (pagina inicial). */
export type RequisicaoResumoDto = {
  id: number;
  codigo: string; // REQ-0001
  titulo: string;
  item: string;
  quantidade: number;
  prioridade: string;
  status: string;
  solicitante: string; // nome
  totalCotacoes: number;
  cotacoesExigidas: number;
  valorEstimado: number | null; // melhor cotacao x quantidade (null sem cotacao)
  criadaEm: string;
};

export type CotacaoDto = {
  id: number;
  fornecedor: string;
  valorUnitario: number;
  prazoDias: number;
  observacao: string | null;
  melhorOferta: boolean; // a tela destaca esta linha
};

export type AprovacaoDto = {
  id: number;
  aprovadorNome: string;
  aprovadorPapel: string;
  justificativa: string | null;
  aprovadaEm: string;
};

export type AlcadaAplicadaDto = {
  valorMinimo: number;
  aprovacoesNecessarias: number;
  solicitantePodeAprovar: boolean;
};

export type OrdemCompraDto = {
  numero: string;
  fornecedor: string; // join com a cotacao escolhida ja resolvido
  valorTotal: number;
  emitidaEm: string;
};

export type HistoricoDto = {
  id: number;
  estadoAnterior: string | null;
  novoEstado: string;
  acao: string;
  autor: string; // nome
  justificativa: string | null;
  criadoEm: string;
};

/** Tela: detalhe da requisicao (cotacoes, alcada, OC, botoes e auditoria). */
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
  solicitante: string; // nome
  criadaEm: string;
  atualizadaEm: string | null;

  cotacoes: CotacaoDto[];
  totalCotacoes: number;
  cotacoesExigidas: number;

  valorTotal: number; // melhor cotacao x quantidade
  alcada: AlcadaAplicadaDto | null;
  aprovacoes: AprovacaoDto[]; // so as da rodada atual
  totalAprovacoes: number;

  ordemCompra: OrdemCompraDto | null;

  /** Botoes que o usuario atual pode ver (so exibicao: quem valida de verdade e o command). */
  acoesDisponiveis: AcaoDisponivel[];
  historico: HistoricoDto[];
};

/** Tela: formulario de alteracao (so os campos editaveis). */
export type RequisicaoEdicaoDto = {
  id: number;
  codigo: string;
  titulo: string;
  item: string;
  quantidade: number;
  centroCusto: string;
  prioridade: string;
  justificativa: string; // '' quando vazio, pronto para o <textarea>
};
