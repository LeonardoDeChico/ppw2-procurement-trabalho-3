import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { ErroNaoEncontrado } from '../../../shared/domain/erros';
import { Banco } from '../../../shared/infrastructure/database/banco';
import {
  Alcada,
  LIMITE_COTACOES,
  Papel,
  Requisicao,
  Usuario,
  melhorCotacao,
  valorTotal,
} from '../domain/entity/requisicao';
import { MaquinaEstados } from '../domain/maquina-estados/maquina-estados';
import { AprovacaoDto, HistoricoDto, OrdemCompraDto, RequisicaoDetalheDto } from '../dtos/requisicao-read.dto';
import { BuscarRequisicaoPorIdQuery } from './buscar-requisicao-por-id.query';

type LinhaRequisicao = Omit<
  RequisicaoDetalheDto,
  'cotacoes' | 'totalCotacoes' | 'cotacoesExigidas' | 'valorTotal' | 'alcada' | 'aprovacoes' | 'totalAprovacoes' | 'ordemCompra' | 'acoesDisponiveis' | 'historico'
> & { solicitanteId: number; solicitantePapel: Papel };

type LinhaCotacao = {
  id: number;
  fornecedor: string;
  valorUnitario: number;
  prazoDias: number;
  observacao: string | null;
  registradaEm: string;
};

type LinhaAprovacao = AprovacaoDto & { aprovadorId: number };

/**
 * Monta a tela de detalhe so com SELECTs. Nao abre transacao, nao grava,
 * nao registra historico e nao lanca erro de regra de negocio.
 *
 * Os "botoes" (acoesDisponiveis) vem de MaquinaEstados.acoesDisponiveis():
 * uma funcao pura que so CONSULTA a matriz de transicoes (nao lanca erro,
 * nao muda nada). Quem realmente valida a acao e o command handler.
 */
@QueryHandler(BuscarRequisicaoPorIdQuery)
export class BuscarRequisicaoPorIdHandler implements IQueryHandler<BuscarRequisicaoPorIdQuery> {
  constructor(
    private readonly banco: Banco,
    private readonly maquina: MaquinaEstados,
  ) {}

