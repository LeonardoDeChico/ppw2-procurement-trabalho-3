import { Body, Controller, Delete, Headers, HttpCode, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { AbrirRequisicaoCommand, DadosRequisicaoEntrada } from '../commands/abrir-requisicao.command';
import { AlterarDadosRequisicaoCommand } from '../commands/alterar-dados-requisicao.command';
import { AprovarRequisicaoCommand } from '../commands/aprovar-requisicao.command';
import { CancelarRequisicaoCommand } from '../commands/cancelar-requisicao.command';
import { EmitirOrdemCompraCommand } from '../commands/emitir-ordem-compra.command';
import { EnviarParaAprovacaoCommand } from '../commands/enviar-para-aprovacao.command';
import { DadosCotacaoEntrada, RegistrarCotacaoCommand } from '../commands/registrar-cotacao.command';
import { RejeitarRequisicaoCommand } from '../commands/rejeitar-requisicao.command';
import { RemoverCotacaoCommand } from '../commands/remover-cotacao.command';
import { SolicitarAjusteCommand } from '../commands/solicitar-ajuste.command';
import { usuarioObrigatorio } from './usuario-atual';

type CorpoJustificativa = { justificativa?: string | null };

/**
 * LADO DE ESCRITA da API. So POST / PUT / DELETE.
 *
 * Cada rota monta um Command com o nome da intencao de negocio e manda
 * para o CommandBus. A resposta e:
 *   - 201 { id }  quando algo novo e criado (requisicao, cotacao, ordem de compra)
 *   - 204 (vazio) nas demais acoes
 * Para ver o resultado, o front faz uma Query depois (GET).
 */
@Controller('procurement')
export class RequisicaoCommandsController {
  constructor(private readonly commandBus: CommandBus) {}

  // ---------------- cadastro (nao muda o status)

  @Post('requisicoes')
  async abrir(@Body() corpo: DadosRequisicaoEntrada, @Headers('x-usuario-id') usuario?: string) {
    const id = await this.commandBus.execute(new AbrirRequisicaoCommand(usuarioObrigatorio(usuario), corpo ?? {}));
    return { id };
  }

  @Put('requisicoes/:id')
  @HttpCode(204)
  async alterarDados(
    @Param('id', ParseIntPipe) id: number,
    @Body() corpo: DadosRequisicaoEntrada,
    @Headers('x-usuario-id') usuario?: string,
  ) {
    await this.commandBus.execute(new AlterarDadosRequisicaoCommand(id, usuarioObrigatorio(usuario), corpo ?? {}));
  }

  @Post('requisicoes/:id/cotacoes')
  async registrarCotacao(
    @Param('id', ParseIntPipe) id: number,
    @Body() corpo: DadosCotacaoEntrada,
    @Headers('x-usuario-id') usuario?: string,
  ) {
    const cotacaoId = await this.commandBus.execute(new RegistrarCotacaoCommand(id, usuarioObrigatorio(usuario), corpo ?? {}));
    return { id: cotacaoId };
  }

  @Delete('requisicoes/:id/cotacoes/:cotacaoId')
  @HttpCode(204)
  async removerCotacao(
    @Param('id', ParseIntPipe) id: number,
    @Param('cotacaoId', ParseIntPipe) cotacaoId: number,
    @Headers('x-usuario-id') usuario?: string,
  ) {
    await this.commandBus.execute(new RemoverCotacaoCommand(id, cotacaoId, usuarioObrigatorio(usuario)));
  }

  // ---------------- transicoes de status (unico jeito de mudar o status)

  @Post('requisicoes/:id/enviar')
  @HttpCode(204)
  async enviarParaAprovacao(@Param('id', ParseIntPipe) id: number, @Headers('x-usuario-id') usuario?: string) {
    await this.commandBus.execute(new EnviarParaAprovacaoCommand(id, usuarioObrigatorio(usuario)));
  }

  @Post('requisicoes/:id/aprovar')
  @HttpCode(204)
  async aprovar(
    @Param('id', ParseIntPipe) id: number,
    @Body() corpo: CorpoJustificativa,
    @Headers('x-usuario-id') usuario?: string,
  ) {
    await this.commandBus.execute(new AprovarRequisicaoCommand(id, usuarioObrigatorio(usuario), corpo?.justificativa ?? null));
  }

  @Post('requisicoes/:id/rejeitar')
  @HttpCode(204)
  async rejeitar(
    @Param('id', ParseIntPipe) id: number,
    @Body() corpo: CorpoJustificativa,
    @Headers('x-usuario-id') usuario?: string,
  ) {
    await this.commandBus.execute(new RejeitarRequisicaoCommand(id, usuarioObrigatorio(usuario), corpo?.justificativa ?? null));
  }

  @Post('requisicoes/:id/solicitar-ajuste')
  @HttpCode(204)
  async solicitarAjuste(
    @Param('id', ParseIntPipe) id: number,
    @Body() corpo: CorpoJustificativa,
    @Headers('x-usuario-id') usuario?: string,
  ) {
    await this.commandBus.execute(new SolicitarAjusteCommand(id, usuarioObrigatorio(usuario), corpo?.justificativa ?? null));
  }

  @Post('requisicoes/:id/cancelar')
  @HttpCode(204)
  async cancelar(
    @Param('id', ParseIntPipe) id: number,
    @Body() corpo: CorpoJustificativa,
    @Headers('x-usuario-id') usuario?: string,
  ) {
    await this.commandBus.execute(new CancelarRequisicaoCommand(id, usuarioObrigatorio(usuario), corpo?.justificativa ?? null));
  }

  @Post('requisicoes/:id/ordem-compra')
  async emitirOrdemCompra(@Param('id', ParseIntPipe) id: number, @Headers('x-usuario-id') usuario?: string) {
    const ordemId = await this.commandBus.execute(new EmitirOrdemCompraCommand(id, usuarioObrigatorio(usuario)));
    return { id: ordemId };
  }
}
