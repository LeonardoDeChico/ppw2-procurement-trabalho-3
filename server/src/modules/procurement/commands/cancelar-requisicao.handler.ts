import { Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { REQUISICAO_ESCRITA, RequisicaoEscritaRepository } from '../domain/ports/requisicao-escrita.repository';
import { CancelarRequisicaoCommand } from './cancelar-requisicao.command';
import { ExecutorTransicao } from './executor-transicao';

@CommandHandler(CancelarRequisicaoCommand)
export class CancelarRequisicaoHandler implements ICommandHandler<CancelarRequisicaoCommand> {
  constructor(
    @Inject(REQUISICAO_ESCRITA) private readonly repositorio: RequisicaoEscritaRepository,
    private readonly executor: ExecutorTransicao,
  ) {}

  async execute({ requisicaoId, usuarioId, justificativa }: CancelarRequisicaoCommand): Promise<void> {
    // guarda: um SOLICITANTE so cancela a propria requisicao
    this.executor.executarTransicao(requisicaoId, usuarioId, 'cancelar', justificativa, () => {
      this.repositorio.invalidarAprovacoes(requisicaoId);
    });
  }
}
