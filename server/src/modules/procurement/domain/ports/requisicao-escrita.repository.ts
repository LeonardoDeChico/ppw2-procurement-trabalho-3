import { Alcada, DadosCotacao, DadosRequisicao, Requisicao, Status, Usuario } from '../entity/requisicao';
import { Acao } from '../maquina-estados/transicoes';

export const REQUISICAO_ESCRITA = 'REQUISICAO_ESCRITA';

export type NovoHistorico = {
  requisicaoId: number;
  estadoAnterior: Status | null;
  novoEstado: Status;
  acao: Acao | 'criar';
  autorId: number;
  justificativa: string | null;
};

/**
 * Porta (interface) do LADO DE ESCRITA (Commands).
 *
 * So tem o que um command precisa:
 *  - carregar o agregado Requisicao inteiro para checar as regras (buscarPorId)
 *  - ler o usuario e a alcada que a maquina de estados usa
 *  - gravar (INSERT / UPDATE / DELETE) dentro de uma transacao
 *
 * Nao existe nenhuma listagem aqui: telas sao montadas pelas Queries,
 * que leem o banco direto com SQL proprio (ver pasta queries/).
 */
export interface RequisicaoEscritaRepository {
  transacao<T>(operacao: () => T): T;

  buscarPorId(id: number): Requisicao | null;
  buscarUsuario(id: number): Usuario | null;
  buscarAlcada(valor: number): Alcada | null;

  criar(dados: DadosRequisicao, solicitanteId: number): number;
  atualizarDados(id: number, dados: DadosRequisicao): void;
  atualizarStatus(id: number, statusAtual: Status, novoStatus: Status): void;

  inserirCotacao(requisicaoId: number, dados: DadosCotacao): number;
  removerCotacao(requisicaoId: number, cotacaoId: number): void;

  inserirAprovacao(requisicaoId: number, aprovadorId: number, justificativa: string | null): void;
  invalidarAprovacoes(requisicaoId: number): void;

  inserirOrdemCompra(requisicaoId: number, cotacaoId: number, numero: string, valorTotal: number): number;

  registrarHistorico(dados: NovoHistorico): void;
}
