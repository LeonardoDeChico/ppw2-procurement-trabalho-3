import { Command } from '@nestjs/cqrs';

/**
 * Intencao: um gestor/diretor REJEITA a compra (justificativa obrigatoria).
 * Status: AGUARDANDO_APROVACAO -> REJEITADA.
 * Retorno: void.
 */
export class RejeitarRequisicaoCommand extends Command<void> {
  constructor(
    readonly requisicaoId: number,
    readonly aprovadorId: number,
    readonly justificativa: string | null,
  ) {
    super();
  }
}
