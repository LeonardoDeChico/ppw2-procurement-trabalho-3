import { Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { melhorCotacao, valorTotal } from '../domain/entity/requisicao';
import { REQUISICAO_ESCRITA, RequisicaoEscritaRepository } from '../domain/ports/requisicao-escrita.repository';
import { EmitirOrdemCompraCommand } from './emitir-ordem-compra.command';
import { ExecutorTransicao } from './executor-transicao';

@CommandHandler(EmitirOrdemCompraCommand)
export class EmitirOrdemCompraHandler implements ICommandHandler<EmitirOrdemCompraCommand> {
  constructor(
    @Inject(REQUISICAO_ESCRITA) private readonly repositorio: RequisicaoEscritaRepository,
    private readonly executor: ExecutorTransicao,
  ) {}

  async execute({ requisicaoId, compradorId }: EmitirOrdemCompraCommand): Promise<number> {
    const ordemId = this.executor.executarTransicao(requisicaoId, compradorId, 'emitirOrdemCompra', null, ({ requisicao }) => {
      const cotacao = melhorCotacao(requisicao)!;
      const numero = `OC-${String(requisicao.id).padStart(4, '0')}`;

      return this.repositorio.inserirOrdemCompra(requisicao.id, cotacao.id, numero, valorTotal(requisicao));
    });

    return ordemId!;
  }
}
