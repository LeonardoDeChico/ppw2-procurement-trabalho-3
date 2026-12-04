import { Query } from '@nestjs/cqrs';
import { RequisicaoDetalheDto } from '../dtos/requisicao-read.dto';

/**
 * Detalhe de uma requisicao.
 * usuarioId (opcional) so serve para calcular quais botoes mostrar.
 */
export class BuscarRequisicaoPorIdQuery extends Query<RequisicaoDetalheDto> {
  constructor(
    readonly requisicaoId: number,
    readonly usuarioId: number | null,
  ) {
    super();
  }
}
