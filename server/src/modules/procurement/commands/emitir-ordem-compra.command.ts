import { Command } from '@nestjs/cqrs';

/**
 * Intencao: o comprador EMITE a ordem de compra com a cotacao de menor valor.
 * Status: APROVADA -> ORDENADA.
 * Retorno: o id da ordem de compra gerada.
 */
export class EmitirOrdemCompraCommand extends Command<number> {
  constructor(
    readonly requisicaoId: number,
    readonly compradorId: number,
  ) {
    super();
  }
}
