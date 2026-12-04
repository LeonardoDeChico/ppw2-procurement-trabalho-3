import { Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ErroNaoAutenticado } from '../../../shared/domain/erros';
import { validarDadosRequisicao } from '../domain/entity/requisicao';
import { REQUISICAO_ESCRITA, RequisicaoEscritaRepository } from '../domain/ports/requisicao-escrita.repository';
import { AbrirRequisicaoCommand } from './abrir-requisicao.command';

@CommandHandler(AbrirRequisicaoCommand)
export class AbrirRequisicaoHandler implements ICommandHandler<AbrirRequisicaoCommand> {
  constructor(@Inject(REQUISICAO_ESCRITA) private readonly repositorio: RequisicaoEscritaRepository) {}

  async execute({ solicitanteId, dados }: AbrirRequisicaoCommand): Promise<number> {
    const usuario = this.repositorio.buscarUsuario(solicitanteId);
    if (!usuario) throw new ErroNaoAutenticado('Usuário não encontrado.');

    const validos = validarDadosRequisicao(dados);

    // INSERT da requisicao + 1o registro da auditoria na mesma transacao
    return this.repositorio.transacao(() => {
      const id = this.repositorio.criar(validos, usuario.id);

      this.repositorio.registrarHistorico({
        requisicaoId: id,
        estadoAnterior: null,
        novoEstado: 'ABERTA',
        acao: 'criar',
        autorId: usuario.id,
        justificativa: 'Requisição aberta.',
      });

      return id;
    });
  }
}
