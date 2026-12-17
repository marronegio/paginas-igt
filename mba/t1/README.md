# MBA · Primeira turma de 2027 (lançamento de janeiro)

MBA em Neurociência e Liderança para Alta Performance (EHaF, by IGT).
Segue o padrão do [README da raiz](../../README.md).

Copy: "Copy · LP de captação e obrigada · Orgânico · MBA - Lançamento Janeiro 2027".

| Pasta | Página |
|---|---|
| `captacao-a/` | Captação, versão A da copy ("A última profissão a perder o emprego…") |
| `captacao-b/` | Captação, versão B da copy ("As IAs estão substituindo funções inteiras…") |
| `obrigado/` | Obrigado das duas versões (Grupo VIP) |

As duas captações são iguais fora a seção 1 (contador, selo/faixa e hero). A copy da versão B
só traz a seção 1; as seções 2 a 7 são as da versão A.

Fluxo: botão → popup (nome, e-mail, WhatsApp) → webhooks n8n + Clint + Lançamentos →
`../obrigado/` (com as UTMs) → Grupo VIP.

## Configuração

| Item | Onde | Status |
|---|---|---|
| Data da revelação (contador do topo) | `app.js` → `REVEAL_DATE` (`2027-01-19T20:00:00-03:00`), nas duas | configurado |
| Webhook n8n (`1fce9113-…`) | `app.js` → `WEBHOOKS`, nas duas | configurado |
| Webhook Clint (`53a04f45-…`) | `app.js` → `WEBHOOKS`, nas duas | configurado |
| Webhook Lançamentos (Supabase, `lancamentos-webhook`) | `app.js` → `WEBHOOKS`, nas duas | configurado |
| Link do Grupo VIP (`mba-grupos-wpp-jan27`) | `obrigado/ty.js` → `GROUP_URL` **e** `href` do `#group-cta` em `obrigado/index.html` | configurado |
| Endereços das duas versões na Central de Links | painel da Central | **pendente** |

A obrigado leva ao grupo sozinha depois de 5 s, se a pessoa não clicar; as UTMs vão junto.

O payload segue a README §7.2 e leva também `pagina` (`mba-t1-captacao-a` ou `mba-t1-captacao-b`),
para saber de qual versão veio o lead. As duas mandam para os mesmos webhooks.

Antes de mandar tráfego, faça um envio real e confira o lead nos painéis do n8n, da Clint e do Lançamentos.

## Ao editar

- CSS: `styles.css` é a versão legível; o `<style>` do `index.html` é a minificada. Altere nos dois.
  `captacao-a` e `captacao-b` usam o **mesmo** `styles.css`: copie para a outra pasta.
- JS: o `app.js` também é o mesmo nas duas, fora o `PAGE_ID`. Editou `app.js`/`ty.js`? Suba o `?v=`.
- Os botões que abrem o popup têm `data-action="openCheckout"`: some quantos quiser sem mexer no JS.

## Design

A identidade da Turma Fundadora (`black-mba-turma-fundadora/captacao`): paleta do manual do MBA
(`#3C4451` · `#727B8A` · `#967458` · `#CCCCCC` · `#FBFBFA`), Kumbh Sans, botão bronze e as molduras
de linha fina prata → bronze. Mesmo ritmo de fundos (escuro → claro → slate → claro → escuro →
claro → escuro) e as mesmas peças: diagrama dos dois eixos, linhas de luz atrás da condição e
molduras vivas na chamada final.

O que muda:

- **Hero**: a headline é a peça forte (Kumbh 800, entrelinha curta). Na versão A, o nome do MBA e
  a data da revelação ficam juntos numa moldura do grafismo, em texto: o logo, nesse tamanho,
  deixa o nome ilegível. A foto continua a da Turma Fundadora (`hero-mba-palco.webp` e o recorte
  `-mobile`), provisória.
- **Topo**: contador + selo (A, com um ponto pulsante no lugar do 🚨) ou faixa (B).
- **Entrada da hero**: os blocos sobem em sequência no carregamento. É a única animação que não
  depende de rolagem. Com "reduzir movimento" ou sem JS, tudo aparece pronto.
- Os emojis da copy viram ícones (✅ check, ❌ x, 🔒 cadeado, ⏱ cronômetro); os dos títulos saem.
- `scrollbar-gutter: stable` no `html`: o popup trava a rolagem sem mudar a largura da página.
- Obrigado: o "falta um passo" também em desenho, numa barra de dois trechos (o primeiro cheio,
  o segundo com uma luz correndo).

Texto fora da copy, só funcional: os textos do popup (título "Entre no Grupo VIP", rótulos,
erros, "Inscrição feita"), o aviso de redirecionamento da obrigado e o rodapé legal.
