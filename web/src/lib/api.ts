export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** Login simulado: o id do usuario escolhido no topo fica no navegador. */
export function usuarioAtualId(): number {
  if (typeof window === "undefined") return 1;
  try {
    return Number(localStorage.getItem("usuarioId") ?? "1");
  } catch {
    return 1;
  }
}

export function definirUsuarioAtual(id: number) {
  try {
    localStorage.setItem("usuarioId", String(id));
  } catch {
    /* sem localStorage: fica o padrao */
  }
}

/**
 * Faz a chamada HTTP enviando quem e o usuario atual (cabecalho x-usuario-id).
 * Usada por queries.ts (GET) e commands.ts (POST/PUT/DELETE). As telas nao chamam direto.
 */
export async function chamar<T>(rota: string, metodo = "GET", corpo?: unknown): Promise<T> {
  const resposta = await fetch(`${API_URL}/procurement${rota}`, {
    method: metodo,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "x-usuario-id": String(usuarioAtualId()),
    },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });

  // 204 (command sem retorno) nao tem corpo
  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    // o backend sempre devolve { statusCode, message }
    const mensagem = (dados as { message?: string | string[] }).message;
    throw new Error(`${resposta.status} - ${Array.isArray(mensagem) ? mensagem.join(", ") : mensagem ?? "Erro"}`);
  }

  return dados as T;
}

export function formatarValor(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatarData(data?: string | null): string {
  if (!data) return "-";
  return new Date(data).toLocaleString("pt-BR");
}
