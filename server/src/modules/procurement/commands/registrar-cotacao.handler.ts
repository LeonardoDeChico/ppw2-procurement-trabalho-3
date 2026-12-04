import { Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { validarCotacao } from '../domain/entity/requisicao';
import { REQUISICAO_ESCRITA, RequisicaoEscritaRepository } from '../domain/ports/requisicao-escrita.repository';
import { ExecutorTransicao } from './executor-transicao';
import { RegistrarCotacaoCommand } from './registrar-cotacao.command';

@CommandHandler(RegistrarCotacaoCommand)
export class RegistrarCotacaoHandler implements ICommandHandler<RegistrarCotacaoCommand> {
  constructor(
    @Inject(REQUISICAO_ESCRITA) private readonly repositorio: RequisicaoEscritaRepository,
    private readonly executor: ExecutorTransicao,
  ) {}

  async execute({ requisicaoId, compradorId, dados }: RegistrarCotacaoCommand): Promise<number> {
    return this.repositorio.transacao(() => {
      // so COMPRADOR, so em ABERTA/EM_AJUSTE, e no maximo 3 (guarda LimiteDeCotacoes)
      this.executor.autorizar(requisicaoId, compradorId, 'registrarCotacao');
      return this.repositorio.inserirCotacao(requisicaoId, validarCotacao(dados));
    });
  }
}
