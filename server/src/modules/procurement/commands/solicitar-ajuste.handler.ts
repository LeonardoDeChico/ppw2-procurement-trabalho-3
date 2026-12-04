import { Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { REQUISICAO_ESCRITA, RequisicaoEscritaRepository } from '../domain/ports/requisicao-escrita.repository';
import { ExecutorTransicao } from './executor-transicao';
import { SolicitarAjusteCommand } from './solicitar-ajuste.command';

@CommandHandler(SolicitarAjusteCommand)
export class SolicitarAjusteHandler implements ICommandHandler<SolicitarAjusteCommand> {
  constructor(
    @Inject(REQUISICAO_ESCRITA) private readonly repositorio: RequisicaoEscritaRepository,
    private readonly executor: ExecutorTransicao,
  ) {}

  async execute({ requisicaoId, aprovadorId, justificativa }: SolicitarAjusteCommand): Promise<void> {
    this.executor.executarTransicao(requisicaoId, aprovadorId, 'solicitarAjuste', justificativa, () => {
      this.repositorio.invalidarAprovacoes(requisicaoId);
    });
  }
}
