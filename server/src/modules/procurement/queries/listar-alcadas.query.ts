import { Query } from '@nestjs/cqrs';
import { AlcadaDto } from '../dtos/alcada-read.dto';

/** Faixas de alcada configuradas. */
export class ListarAlcadasQuery extends Query<AlcadaDto[]> {}
