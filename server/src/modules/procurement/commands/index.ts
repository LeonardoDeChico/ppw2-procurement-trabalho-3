import { AbrirRequisicaoHandler } from './abrir-requisicao.handler';
import { AlterarDadosRequisicaoHandler } from './alterar-dados-requisicao.handler';
import { AprovarRequisicaoHandler } from './aprovar-requisicao.handler';
import { CancelarRequisicaoHandler } from './cancelar-requisicao.handler';
import { EmitirOrdemCompraHandler } from './emitir-ordem-compra.handler';
import { EnviarParaAprovacaoHandler } from './enviar-para-aprovacao.handler';
import { RegistrarCotacaoHandler } from './registrar-cotacao.handler';
import { RejeitarRequisicaoHandler } from './rejeitar-requisicao.handler';
import { RemoverCotacaoHandler } from './remover-cotacao.handler';
import { SolicitarAjusteHandler } from './solicitar-ajuste.handler';

/** Todos os handlers do lado de ESCRITA (registrados no CommandBus pelo modulo). */
export const COMMAND_HANDLERS = [
  AbrirRequisicaoHandler,
  AlterarDadosRequisicaoHandler,
  RegistrarCotacaoHandler,
  RemoverCotacaoHandler,
  EnviarParaAprovacaoHandler,
  AprovarRequisicaoHandler,
  RejeitarRequisicaoHandler,
  SolicitarAjusteHandler,
  CancelarRequisicaoHandler,
  EmitirOrdemCompraHandler,
];
