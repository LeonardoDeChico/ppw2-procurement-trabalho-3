import { Command } from '@nestjs/cqrs';

/**
 * Intencao: um gestor/diretor DEVOLVE a requisicao para o solicitante corrigir.
 * Status: AGUARDANDO_APROVACAO -> EM_AJUSTE. As aprovacoes da rodada deixam de valer.
 * Retorno: void.
 */
export class SolicitarAjusteCommand extends Command<void> {
  constructor(
    readonly requisicaoId: number,
    readonly aprovadorId: number,
    readonly justificativa: string | null,
  ) {
    super();
  }
}
