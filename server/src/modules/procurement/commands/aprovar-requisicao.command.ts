import { Command } from '@nestjs/cqrs';

/**
 * Intencao: um gestor/diretor APROVA a compra. Se a alcada exigir 2 aprovadores,
 * a requisicao continua AGUARDANDO_APROVACAO ate o segundo aprovar.
 * Retorno: void.
 */
export class AprovarRequisicaoCommand extends Command<void> {
  constructor(
    readonly requisicaoId: number,
    readonly aprovadorId: number,
    readonly justificativa: string | null,
  ) {
    super();
  }
}
