# Evidências de teste

> **Situação:** os prints ainda não foram gerados. O computador do laboratório não permite instalar o Docker
> (nem dentro do WSL) e o Node disponível é o 18, abaixo da versão exigida pelo projeto. Por isso não foi possível
> subir o GlitchTip e rodar a aplicação nessa máquina.
>
> Para reproduzir em qualquer máquina com Docker e Node 22, siga a seção
> "Resiliência e monitoramento de erros (GlitchTip)" do [README principal](../../README.md).
> O repositório também tem um `.devcontainer` para abrir direto no GitHub Codespaces, que já vem com Docker e Node 22.

## Prints previstos

| Arquivo | Conteúdo |
| ------- | -------- |
| `01-error-tsx-client.png` | painel `/diagnostico` depois do cenário 1: tela do `error.tsx` com o botão de tentar novamente |
| `02-error-tsx-server-component.png` | `/diagnostico/servidor` com o `error.tsx` (falha no Server Component) |
| `03-error-tsx-requisicao.png` | `/requisicao/1` com o backend parado (`requisicao/[id]/error.tsx`) |
| `04-global-error.png` | tela do `global-error.tsx` (rodando com `npm run build && npm start`) |
| `05-glitchtip-issues.png` | lista de issues do projeto `procurement-web` no GlitchTip |
| `06-glitchtip-stacktrace.png` | detalhe de um evento: stack trace, `environment`, tags (`boundary`, `camada`) e extra (`digest`) |
