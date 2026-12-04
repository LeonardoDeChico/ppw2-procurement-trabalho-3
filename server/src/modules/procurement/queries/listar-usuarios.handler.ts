import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Banco } from '../../../shared/infrastructure/database/banco';
import { UsuarioOpcaoDto } from '../dtos/usuario-read.dto';
import { ListarUsuariosQuery } from './listar-usuarios.query';

@QueryHandler(ListarUsuariosQuery)
export class ListarUsuariosHandler implements IQueryHandler<ListarUsuariosQuery> {
  constructor(private readonly banco: Banco) {}

  async execute(): Promise<UsuarioOpcaoDto[]> {
    return this.banco.buscarTodos<UsuarioOpcaoDto>(
      `SELECT id, nome, papel, nome || ' (' || papel || ')' AS rotulo
         FROM usuarios
        ORDER BY id`,
    );
  }
}
