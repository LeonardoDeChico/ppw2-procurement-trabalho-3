import { Command } from '@nestjs/cqrs';

/** Contrato de entrada dos dados do formulario (o handler valida tudo de novo). */
export type DadosRequisicaoEntrada = {
  titulo: string;
  item: string;
  quantidade: number;
  centroCusto: string;
  prioridade: string;
  justificativa?: string | null;
};

/**
 * Intencao: o solicitante ABRE uma nova requisicao de compra.
 * Retorno: o id da requisicao criada.
 */
export class AbrirRequisicaoCommand extends Command<number> {
  constructor(
    readonly solicitanteId: number,
    readonly dados: DadosRequisicaoEntrada,
  ) {
    super();
  }
}
