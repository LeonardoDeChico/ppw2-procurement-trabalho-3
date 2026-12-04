import { Query } from '@nestjs/cqrs';
import { UsuarioOpcaoDto } from '../dtos/usuario-read.dto';

/** Usuarios para o seletor do topo. */
export class ListarUsuariosQuery extends Query<UsuarioOpcaoDto[]> {}
