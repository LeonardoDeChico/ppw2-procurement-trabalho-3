import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { EnviarParaAprovacaoCommand } from './enviar-para-aprovacao.command';
import { ExecutorTransicao } from './executor-transicao';

@CommandHandler(EnviarParaAprovacaoCommand)
export class EnviarParaAprovacaoHandler implements ICommandHandler<EnviarParaAprovacaoCommand> {
  constructor(private readonly executor: ExecutorTransicao) {}

  async execute({ requisicaoId, compradorId }: EnviarParaAprovacaoCommand): Promise<void> {
    // guardas: 3 cotacoes completas + alcada configurada para o valor
    this.executor.executarTransicao(requisicaoId, compradorId, 'enviarParaAprovacao', null);
  }
}
