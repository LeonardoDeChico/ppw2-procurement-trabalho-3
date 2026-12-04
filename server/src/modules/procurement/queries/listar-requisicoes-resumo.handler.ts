import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Banco } from '../../../shared/infrastructure/database/banco';
import { LIMITE_COTACOES } from '../domain/entity/requisicao';
import { RequisicaoResumoDto } from '../dtos/requisicao-read.dto';
import { ListarRequisicoesResumoQuery } from './listar-requisicoes-resumo.query';

/**
 * UMA query SQL (JOIN + GROUP BY) ja devolve a linha pronta para a tela:
 * nome do solicitante, contagem de cotacoes, valor estimado e codigo. Sem N+1.
 * Somente SELECT: nao grava nada e nao passa pela maquina de estados.
 */
@QueryHandler(ListarRequisicoesResumoQuery)
export class ListarRequisicoesResumoHandler implements IQueryHandler<ListarRequisicoesResumoQuery> {
  constructor(private readonly banco: Banco) {}

  async execute(): Promise<RequisicaoResumoDto[]> {
    return this.banco.buscarTodos<RequisicaoResumoDto>(
      `SELECT r.id,
              'REQ-' || printf('%04d', r.id)        AS codigo,
              r.titulo, r.item, r.quantidade, r.prioridade, r.status,
              u.nome                                AS solicitante,
              COUNT(c.id)                           AS totalCotacoes,
              ?                                     AS cotacoesExigidas,
              MIN(c.valor_unitario) * r.quantidade  AS valorEstimado,
              r.criada_em                           AS criadaEm
         FROM requisicoes r
         JOIN usuarios u      ON u.id = r.solicitante_id
         LEFT JOIN cotacoes c ON c.requisicao_id = r.id
        GROUP BY r.id
        ORDER BY r.id DESC`,
      [LIMITE_COTACOES],
    );
  }
}
