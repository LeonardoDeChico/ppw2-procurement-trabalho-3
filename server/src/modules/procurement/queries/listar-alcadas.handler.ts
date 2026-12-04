import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Banco } from '../../../shared/infrastructure/database/banco';
import { AlcadaDto } from '../dtos/alcada-read.dto';
import { ListarAlcadasQuery } from './listar-alcadas.query';

@QueryHandler(ListarAlcadasQuery)
export class ListarAlcadasHandler implements IQueryHandler<ListarAlcadasQuery> {
  constructor(private readonly banco: Banco) {}

  async execute(): Promise<AlcadaDto[]> {
    const linhas = this.banco.buscarTodos<Omit<AlcadaDto, 'solicitantePodeAprovar'> & { solicitantePodeAprovar: number }>(
      `SELECT id, valor_minimo AS valorMinimo, aprovacoes_necessarias AS aprovacoesNecessarias,
              solicitante_pode_aprovar AS solicitantePodeAprovar
         FROM alcadas
        ORDER BY valor_minimo`,
    );

    // SQLite guarda booleano como 0/1
    return linhas.map((l) => ({ ...l, solicitantePodeAprovar: l.solicitantePodeAprovar === 1 }));
  }
}
