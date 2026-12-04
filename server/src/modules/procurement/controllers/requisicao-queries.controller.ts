import { Controller, Get, Headers, Param, ParseIntPipe } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { BuscarRequisicaoParaEdicaoQuery } from '../queries/buscar-requisicao-para-edicao.query';
import { BuscarRequisicaoPorIdQuery } from '../queries/buscar-requisicao-por-id.query';
import { ListarAlcadasQuery } from '../queries/listar-alcadas.query';
import { ListarRequisicoesResumoQuery } from '../queries/listar-requisicoes-resumo.query';
import { ListarUsuariosQuery } from '../queries/listar-usuarios.query';
import { usuarioOpcional } from './usuario-atual';

/**
 * LADO DE LEITURA da API. So GET.
 * Cada rota monta uma Query e manda para o QueryBus, que devolve um DTO de leitura
 * pronto para a tela (nunca a entidade do dominio).
 */
@Controller('procurement')
export class RequisicaoQueriesController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('usuarios')
  usuarios() {
    return this.queryBus.execute(new ListarUsuariosQuery());
  }

  @Get('alcadas')
  alcadas() {
    return this.queryBus.execute(new ListarAlcadasQuery());
  }

  @Get('requisicoes')
  listar() {
    return this.queryBus.execute(new ListarRequisicoesResumoQuery());
  }

  @Get('requisicoes/:id')
  detalhe(@Param('id', ParseIntPipe) id: number, @Headers('x-usuario-id') usuario?: string) {
    return this.queryBus.execute(new BuscarRequisicaoPorIdQuery(id, usuarioOpcional(usuario)));
  }

  @Get('requisicoes/:id/formulario')
  formulario(@Param('id', ParseIntPipe) id: number) {
    return this.queryBus.execute(new BuscarRequisicaoParaEdicaoQuery(id));
  }
}
