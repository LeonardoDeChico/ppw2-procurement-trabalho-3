import { Command } from '@nestjs/cqrs';
import { DadosRequisicaoEntrada } from './abrir-requisicao.command';

/**
 * Intencao: o solicitante CORRIGE os dados da propria requisicao
 * (so enquanto ela esta ABERTA ou EM_AJUSTE). Nao muda o status.
 * Retorno: void.
 */
export class AlterarDadosRequisicaoCommand extends Command<void> {
  constructor(
    readonly requisicaoId: number,
    readonly usuarioId: number,
    readonly dados: DadosRequisicaoEntrada,
  ) {
    super();
  }
}
