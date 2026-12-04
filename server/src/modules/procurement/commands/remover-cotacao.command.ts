import { Command } from '@nestjs/cqrs';

/**
 * Intencao: o comprador DESCARTA uma cotacao registrada.
 * Retorno: void.
 */
export class RemoverCotacaoCommand extends Command<void> {
  constructor(
    readonly requisicaoId: number,
    readonly cotacaoId: number,
    readonly compradorId: number,
  ) {
    super();
  }
}
