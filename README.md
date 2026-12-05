# Lupa Territorial

**Retrato social e índice composto de vulnerabilidade territorial municipal**, com dados abertos do IBGE.
Sistema nº 6 da *Atividade de Programação Web – Sistemas de Saúde com APIs Abertas* (Vulnerabilidade social e determinantes sociais da saúde).

| | |
|---|---|
| **Link público** | _[preencher após a publicação](https://lupa-territorial.onrender.com/) (ver [docs/PUBLICAR.md](docs/PUBLICAR.md))_ |
| **Código** | _preencher com a URL do repositório no GitHub_ |
| **Integrantes** | _preencher_ |

> **Aviso.** Ferramenta de comparação territorial. **Não é diagnóstico**, não substitui atendimento de saúde, não avalia pessoas e **não afirma causalidade**. Nenhum dado pessoal é coletado ou armazenado (LGPD): só dados públicos e agregados por município.

---

## 1. Objetivo

Gerar um "retrato social" de municípios combinando **renda, educação (alfabetização), moradia/saneamento (água e esgoto) e população**, e permitir a **comparação transparente** de até 3 municípios do mesmo estado. O **Índice Lupa Territorial** (0 a 1; quanto maior, maior a vulnerabilidade *relativa* dentro da UF) é calculado com **normalização min-max entre todos os municípios do estado** e **pesos editáveis e visíveis**, porque o peso é uma escolha metodológica.

Telas: Início · Seleção (até 3 municípios) · Comparação (cards, tabela, radar) · Índice (pesos, fórmula, "restaurar pesos", sensibilidade) · Mapa coroplético · Metodologia/Fontes. Cada número tem o botão **"De onde vem?"** (fonte, tabela, variável, classificação, ano, município, URL da API, data da coleta).

## 2. Estado atual do projeto (leia antes de entregar)

Itens que **dependem de internet e devem ser feitos por quem publica**, pois não puderam ser executados no ambiente em que o código foi preparado:

| # | Passo | Comando | Resultado |
|---|---|---|---|
| 1 | Confirmar tabelas/variáveis/categorias nas APIs oficiais | `npm run validate:apis` | gera `docs/API_VALIDATION.md` (URL, tabela, variável, classificação, exemplo de resposta). **Corrija `server/ibge.js` se algo falhar.** |
| 2 | Salvar o Plano B com respostas **reais** | `npm run collect:fallback` | cria `data/fallback/uf-33/*.json`. **Faça commit.** |
| 3 | Publicar com **PostgreSQL** persistente | [docs/PUBLICAR.md](docs/PUBLICAR.md) | `/api/health` deve mostrar `"db":"postgres"` |

Os números de tabela do IBGE usados (4714, 6803, 6805, 9542, 10295) e as variáveis (93, 381, 950, 13431) são **pontos de partida vindos do enunciado/protótipo e ainda não foram confirmados contra a API**. As *categorias* ("rede geral…", "alfabetizadas") não estão fixas no código: são localizadas nos metadados da tabela por texto, e o sistema acusa erro explícito se não as encontrar.

## 3. Tecnologias

- **Front-end:** HTML + CSS + JavaScript (sem etapa de build), [Leaflet](https://leafletjs.com) + tiles do [OpenStreetMap](https://www.openstreetmap.org) para o mapa, [Chart.js](https://www.chartjs.org) para o radar (carregados por CDN). Interface em pt-BR, mobile-first, com foco visível, rótulos, `aria-*`, tabelas alternativas ao radar e ao mapa e modal acessível (Esc, foco devolvido).
- **Back-end:** Node.js (≥ 22.13), servidor HTTP **sem dependências** (`server/`). O servidor faz as consultas às APIs e ao banco; o navegador só fala com `/api/*`.
- **Banco:** SQLite no desenvolvimento (módulo embutido `node:sqlite`) e **PostgreSQL** na publicação (pacote `pg`), escolhido por `DATABASE_URL`.
- **Testes:** `node:test` (nativo).

## 4. Fontes de dados (todas nível A: API aberta, sem cadastro)

| Fonte | Link oficial | Uso |
|---|---|---|
| IBGE – Localidades | <https://servicodados.ibge.gov.br/api/docs/localidades> | UFs e municípios (código de 7 dígitos) |
| IBGE – Agregados/SIDRA (Censo 2022) | <https://servicodados.ibge.gov.br/api/docs/agregados?versao=3> · <https://sidra.ibge.gov.br> | população, domicílios, água, esgoto, alfabetização, renda |
| IBGE – Malhas v3 | <https://servicodados.ibge.gov.br/api/docs/malhas?versao=3> | geometria dos municípios (mapa) |
| Ipeadata (OData) | <http://www.ipeadata.gov.br/api/> | **apenas consulta de disponibilidade** de séries de vulnerabilidade |

### Endpoints e indicadores

Base: `https://servicodados.ibge.gov.br/api`. Período: **2022**. Nível territorial: **N6 (município)**; a UF inteira é pedida com `localidades=N6[N3[33]]` (necessário para o min-max).

| Indicador | Endpoint | Tabela | Variável | Categoria | Papel |
|---|---|---|---|---|---|
| Municípios | `/v1/localidades/estados/{uf}/municipios` | – | – | – | lista |
| População residente | `/v3/agregados/4714/periodos/2022/variaveis/93?localidades=N6[N3[{uf}]]` | 4714 | 93 | total | contexto |
| Domicílios | (categoria "Total" da tabela de água) | 6803 | 381 | Total | contexto |
| Água (%) | `/v3/agregados/6803/periodos/2022/variaveis/381?localidades=…&classificacao={cls}[{total},{alvo}]` | 6803 | 381 | "…rede geral… forma principal" | **índice** |
| Esgoto (%) | idem, tabela 6805 | 6805 | 381 | "Rede geral, rede pluvial ou fossa ligada à rede" | **índice** |
| Alfabetização 15+ (%) | idem, tabela 9542 | 9542 | 950 | "Alfabetizadas" ÷ "Total" | **índice** |
| Renda per capita (R$) | `/v3/agregados/10295/periodos/2022/variaveis/13431?localidades=…` | 10295 | 13431 | total | **índice** |
| Malha | `/v3/malhas/estados/{uf}?intrarregiao=municipio&formato=application/vnd.geo+json&qualidade=minima` | – | – | – | mapa |

Metadados (variáveis/categorias) de cada tabela: `/v3/agregados/{tabela}/metadados`.
**A evidência real (URL testada, categoria escolhida e exemplo de resposta) é registrada em [`docs/API_VALIDATION.md`](docs/API_VALIDATION.md) pelo `npm run validate:apis`.**

### Ipeadata

O Ipeadata **não é usado como fonte de valores**. O servidor apenas consulta `http://www.ipeadata.gov.br/api/odata4/Metadados` (com `$filter=contains(SERNOME,'ulnerabilidade')`) procurando séries com "vulnerabilidade" no nome e mostra o resultado na tela do índice. Se existir série *municipal* para o período, ela deve ser confirmada manualmente antes de ser incorporada; caso contrário a interface informa que o dado não está disponível. **A renda exibida vem do IBGE (Censo 2022, tabela 10295), não do Ipeadata.** O índice do projeto **não é o IVS oficial do Ipea**.

## 5. Banco de dados

Guarda apenas dados públicos e agregados: cache das respostas com data de coleta, indicadores por município e metadados das fontes.

```mermaid
erDiagram
  municipalities ||--o{ municipality_indicators : "tem"
  indicators     ||--o{ municipality_indicators : "mede"
  municipalities ||--o{ api_cache : "pode referenciar"
  municipalities {
    int id PK
    text ibge_code UK
    text name
    text state
    int state_code
    text created_at
  }
  indicators {
    int id PK
    text slug UK
    text name
    text unit
    text source
    text table_code
    text variable_code
    text classification
    int reference_year
    text endpoint
  }
  municipality_indicators {
    int id PK
    int municipality_id FK
    int indicator_id FK
    real value
    real raw_value
    int reference_year
    text collected_at
    int is_test_data
  }
  api_cache {
    int id PK
    int municipality_id FK
    int state_code
    text source
    text cache_key
    text endpoint
    text response_json
    text collected_at
    int reference_year
  }
```

- `municipality_indicators` tem `UNIQUE (municipality_id, indicator_id, reference_year)` e FKs com `ON DELETE CASCADE`.
- `is_test_data` marca dados fictícios. **A aplicação não grava nenhum** (os testes automatizados usam fixtures sintéticas só em memória).
- `api_cache` guarda a resposta bruta de cada requisição (`cache_key`, `endpoint`, `response_json`, `collected_at`); inclui a malha.
- Consultas feitas pelo servidor (`server/service.js`): upsert de municípios/indicadores/valores em transação, `SELECT … JOIN` para reconstruir um estado a partir do banco e leitura do cache.
- Esquema criado automaticamente na subida (`server/db.js`).

**Persistência na publicação:** SQLite em disco temporário (Cloud Run, Render free etc.) **perde dados**. Na versão publicada defina `DATABASE_URL` (PostgreSQL) — veja [docs/PUBLICAR.md](docs/PUBLICAR.md).

## 6. Como rodar

Requisitos: **Node.js ≥ 22.13** e git.

```bash
git clone <URL-DO-REPOSITORIO>
cd lupa-territorial
npm install            # opcional no desenvolvimento (so instala o "pg", usado com PostgreSQL)
npm run validate:apis  # confere tabelas/variaveis nas APIs oficiais -> docs/API_VALIDATION.md
npm run collect:fallback   # salva o Plano B real em data/fallback/uf-33
npm start              # http://localhost:3000
npm test               # 21 testes automatizados
```

### Variáveis de ambiente (sem segredos no código)

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3000` | porta HTTP |
| `DATABASE_URL` | vazio | `postgres://…` ativa PostgreSQL; vazio usa SQLite |
| `PGSSL` | (SSL ligado) | `disable` para Postgres sem SSL |
| `SQLITE_FILE` | `data/lupa.sqlite` | arquivo do SQLite local |
| `CACHE_TTL_HOURS` | `24` | validade de uma coleta no banco antes de reconsultar o IBGE |
| `HTTP_TIMEOUT_MS` | `25000` | tempo-limite por requisição às APIs |
| `FALLBACK_DIR` | `data/fallback` | pasta do Plano B |

### Rotas

`GET /api/health` · `GET /api/states` · `GET /api/state/{uf}` (`?refresh=1` força nova coleta; `?forceFallback=1` simula queda da API) · `GET /api/ipeadata`.

## 7. Plano B (obrigatório)

Fluxo no servidor para cada UF:

1. **Banco** com coleta de até `CACHE_TTL_HOURS` → responde `source: "cache"`.
2. **API ao vivo** → grava no banco → `source: "live"`.
3. Se a API falhar: **última coleta real guardada no banco** → `source: "cache-stale"`.
4. Se não houver nada no banco: **JSON real salvo** em `data/fallback/uf-XX/` → `source: "fallback"`.
5. Se nem isso existir: `source: "unavailable"` e a tela mostra *"sem dados"*. **Nunca há valores inventados.**

A interface informa claramente a origem (faixa no topo e no modal "De onde vem?"), por exemplo: *"Fonte principal temporariamente indisponível. Exibindo amostra oficial armazenada localmente (dados coletados em …)"*. O botão **Simular Plano B** força esse caminho. Os JSONs do Plano B são **a UF inteira** (não só o Rio), pois o min-max precisa de todos os municípios; o Rio de Janeiro (3304557) é o município inicial.

## 8. Metodologia

- **Taxas:** água = domicílios com rede geral como forma principal ÷ domicílios totais × 100; esgoto = domicílios na categoria adequada ÷ domicílios totais × 100; alfabetização = pessoas alfabetizadas 15+ ÷ pessoas 15+ × 100.
- **Normalização min-max** entre os municípios da UF: `norm = (valor − mín) / (máx − mín)`; se `máx = mín`, `0,5`.
- **Inversão:** como todos os indicadores do índice são "quanto maior, melhor", `vulnerabilidade = 1 − norm`.
- **Índice:** `Σ (vulnerabilidade_i × peso_i)`, pesos que somam **100%**, editáveis, recálculo em tempo real, botão "Restaurar pesos" (padrão: renda 30, água 25, esgoto 25, alfabetização 20).
- **Dado ausente:** nunca vira zero; os pesos dos indicadores presentes são redistribuídos e a tela avisa.
- **População e domicílios** são indicadores de **contexto** e **não entram** no índice (não se trata "mais gente" como "mais vulnerável").
- **Um único município:** o índice continua válido porque a referência é o **estado inteiro**; a tela mostra a posição (ex.: "34º de 92").
- **Desafio extra – sensibilidade:** compara a configuração A (pesos atuais) com B (editável) e mostra a posição de cada município em cada ranking e se mudou.

## 9. Limitações

- O índice **não é diagnóstico** nem prova **causalidade**; descreve médias municipais, não pessoas, bairros ou desigualdades internas.
- O resultado **depende dos indicadores escolhidos e dos pesos**; a análise de sensibilidade existe para evidenciar isso.
- É **relativo à UF**: o mesmo município pode ter índice diferente se a referência mudar.
- Municípios sem algum indicador têm o índice calculado com os demais (pesos redistribuídos) ou ficam "sem dados" no mapa.
- Não é o **IVS oficial do Ipea**; o Ipeadata só é consultado, e a renda é do IBGE.
- Os dados são do Censo 2022; mudanças posteriores não aparecem.
- Tabelas/variáveis do SIDRA podem mudar; por isso existe `npm run validate:apis`.
- Depende de CDNs (Leaflet, Chart.js, fontes, tiles OSM) para mapa e gráfico; se indisponíveis, as **tabelas alternativas acessíveis** continuam funcionando.
- O adaptador PostgreSQL é pequeno, mas **precisa ser testado no seu banco** (`/api/health` deve responder `db: postgres`).

## 10. Testes automatizados

`npm test` roda 21 testes: normalização min-max (10→30, valor 20 → 0,5, e `máx = mín`), cálculo do índice, validação de pesos (soma 100%), taxas de água, esgoto e alfabetização, inversão/ranking, dado ausente, município único, sensibilidade, interpretação do formato SIDRA, banco (FK/UNIQUE, cache, TTL), Plano B (API fora → JSON salvo → "sem dados") e rotas HTTP. As fixtures dos testes são **sintéticas e só existem nos testes**.

## 11. Estrutura

```
public/        index.html (interface) e calc.js (cálculo puro, compartilhado com os testes)
server/        index.js (HTTP) · service.js (cache/API/Plano B) · ibge.js (APIs) · db.js (SQLite/PostgreSQL)
scripts/       validate-apis.js · collect-fallback.js
data/fallback/ respostas reais das APIs (Plano B)
test/          testes automatizados
docs/          API_VALIDATION.md (gerado) · PUBLICAR.md · prompts/
```

## 12. Uso de IA e prompts

Como a atividade exige o registro dos prompts, eles estão em [`docs/prompts/`](docs/prompts):

1. [`01-prompt-original-da-dupla.md`](docs/prompts/01-prompt-original-da-dupla.md) — prompt principal escrito pela dupla com a especificação do sistema.
2. [`02-prompt-mestre-revisado.md`](docs/prompts/02-prompt-mestre-revisado.md) — versão revisada do prompt, com etapas de validação das APIs, Plano B por UF e checklist.
3. Pedidos feitos ao assistente Claude (Anthropic) para esta versão: *"voce consegue entrar na minha conta do antigravity e fazer um site pra mim com os requisitos que eu vou te passar?"* e *"eu fiz o codigo, o index e tudo. agora so falta publicar na net e no github com essas especificações: link público, código no GitHub e README com fontes, esquema do banco, como rodar, limitações e os prompts usados."*

**Ferramentas de IA:** Claude (Anthropic) foi usado para revisar o prompt e para adicionar ao front-end da dupla o servidor, o banco, o Plano B, os scripts de validação/coleta, os testes e este README. _Dupla: complete aqui quais ferramentas (ex.: Google Antigravity/AI Studio) foram usadas na escrita do `index.html` original e cole os prompts correspondentes._

## 13. Auditoria contra o PDF

Legenda: ✅ feito e coberto por teste ou verificação local · ⏳ depende de internet/publicação (ver seção 2).

| Item | Status |
|---|---|
| Consultas pelo servidor; sem dados pessoais; sem login | ✅ |
| Banco real, 4 tabelas, PK/FK, esquema documentado | ✅ (SQLite testado) |
| Banco persistente na publicação (PostgreSQL) | ⏳ |
| Até 3 municípios, Rio de Janeiro padrão, IBGE Localidades | ✅ (lógica) · ⏳ (dados reais) |
| API real testada, URLs e respostas registradas | ⏳ `npm run validate:apis` |
| Respostas reais salvas e Plano B | ✅ (mecanismo testado) · ⏳ `npm run collect:fallback` |
| População, domicílios, água, esgoto, alfabetização, renda | ✅ (código) · ⏳ (confirmar tabelas) |
| Ipeadata quando disponível | ✅ (consulta e aviso) · ⏳ (verificar séries) |
| Normalização 0–1, pesos editáveis somando 100%, recálculo em tempo real, fórmula, restaurar pesos | ✅ |
| Radar, tabela com unidades, mapa coroplético (malha IBGE + OSM), legenda, "sem dados" | ✅ (código) · ⏳ (conferir com malha real) |
| "De onde vem?" em todos os números | ✅ |
| Fonte, ano e data em todas as telas; loading/erro/vazio | ✅ |
| Análise de sensibilidade | ✅ |
| Acessibilidade e responsividade | ✅ básico · ⏳ revisão manual com leitor de tela |
| Teste unitário da normalização e demais cálculos | ✅ |
| README, execução, limitações, registro de IA | ✅ |
| Link público e repositório GitHub | ⏳ |

## Licença

MIT. Dados: IBGE (Censo 2022) e Ipea, conforme as condições de uso das fontes oficiais.
