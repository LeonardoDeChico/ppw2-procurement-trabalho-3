import { Command } from '@nestjs/cqrs';

export type DadosCotacaoEntrada = {
  fornecedor: string;
  valorUnitario: number;
  prazoDias: number;
  observacao?: string | null;
};

/**
 * Intencao: o comprador REGISTRA a cotacao de um fornecedor (maximo de 3).
 * Retorno: o id da cotacao criada.
 */
export class RegistrarCotacaoCommand extends Command<number> {
  constructor(
    readonly requisicaoId: number,
    readonly compradorId: number,
    readonly dados: DadosCotacaoEntrada,
  ) {
    super();
  }
}
