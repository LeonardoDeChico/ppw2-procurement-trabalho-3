import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ExecutorTransicao } from './executor-transicao';
import { RejeitarRequisicaoCommand } from './rejeitar-requisicao.command';

@CommandHandler(RejeitarRequisicaoCommand)
export class RejeitarRequisicaoHandler implements ICommandHandler<RejeitarRequisicaoCommand> {
  constructor(private readonly executor: ExecutorTransicao) {}

  async execute({ requisicaoId, aprovadorId, justificativa }: RejeitarRequisicaoCommand): Promise<void> {
    this.executor.executarTransicao(requisicaoId, aprovadorId, 'rejeitar', justificativa);
  }
}
