import { Command } from '@nestjs/cqrs';

/**
 * Intencao: CANCELAR a requisicao no meio do fluxo (justificativa obrigatoria).
 * Aprovacoes ja dadas sao invalidadas (nada e apagado).
 * Retorno: void.
 */
export class CancelarRequisicaoCommand extends Command<void> {
  constructor(
    readonly requisicaoId: number,
    readonly usuarioId: number,
    readonly justificativa: string | null,
  ) {
    super();
  }
}
