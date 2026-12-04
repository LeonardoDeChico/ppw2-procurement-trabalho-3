import { Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { validarDadosRequisicao } from '../domain/entity/requisicao';
import { REQUISICAO_ESCRITA, RequisicaoEscritaRepository } from '../domain/ports/requisicao-escrita.repository';
import { AlterarDadosRequisicaoCommand } from './alterar-dados-requisicao.command';
import { ExecutorTransicao } from './executor-transicao';

@CommandHandler(AlterarDadosRequisicaoCommand)
export class AlterarDadosRequisicaoHandler implements ICommandHandler<AlterarDadosRequisicaoCommand> {
  constructor(
    @Inject(REQUISICAO_ESCRITA) private readonly repositorio: RequisicaoEscritaRepository,
    private readonly executor: ExecutorTransicao,
  ) {}

  async execute({ requisicaoId, usuarioId, dados }: AlterarDadosRequisicaoCommand): Promise<void> {
    this.repositorio.transacao(() => {
      // status permite? papel permite? e o dono? (guarda SomenteSolicitante)
      this.executor.autorizar(requisicaoId, usuarioId, 'editar');
      this.repositorio.atualizarDados(requisicaoId, validarDadosRequisicao(dados));
    });
  }
}