  async execute({ requisicaoId, usuarioId }: BuscarRequisicaoPorIdQuery): Promise<RequisicaoDetalheDto> {
    const linha = this.banco.buscarUm<LinhaRequisicao>(
      `SELECT r.id,
              'REQ-' || printf('%04d', r.id) AS codigo,
              r.titulo, r.item, r.quantidade,
              r.centro_custo  AS centroCusto,
              r.prioridade, r.justificativa, r.status,
              u.id            AS solicitanteId,
              u.nome          AS solicitante,
              u.papel         AS solicitantePapel,
              r.criada_em     AS criadaEm,
              r.atualizada_em AS atualizadaEm
         FROM requisicoes r
         JOIN usuarios u ON u.id = r.solicitante_id
        WHERE r.id = ?`,
      [requisicaoId],
    );

    if (!linha) throw new ErroNaoEncontrado('Requisição não encontrada.');

    const cotacoes = this.banco.buscarTodos<LinhaCotacao>(
      `SELECT id, fornecedor, valor_unitario AS valorUnitario, prazo_dias AS prazoDias,
              observacao, registrada_em AS registradaEm
         FROM cotacoes
        WHERE requisicao_id = ?
        ORDER BY id`,
      [requisicaoId],
    );

    const aprovacoes = this.banco.buscarTodos<LinhaAprovacao>(
      `SELECT a.id, u.id AS aprovadorId, u.nome AS aprovadorNome, u.papel AS aprovadorPapel,
              a.justificativa, a.aprovada_em AS aprovadaEm
         FROM aprovacoes a
         JOIN usuarios u ON u.id = a.aprovador_id
        WHERE a.requisicao_id = ? AND a.ativa = 1
        ORDER BY a.id`,
      [requisicaoId],
    );

    const ordemCompra =
      this.banco.buscarUm<OrdemCompraDto>(
        `SELECT o.numero, c.fornecedor, o.valor_total AS valorTotal, o.emitida_em AS emitidaEm
           FROM ordens_compra o
           JOIN cotacoes c ON c.id = o.cotacao_id
          WHERE o.requisicao_id = ?`,
        [requisicaoId],
      ) ?? null;

    const historico = this.banco.buscarTodos<HistoricoDto>(
      `SELECT h.id, h.estado_anterior AS estadoAnterior, h.novo_estado AS novoEstado, h.acao,
              u.nome AS autor, h.justificativa, h.criado_em AS criadoEm
         FROM historico_status h
         JOIN usuarios u ON u.id = h.autor_id
        WHERE h.requisicao_id = ?
        ORDER BY h.id`,
      [requisicaoId],
    );

    // Mesmo calculo do dominio (melhor cotacao x quantidade), para a tela bater com a regra.
    const visaoDominio = this.paraDominio(linha, cotacoes, aprovacoes);
    const total = valorTotal(visaoDominio);
    const melhor = melhorCotacao(visaoDominio);
    const alcada = this.buscarAlcada(total);
    const usuario = usuarioId ? this.buscarUsuario(usuarioId) : null;

    const { solicitanteId, solicitantePapel, ...dados } = linha;

    return {
      ...dados,
      cotacoes: cotacoes.map(({ registradaEm, ...c }) => ({ ...c, melhorOferta: c.id === melhor?.id })),
      totalCotacoes: cotacoes.length,
      cotacoesExigidas: LIMITE_COTACOES,
      valorTotal: total,
      alcada: alcada && {
        valorMinimo: alcada.valorMinimo,
        aprovacoesNecessarias: alcada.aprovacoesNecessarias,
        solicitantePodeAprovar: alcada.solicitantePodeAprovar,
      },
      aprovacoes: aprovacoes.map(({ aprovadorId, ...a }) => a),
      totalAprovacoes: aprovacoes.length,
      ordemCompra,
      acoesDisponiveis: usuario
        ? this.maquina.acoesDisponiveis({ requisicao: visaoDominio, usuario, alcada, justificativa: null })
        : [],
      historico,
    };
  }

  // ------------------------------------------------------------------

  /** A maquina de estados entende a entidade do dominio; aqui so remontamos a forma dela (em memoria). */
  private paraDominio(linha: LinhaRequisicao, cotacoes: LinhaCotacao[], aprovacoes: LinhaAprovacao[]): Requisicao {
    return {
      id: linha.id,
      titulo: linha.titulo,
      item: linha.item,
      quantidade: linha.quantidade,
      centroCusto: linha.centroCusto,
      prioridade: linha.prioridade as Requisicao['prioridade'],
      justificativa: linha.justificativa,
      status: linha.status as Requisicao['status'],
      solicitante: { id: linha.solicitanteId, nome: linha.solicitante, papel: linha.solicitantePapel },
      cotacoes,
      aprovacoes: aprovacoes.map((a) => ({
        id: a.id,
        aprovador: { id: a.aprovadorId, nome: a.aprovadorNome, papel: a.aprovadorPapel as Papel },
        justificativa: a.justificativa,
        aprovadaEm: a.aprovadaEm,
      })),
      ordemCompra: null, // nenhuma regra da maquina usa a OC
      criadaEm: linha.criadaEm,
      atualizadaEm: linha.atualizadaEm,
    };
  }

  private buscarUsuario(id: number): Usuario | null {
    return this.banco.buscarUm<Usuario>(`SELECT id, nome, papel FROM usuarios WHERE id = ?`, [id]) ?? null;
  }

  private buscarAlcada(valor: number): Alcada | null {
    const linha = this.banco.buscarUm<Omit<Alcada, 'solicitantePodeAprovar'> & { solicitantePodeAprovar: number }>(
      `SELECT id, valor_minimo AS valorMinimo, aprovacoes_necessarias AS aprovacoesNecessarias,
              solicitante_pode_aprovar AS solicitantePodeAprovar
         FROM alcadas
        WHERE valor_minimo <= ?
        ORDER BY valor_minimo DESC
        LIMIT 1`,
      [valor],
    );

    return linha ? { ...linha, solicitantePodeAprovar: linha.solicitantePodeAprovar === 1 } : null;
  }
}
