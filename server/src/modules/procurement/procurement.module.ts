import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { Banco } from '../../shared/infrastructure/database/banco';
import { COMMAND_HANDLERS } from './commands';
import { ExecutorTransicao } from './commands/executor-transicao';
import { RequisicaoCommandsController } from './controllers/requisicao-commands.controller';
import { RequisicaoQueriesController } from './controllers/requisicao-queries.controller';
import { MaquinaEstados } from './domain/maquina-estados/maquina-estados';
import { REQUISICAO_ESCRITA } from './domain/ports/requisicao-escrita.repository';
import { RequisicaoEscritaSqliteRepository } from './infrastructure/requisicao-escrita.sqlite.repository';
import { QUERY_HANDLERS } from './queries';

@Module({
  imports: [CqrsModule.forRoot()],
  controllers: [RequisicaoCommandsController, RequisicaoQueriesController],
  providers: [
    Banco,
    { provide: MaquinaEstados, useValue: new MaquinaEstados() },

    // lado de escrita
    { provide: REQUISICAO_ESCRITA, useClass: RequisicaoEscritaSqliteRepository },
    ExecutorTransicao,
    ...COMMAND_HANDLERS,

    // lado de leitura
    ...QUERY_HANDLERS,
  ],
})
export class ProcurementModule {}
