import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { ErroNaoEncontrado } from '../../../shared/domain/erros';
import { Banco } from '../../../shared/infrastructure/database/banco';
import { RequisicaoEdicaoDto } from '../dtos/requisicao-read.dto';
import { BuscarRequisicaoParaEdicaoQuery } from './buscar-requisicao-para-edicao.query';

/** Um unico SELECT, sem cotacoes, aprovacoes nem historico: o formulario nao precisa deles. */
@QueryHandler(BuscarRequisicaoParaEdicaoQuery)
export class BuscarRequisicaoParaEdicaoHandler implements IQueryHandler<BuscarRequisicaoParaEdicaoQuery> {
  constructor(private readonly banco: Banco) {}

  async execute({ requisicaoId }: BuscarRequisicaoParaEdicaoQuery): Promise<RequisicaoEdicaoDto> {
    const formulario = this.banco.buscarUm<RequisicaoEdicaoDto>(
      `SELECT id,
              'REQ-' || printf('%04d', id) AS codigo,
              titulo, item, quantidade,
              centro_custo                 AS centroCusto,
              prioridade,
              COALESCE(justificativa, '')  AS justificativa
         FROM requisicoes
        WHERE id = ?`,
      [requisicaoId],
    );

    if (!formulario) throw new ErroNaoEncontrado('Requisição não encontrada.');

    return formulario;
  }
}
