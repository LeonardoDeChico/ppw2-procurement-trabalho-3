import { Inject, Injectable } from '@nestjs/common';
import { ErroNaoAutenticado, ErroNaoEncontrado } from '../../../shared/domain/erros';
import { Texto } from '../../../shared/domain/value.objects/texto.vo';
import { Requisicao, Status, Usuario, valorTotal } from '../domain/entity/requisicao';
import { MaquinaEstados } from '../domain/maquina-estados/maquina-estados';
import { Acao } from '../domain/maquina-estados/transicoes';
import { REQUISICAO_ESCRITA, RequisicaoEscritaRepository } from '../domain/ports/requisicao-escrita.repository';

/** O que a maquina de estados liberou: o agregado, quem esta agindo e o status resultante. */
export type Autorizacao = {
  requisicao: Requisicao;
  usuario: Usuario;
  novoStatus: Status;
  justificativa: string | null;
};

/** Efeito extra de uma acao de fluxo (ex.: gravar a aprovacao, gerar a ordem de compra). */
export type Efeito<T> = (autorizacao: Autorizacao) => T;

/**
 * Passos que TODOS os command handlers repetem. Nao e um "service": nao tem
 * caso de uso proprio, so evita copiar o mesmo codigo em cada handler.
 *
 *  - autorizar(): carrega o agregado + usuario + alcada e pergunta a maquina de estados
 *  - executarTransicao(): o roteiro completo de uma mudanca de status, em UMA transacao:
 *      1. autorizar
 *      2. aplicar o efeito da acao (se houver)
 *      3. UPDATE do status (com lock otimista)
 *      4. INSERT no historico_status (trilha de auditoria)
 *    Se qualquer passo falhar -> ROLLBACK de tudo.
 */
@Injectable()
export class ExecutorTransicao {
  constructor(
    @Inject(REQUISICAO_ESCRITA) private readonly repositorio: RequisicaoEscritaRepository,
    private readonly maquina: MaquinaEstados,
  ) {}

  /** Lanca erro se a acao nao for permitida. Chame dentro de uma transacao. */
  autorizar(requisicaoId: number, usuarioId: number, acao: Acao, justificativaBruta: unknown = null): Autorizacao {
    const justificativa = Texto.opcional(justificativaBruta);

    const requisicao = this.repositorio.buscarPorId(requisicaoId);
    if (!requisicao) throw new ErroNaoEncontrado('Requisição não encontrada.');

    const usuario = this.repositorio.buscarUsuario(usuarioId);
    if (!usuario) throw new ErroNaoAutenticado('Usuário não encontrado.');

    const alcada = this.repositorio.buscarAlcada(valorTotal(requisicao));

    const novoStatus = this.maquina.transicionar(acao, { requisicao, usuario, alcada, justificativa });

    return { requisicao, usuario, novoStatus, justificativa };
  }

  /** Mudanca de status completa. Devolve o que o efeito devolver (ex.: id da ordem de compra). */
  executarTransicao<T = void>(
    requisicaoId: number,
    usuarioId: number,
    acao: Acao,
    justificativaBruta: unknown,
    efeito?: Efeito<T>,
  ): T | undefined {
    return this.repositorio.transacao(() => {
      const autorizacao = this.autorizar(requisicaoId, usuarioId, acao, justificativaBruta);
      const { requisicao, usuario, novoStatus, justificativa } = autorizacao;

      const resultado = efeito?.(autorizacao);

      if (novoStatus !== requisicao.status) {
        this.repositorio.atualizarStatus(requisicao.id, requisicao.status, novoStatus);
      }

      this.repositorio.registrarHistorico({
        requisicaoId: requisicao.id,
        estadoAnterior: requisicao.status,
        novoEstado: novoStatus,
        acao,
        autorId: usuario.id,
        justificativa,
      });

      return resultado;
    });
  }
}
