import { Query } from '@nestjs/cqrs';
import { RequisicaoEdicaoDto } from '../dtos/requisicao-read.dto';

/** So os campos do formulario de alteracao. */
export class BuscarRequisicaoParaEdicaoQuery extends Query<RequisicaoEdicaoDto> {
  constructor(readonly requisicaoId: number) {
    super();
  }
}
