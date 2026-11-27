"use client";

import { useEffect, useState } from "react";

const EVENTO = "procurement:falha-global";

/** Usado pelo painel de diagnostico para derrubar o layout raiz de proposito. */
export function dispararFalhaGlobal() {
  window.dispatchEvent(new Event(EVENTO));
}

/**
 * Fica dentro do app/layout.tsx, fora de qualquer error.tsx de rota.
 * Quando recebe o evento, lanca o erro na renderizacao e so o global-error.tsx consegue tratar.
 */
export default function GatilhoFalhaGlobal() {
  const [quebrar, setQuebrar] = useState(false);

  useEffect(() => {
    const aoReceber = () => setQuebrar(true);
    window.addEventListener(EVENTO, aoReceber);
    return () => window.removeEventListener(EVENTO, aoReceber);
  }, []);

  if (quebrar) {
    throw new Error("Falha estrutural no layout raiz: não foi possível montar o cabeçalho do Procurement");
  }

  return null;
}
