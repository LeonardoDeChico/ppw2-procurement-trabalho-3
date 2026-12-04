import { Command } from '@nestjs/cqrs';

/**
 * Intencao: o comprador ENVIA a requisicao (com as 3 cotacoes) para os aprovadores.
 * Status: ABERTA | EM_AJUSTE -> AGUARDANDO_APROVACAO.
 * Retorno: void.
 */
export class EnviarParaAprovacaoCommand extends Command<void> {
  constructor(
    readonly requisicaoId: number,
    readonly compradorId: number,
  ) {
    super();
  }
}
