# FCC · Funil SE Carreiras (Diagnóstico de Nova Carreira)

> Este arquivo cobre três funis: Carreiras (abaixo), [Líderes](#fcc--funil-se-líderes-diagnóstico-de-liderança)
> e [Mentores](#fcc--funil-se-mentores-diagnóstico-de-mentoria) (no fim). Os três usam os mesmos
> componentes; Líderes e Mentores são a versão escura.
> Cada funil tem também uma [página só com o formulário](#páginas-só-com-o-formulário--form).

Captação orgânica do Diagnóstico de Nova Carreira (30 minutos com um especialista do IGT).
Segue o padrão do [README da raiz](../README.md).

Copy: "Criar copy · LP de captação e obrigada · Orgânico · Funil SE - Carreiras".

| Pasta | Página |
|---|---|
| `se-captacao-carreiras-v1a/` | Captação, topo da 1ª versão da copy ("Transforme a sua experiência…") |
| `se-captacao-carreiras-v1b/` | Captação, topo da 2ª versão da copy ("Comece uma nova profissão…") |
| `se-captacao-carreiras-obrigado/` | Obrigado das duas variantes |

As duas captações são iguais fora a seção 1 (faixa, título, linha da profissão, subtítulo, botão e
texto abaixo do botão). A v1b não tem chamada-filtro. Os outros botões da v1b seguem a copy
("Quero aplicar para o diagnóstico").

Fluxo: botão → popup de tela cheia (7 perguntas, uma por vez; ao passar do e-mail, o contato já
vai para o n8n) → webhooks n8n + Clint → `../se-captacao-carreiras-obrigado/` (com as UTMs).

## Configuração

| Item | Onde | Status |
|---|---|---|
| Webhook n8n (`f61bf1d0-…`) | `app.js` → `WEBHOOKS` (v1a **e** v1b) | configurado |
| Webhook Clint (`37c094c4-…`) | `app.js` → `WEBHOOKS` (v1a **e** v1b) | configurado |
| Endereços das duas variantes na Central de Links | painel da Central | pendente |

Além dos campos padrão (README §7.2), o payload leva as respostas (texto da opção escolhida)
e a variante:

```json
{
  "situacao_profissional": "Servidor público",
  "motivacao": "Ter uma segunda renda",
  "quando_quer_comecar": "Nos próximos 3 meses",
  "tempo_acompanha_geronimo": "Menos de 6 meses",
  "pagina": "se-captacao-carreiras-v1b"
}
```

As duas variantes mandam para os mesmos webhooks; o campo `pagina` diz de qual veio o lead.
Trocou um webhook? Altere nas duas e suba o `?v=` do `app.js`. Antes de mandar tráfego, faça um
envio real e confira o lead nos painéis do n8n e da Clint.

### Envio parcial e envio completo

Vale para os três funis (Carreiras, Líderes e Mentores). O n8n recebe dois envios, separados pelo
campo `etapa`:

| `etapa` | Quando | Para onde | O que leva |
|---|---|---|---|
| `parcial` | O lead passa da etapa do e-mail (Continuar, Enter ou submit) | Só o n8n | Contato (`nome`, `email`, `whatsapp`, `telefone`, `name`, `phone`), `pagina`, as 5 UTMs e `data` |
| `completo` | Envio da última pergunta | n8n, com `etapa`; Clint, sem `etapa` (como antes) | Contato, respostas, `pagina`, UTMs e `data` |

- O parcial não espera resposta: se o n8n falhar, o lead avança igual. Não redireciona e não
  dispara evento de conversão.
- Voltou e avançou sem mudar nada: não reenvia. Corrigiu nome, e-mail ou WhatsApp (trocar o DDI
  conta): reenvia. Um lead pode gerar mais de um parcial antes do completo; no n8n, junte os
  envios pelo e-mail ou pelo telefone.
- O parcial só sai com WhatsApp, nome e e-mail válidos.
- No `app.js`, o n8n é o webhook de `WEBHOOKS` cujo endereço começa com
  `https://webhook.igtcoaching.com.br/`. A montagem do contato e das UTMs é comum aos dois envios
  (`leadData()`).

Exemplo de parcial (UTMs vazias quando a URL não traz):

```json
{
  "etapa": "parcial",
  "nome": "Maria Silva",
  "email": "maria@exemplo.com",
  "whatsapp": "+55 (11) 98765-4321",
  "telefone": "+5511987654321",
  "name": "Maria Silva",
  "phone": "+5511987654321",
  "pagina": "se-captacao-carreiras-v1a",
  "utm_campaign": "",
  "utm_medium": "",
  "utm_source": "",
  "utm_content": "",
  "utm_term": "",
  "data": "15/12/2026"
}
```

## Depoimentos em vídeo (seção 2)

Cada pessoa da seção 2 é um card com o vídeo do depoimento (os links que a copy põe nos nomes):

| Pessoa | Vídeo |
|---|---|
| Johnson Rigueira | `OB9dJpkNfI4` |
| Alex Silva | `DcAEiR58fyg` |
| Tati Pellicel | `FD5ehOLXmdw` |
| Vivian Gaspar | `HLsVryRnGDQ` |
| Alex Bruno | `6V5hFkPAjAs` |
| Clarissa Boeira | `IgxVybrl9B4` |

- A capa é local (`assets/depoimentos/<nome>-480.webp` e `-960.webp`): a miniatura do YouTube
  recortada acima da legenda, que vem gravada no quadro (a da Tati mostrava "R$ 497,00" ao lado
  do "R$ 100 mil").
- O player do YouTube só carrega no clique, no lugar da capa e já tocando. Sem JS, a capa abre o
  vídeo no YouTube. Abrir um vídeo pausa os outros, e abrir o formulário pausa todos.
- Trocar um vídeo: mude o `href` e o `data-yt` da capa nas duas variantes e gere a capa nova com
  o mesmo recorte (16:9, sem a legenda).

## O popup

- Ordem dos campos = a da copy: WhatsApp (com o título e o subtítulo do formulário), nome,
  e-mail e as 4 perguntas de escolha única.
- Nas perguntas de escolha, clicar ou tocar numa opção já passa para a próxima. Pelo teclado, as
  setas marcam e o Enter avança. A última pergunta não avança sozinha: o envio é pelo botão.
- Fecha pelo X e pelo Esc, e reabre na mesma pergunta. "Voltar" mantém as respostas.
- Travar a rolagem não muda a largura da página (`scrollbar-gutter: stable` no `html`). Sem isso,
  a página era refeita inteira bem quando o popup começava a fechar, e aparecia em blocos por
  um instante. Com o popup aberto, o brilho dos botões da página (atrás dele) fica pausado.
- Submit no padrão da README §8.3: Enter antes da última pergunta só avança e não conta lead na
  Central de Links.
- No celular o popup não foca o campo ao abrir (o teclado cobriria o título). Com isso, o
  `form_inicio` da Central conta no primeiro toque no campo, e não na abertura.

## Ao editar

- CSS: `styles.css` é a versão legível; o `<style>` do `index.html` é a minificada. Altere nos dois.
  v1a e v1b usam o **mesmo** `styles.css`: copie para a outra pasta.
- JS: `app.js` também é o mesmo nas duas, fora `PAGE_ID`. Editou? Suba o `?v=` nas duas.

## Design

Página clara, com as cores da identidade da FCC: fundos off-white (`#FAF9F6`) e azul-claro
(`#B7DDE7`, no tom do petróleo da faixa do topo) alternados, títulos em petróleo escuro (`#11425A`), texto `#3A4C58` e acento petróleo
(`#00657B`). Do Destrave ficam os tipos (Saira Condensed 900 em caixa alta nos títulos, Inter no
texto) e o botão dourado com brilho. O logo é o do IGT, na versão escura
(`assets/logo-igt-escuro.webp`, o logo branco recolorido em `#11425A`; o repositório não tinha
uma versão escura).

- Em fundo claro, o dourado não serve como cor de texto. Os valores em dinheiro usam
  `--gold-text` (`#9A6200`), e os ícones de check usam `--gold-deep`.
- O foco do teclado é petróleo (o dourado-claro some no fundo claro).
- O popup tem o fundo da faixa do topo (`--band-bg`, `#00657B`): dentro de `.nc-ap` os tokens de
  texto viram claros (branco e `#B7DDE7`), o logo é o branco (`assets/logo-igt.webp`), o foco dos
  campos é dourado e as opções são brancas translúcidas (dourado translúcido no petróleo fica oliva).

- Nas provas, cada card tem o vídeo, quem era (nome e profissão), quanto fatura (o valor em Saira
  dourado grande) e a fala. O botão de play fica no canto, para não cobrir o rosto. O dourado fica
  reservado para dinheiro, ação e progresso.
- Seção 4 (os 3 pilares): uma foto em cada (`assets/pilares/`, 3:2, 480w e 800w): notas de
  dólar na liberdade financeira, o avião sobre o Rio na geográfica e a mão estendida no
  propósito. São decorativas (`alt=""`): o título ao lado já diz o que cada uma representa.
- No popup, as perguntas ficam empilhadas: a anterior sobe e some, a próxima entra por baixo, e o
  movimento inverte ao voltar. A barra de progresso é a linha de luz do Destrave.
- A hero tem a única entrada animada da página. Com "reduzir movimento", tudo aparece pronto e o
  popup só troca de pergunta com um fade curto.
- Hero: a foto do homem no avião (`assets/hero-aviao.webp`). No desktop ela ocupa a hero inteira,
  e um véu quase branco (`#E8F4F7`, token `--hero-bg`) da esquerda clareia a parede azul da
  cabine para o texto ficar legível. No tablet e no celular a hero tem esse mesmo fundo quase
  branco: ela é mais clara que o azul das seções (`--sky-bg`) de propósito.
  De 681 a 1279px a foto desce para baixo do botão: nessas larguras a hero fica alta, a foto
  amplia e o título cobriria o rosto. No celular entra um recorte centrado nele
  (`hero-aviao-mobile.webp`).
- Título da v1a: um pouco menor e mais largo (`.nc-hero__col--wide`), com largura em `em` para
  fechar em 4 linhas em qualquer desktop. "nova profissão" e "liberdade de lugar, de agenda e de
  renda" em destaque no azul da FCC um degrau mais escuro (`.nc-hl`, `#007FA0`):
  o `#0094BA` não tem contraste sobre o azul-claro.

# FCC · Funil SE Líderes (Diagnóstico de Liderança)

Captação orgânica do Diagnóstico de Liderança. Copy: "Criar copy · LP de captação e obrigada ·
Orgânico · Funil SE - Líderes".

| Pasta | Página |
|---|---|
| `se-captacao-lideres-v1a/` | Captação, topo da 1ª versão da copy ("Faça o seu time entregar…") |
| `se-captacao-lideres-v1b/` | Captação, topo da 2ª versão da copy ("Faça o seu time dar resultado…") |
| `se-captacao-lideres-obrigado/` | Obrigado das duas variantes |

Mesma estrutura e comportamento do funil Carreiras (popup de 7 perguntas, cards com vídeo,
`scrollbar-gutter`, CSS inline em sincronia). O que muda:

- **Tema escuro do Destrave**: azul-noite (`#040B1D` / `#06132F`) e o dourado, logo branco. Os
  tokens têm nomes por papel (`--bg`, `--surface`, `--ink`, `--text`…): o tema mora só neles.
- **Hero**: o Geronimo no palco (`assets/hero-lideres.webp`; no celular, o recorte
  `hero-lideres-mobile.webp`). A partir de 1280px a foto fica ao lado do texto; o título tem
  largura em `em` para quebrar em 3 linhas longe do rosto dele. De 681 a 1279px a foto desce
  para baixo do botão.
- **Provas**: 3 cards (Hérverton `PkT2l-ekZPo`, Tati `FD5ehOLXmdw`, Johnson `OB9dJpkNfI4`). Com 3
  cards, a grade vai de 1 para 3 colunas em 900px (em 2, o terceiro ficaria sozinho).
- **Pilares** (Clareza, Compromisso, Condução) sem fotos.
- **Obrigado** sem a linha dourada abaixo do título.

## Configuração (Líderes)

| Item | Onde | Status |
|---|---|---|
| Webhook n8n (`f8ba2858-…`) | `app.js` → `WEBHOOKS` (v1a **e** v1b) | configurado |
| Webhook Clint (`d5941821-…`) | `app.js` → `WEBHOOKS` (v1a **e** v1b) | configurado |
| Endereços das duas variantes na Central de Links | painel da Central | pendente |

Respostas no payload (texto da opção escolhida):

```json
{
  "cargo": "Gerente ou coordenador",
  "pessoas_lideradas": "6 a 15",
  "maior_desafio": "Tudo depende de mim",
  "tempo_acompanha_geronimo": "Mais de 1 ano",
  "pagina": "se-captacao-lideres-v1a"
}
```

Envio parcial e campo `etapa`: iguais aos de Carreiras ([Envio parcial e envio
completo](#envio-parcial-e-envio-completo)).

# FCC · Funil SE Mentores (Diagnóstico de Mentoria)

Captação orgânica do Diagnóstico de Mentoria. Copy: "Criar copy · LP de captação e obrigada ·
Orgânico · Funil SE - Mentores".

| Pasta | Página |
|---|---|
| `se-captacao-mentores-v1a/` | Captação, topo da 1ª versão da copy ("Faça os seus mentorados aplicarem…") |
| `se-captacao-mentores-v1b/` | Captação, topo da 2ª versão da copy ("…trocarem o “vou tentar”…") |
| `se-captacao-mentores-obrigado/` | Obrigado das duas variantes |

Mesmo tema escuro e componentes do funil Líderes. O que muda:

- **Sem depoimentos**: a seção 2 é "O problema" (título grande à esquerda, texto à direita). O
  CSS dos cards de vídeo saiu; o código deles no `app.js` fica, mas não faz nada sem `data-yt`.
- **O método** (seção 3): 4 colunas (1, 2 ou 4 por linha; nunca 3 + 1), a frase "Mentor dá a
  resposta…" e a lista "O que muda na sua mentoria" (`.nc-shift`) antes do botão.
- **Hero**: o Geronimo na poltrona (`assets/hero-mentores.webp`; no celular,
  `hero-mentores-mobile.webp`). No desktop a foto fica na altura da hero, alinhada à borda
  direita (pedido do time: o Geronimo inteiro, a ~200px da borda). Em telas como 1440×900 e
  1280×900, a mão dele, que vem na direção do texto, fica atrás do fim de algumas linhas do
  subtítulo, escurecida pelo véu; o subtítulo fica em 40ch para diminuir isso.
- **Formulário**: a 4ª pergunta ("Sobre o que você mentora?") é resposta livre (`data-kind="text"`,
  erro "Escreva a sua resposta."). As outras 3 são de escolha única.

## Configuração (Mentores)

| Item | Onde | Status |
|---|---|---|
| Webhook n8n (`439b4c8a-…`) | `app.js` → `WEBHOOKS` (v1a **e** v1b) | configurado |
| Webhook Clint (`58178057-…`) | `app.js` → `WEBHOOKS` (v1a **e** v1b) | configurado |
| Endereços das duas variantes na Central de Links | painel da Central | pendente |

Respostas no payload:

```json
{
  "tema_mentoria": "Vendas B2B para pequenas empresas",
  "mentorados_atendidos": "6 a 20",
  "maior_desafio": "Encontros viram sessão de dúvidas",
  "tempo_acompanha_geronimo": "Mais de 1 ano",
  "pagina": "se-captacao-mentores-v1a"
}
```

Envio parcial e campo `etapa`: iguais aos de Carreiras ([Envio parcial e envio
completo](#envio-parcial-e-envio-completo)).

# Páginas só com o formulário (`-form`)

O popup de aplicação de cada funil como página própria, sem a landing page.

| Pasta | Obrigado | `pagina` no payload |
|---|---|---|
| `se-captacao-carreiras-form/` | `se-captacao-carreiras-obrigado/` | `se-captacao-carreiras-form` |
| `se-captacao-lideres-form/` | `se-captacao-lideres-obrigado/` | `se-captacao-lideres-form` |
| `se-captacao-mentores-form/` | `se-captacao-mentores-obrigado/` | `se-captacao-mentores-form` |

- Perguntas, validação, webhooks, envio parcial/completo e UTMs são os mesmos das captações. O
  código é uma cópia: trocou um webhook ou uma pergunta? Altere em v1a, v1b **e** `-form`.
- Não há X nem Esc (não existe página atrás). O campo também não recebe foco ao abrir: na Central
  de Links, isso contaria `form_inicio` em toda visita. No computador, digitar um número já
  preenche o WhatsApp.
- Animações: entrada em cascata ao carregar (`.nc-boot`), troca de pergunta igual à do popup e dois
  fachos de luz no fundo que cruzam a tela conforme o progresso (`--p`, definido no `app.js`). Com
  "reduzir movimento", o fundo fica parado.
- Em Carreiras os fachos são fracos de propósito: o petróleo tem pouca folga de contraste.
- Endereços das três páginas na Central de Links: pendente.
