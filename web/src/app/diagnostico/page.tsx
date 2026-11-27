import PainelFalhas from "./painel-falhas";

export const metadata = { title: "Diagnóstico | Procurement" };

export default function DiagnosticoPage() {
  return (
    <>
      <div className="cabecalho-pagina">
        <h1>Painel de diagnóstico</h1>
      </div>
      <p className="info">
        Cenários de falha do fluxo de compras para validar os error boundaries e o envio dos eventos ao GlitchTip.
      </p>
      <PainelFalhas />
    </>
  );
}
