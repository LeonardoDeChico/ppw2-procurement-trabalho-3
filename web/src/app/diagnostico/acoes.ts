"use server";

/**
 * Simula a gravacao da Ordem de Compra com o banco fora do ar.
 * O erro sobe para o error.tsx do segmento e o Next avisa o GlitchTip pelo onRequestError.
 */
export async function emitirOrdemCompraSimulada(formData: FormData): Promise<void> {
  const requisicao = String(formData.get("requisicao") ?? "REQ-0000");

  await new Promise((resolve) => setTimeout(resolve, 300));

  throw new Error(`Falha ao gravar a ordem de compra da ${requisicao}: conexão com o banco de dados recusada`);
}
