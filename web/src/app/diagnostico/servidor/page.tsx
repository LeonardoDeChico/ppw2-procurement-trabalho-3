// Sempre renderiza na hora do pedido (senao o build tentaria gerar a pagina e quebraria).
export const dynamic = "force-dynamic";

type Fornecedor = { id: number; nome: string; homologado: boolean };

/** Simula a consulta de fornecedores homologados com o banco indisponivel. */
async function buscarFornecedoresHomologados(): Promise<Fornecedor[]> {
  await new Promise((resolve) => setTimeout(resolve, 500));

  throw new Error("Banco de cotações indisponível: timeout ao consultar fornecedores homologados");
}

export default async function FornecedoresServidorPage() {
  // O erro acontece aqui, antes de qualquer HTML ser montado.
  const fornecedores = await buscarFornecedoresHomologados();

  return (
    <>
      <h1>Fornecedores homologados</h1>
      {fornecedores.map((f) => (
        <p key={f.id}>
          {f.nome} {f.homologado ? "(homologado)" : ""}
        </p>
      ))}
    </>
  );
}
