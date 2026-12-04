import { Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { REQUISICAO_ESCRITA, RequisicaoEscritaRepository } from '../domain/ports/requisicao-escrita.repository';
import { ExecutorTransicao } from './executor-transicao';
import { RemoverCotacaoCommand } from './remover-cotacao.command';

@CommandHandler(RemoverCotacaoCommand)
export class RemoverCotacaoHandler implements ICommandHandler<RemoverCotacaoCommand> {
  constructor(
    @Inject(REQUISICAO_ESCRITA) private readonly repositorio: RequisicaoEscritaRepository,
    private readonly executor: ExecutorTransicao,
  ) {}

  async execute({ requisicaoId, cotacaoId, compradorId }: RemoverCotacaoCommand): Promise<void> {
    this.repositorio.transacao(() => {
      this.executor.autorizar(requisicaoId, compradorId, 'removerCotacao');
      this.repositorio.removerCotacao(requisicaoId, cotacaoId);
    });
  }
}
