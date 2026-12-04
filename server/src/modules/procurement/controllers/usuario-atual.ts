import { ErroNaoAutenticado } from '../../../shared/domain/erros';

/**
 * Quem esta usando o sistema vem no cabecalho "x-usuario-id"
 * (login simulado: o front tem um seletor de usuario no topo).
 */
export function usuarioObrigatorio(cabecalho: string | undefined): number {
  const id = Number(cabecalho);

  if (!cabecalho || !Number.isInteger(id) || id < 1) {
    throw new ErroNaoAutenticado('Informe o usuário no cabeçalho x-usuario-id.');
  }

  return id;
}

/** Nas consultas o usuario e opcional (so define quais botoes aparecem). */
export function usuarioOpcional(cabecalho: string | undefined): number | null {
  const id = Number(cabecalho);
  return cabecalho && Number.isInteger(id) && id > 0 ? id : null;
}
