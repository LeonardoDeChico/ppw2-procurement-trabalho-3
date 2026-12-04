import { Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { REQUISICAO_ESCRITA, RequisicaoEscritaRepository } from '../domain/ports/requisicao-escrita.repository';
import { AprovarRequisicaoCommand } from './aprovar-requisicao.command';
import { ExecutorTransicao } from './executor-transicao';

@CommandHandler(AprovarRequisicaoCommand)
export class AprovarRequisicaoHandler implements ICommandHandler<AprovarRequisicaoCommand> {
  constructor(
    @Inject(REQUISICAO_ESCRITA) private readonly repositorio: RequisicaoEscritaRepository,
    private readonly executor: ExecutorTransicao,
  ) {}

  async execute({ requisicaoId, aprovadorId, justificativa }: AprovarRequisicaoCommand): Promise<void> {
    // guardas: teto do solicitante + aprovador diferente dos anteriores
    this.executor.executarTransicao(requisicaoId, aprovadorId, 'aprovar', justificativa, ({ usuario, justificativa }) => {
      this.repositorio.inserirAprovacao(requisicaoId, usuario.id, justificativa);
    });
  }
}
