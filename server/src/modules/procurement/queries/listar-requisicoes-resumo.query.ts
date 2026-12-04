import { Query } from '@nestjs/cqrs';
import { RequisicaoResumoDto } from '../dtos/requisicao-read.dto';

/** Lista todas as requisicoes no formato da pagina inicial. Sem parametros. */
export class ListarRequisicoesResumoQuery extends Query<RequisicaoResumoDto[]> {}
