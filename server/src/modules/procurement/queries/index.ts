import { BuscarRequisicaoParaEdicaoHandler } from './buscar-requisicao-para-edicao.handler';
import { BuscarRequisicaoPorIdHandler } from './buscar-requisicao-por-id.handler';
import { ListarAlcadasHandler } from './listar-alcadas.handler';
import { ListarRequisicoesResumoHandler } from './listar-requisicoes-resumo.handler';
import { ListarUsuariosHandler } from './listar-usuarios.handler';

/** Todos os handlers do lado de LEITURA (registrados no QueryBus pelo modulo). */
export const QUERY_HANDLERS = [
  ListarRequisicoesResumoHandler,
  BuscarRequisicaoPorIdHandler,
  BuscarRequisicaoParaEdicaoHandler,
  ListarUsuariosHandler,
  ListarAlcadasHandler,
];
