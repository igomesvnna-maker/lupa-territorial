# PROMPT MESTRE — Lupa Territorial (Antigravity)

> Como usar: anexe o PDF da atividade ao projeto do Antigravity, cole este prompt no Agent Manager e **revise o plano antes de aprovar qualquer comando**. Peça para o agente trabalhar fase por fase e fazer commits pequenos.

---

## 0. Contexto e regra de ouro

Você vai construir o sistema **nº 6 — Lupa Territorial** da atividade "Programação Web – Sistemas de Saúde com APIs Abertas" (PDF anexo; regras gerais nas páginas 3–4, Sistema 6 nas páginas 17–18).

**Leia o PDF inteiro antes de codar.** Em seguida, liste os requisitos num arquivo `docs/REQUISITOS.md`.

**Regra de ouro:** nada de dados, tabelas, variáveis, categorias ou séries inventados. Todo número de tabela SIDRA, variável, categoria e código Ipeadata citado neste prompt é apenas um **ponto de partida NÃO verificado**. Você deve confirmá-lo na API real antes de usá-lo. Se algo não bater, pare, me mostre a divergência e proponha a correção. Se um indicador não existir, mostre "Não disponível" na tela; nunca preencha com valor fictício.

O sistema é uma **ferramenta de comparação territorial**. Não diagnostica pessoas, não coleta dado pessoal, não afirma causalidade. Em **toda tela**, mostre: "Ferramenta de comparação territorial. Não substitui atendimento de saúde nem é diagnóstico."

---

## 1. Stack

- Frontend: React + Vite (JS ou TS), CSS responsivo, mobile-first, pt-BR.
- Backend: Node.js + Express. **O servidor** faz as chamadas às APIs e ao banco (evita CORS e é exigência do PDF).
- Mapa: Leaflet + OpenStreetMap. Gráfico radar: Recharts ou Chart.js.
- Banco **obrigatório**: SQLite no desenvolvimento; **PostgreSQL persistente na publicação** (ex.: Cloud SQL, Neon ou Supabase). Camada de acesso única, trocável por variável de ambiente `DATABASE_URL`. SQLite em disco temporário (Cloud Run) perde dados, então não use SQLite na versão publicada.
- Sem login, sem cadastro, sem segredos no código. Configuração via `.env` (com `.env.example`).

---

## 2. Fase de validação das APIs (ANTES de qualquer tela)

Para **cada** indicador, execute e registre em `docs/APIS.md`: URL final, tabela, variável, classificação/categoria (id e nome), período, nível territorial e um trecho real da resposta.

1. **IBGE Localidades** — municípios e UFs. Confirmar que o Rio de Janeiro é `3304557` (UF 33).
2. **IBGE Agregados/SIDRA** (`https://servicodados.ibge.gov.br/api/v3/agregados/{tabela}/...`). Para cada tabela abaixo, consulte primeiro `/agregados/{tabela}/metadados` e confirme título, variáveis, classificações e períodos:

| Indicador | Tabela (a verificar) | Variável (a verificar) | Categoria desejada |
|---|---|---|---|
| População residente | 9923 | 93 | total municipal |
| Domicílios particulares permanentes ocupados | 9922 | 381 | total municipal |
| Água | 6803 | 381 | "Possui ligação à rede geral e a utiliza como forma principal" |
| Esgoto | 6805 | 381 | "Rede geral, rede pluvial ou fossa ligada à rede" |
| Alfabetização (15+) | 9542 | 950 | alfabetizadas e total |
| Renda (complementar IBGE) | 10295 | 13431 | rendimento nominal médio mensal domiciliar per capita |

   - Se um número de tabela/variável não corresponder ao descrito, **procure a correta nos metadados**, mostre-me e só então use.
   - Para os cálculos de proporção, é preciso o **total** na mesma tabela (ou o denominador de outra tabela validada). Confirme que numerador e denominador têm o mesmo universo (ex.: domicílios particulares permanentes ocupados).
   - Teste também a consulta **para todos os municípios do estado de uma vez** (por exemplo `localidades=N6[N3[33]]`; confirme a sintaxe na documentação). Isso é necessário para a normalização min-max.
3. **IBGE Malhas** (API v3): malha dos municípios do RJ em GeoJSON. Confirme parâmetros (`intrarregiao=municipio`, formato, qualidade) e como o código do município aparece nas propriedades. Use só geometria oficial.
4. **Ipeadata** (`https://ipeadata.gov.br/api/`, OData): procure séries **municipais** de renda e de IVS (consulte `Metadados` filtrando por nível territorial "Municípios"). Se não houver série municipal válida para o período, mostre "Não disponível para este município/período" e explique no README. O índice do projeto **nunca** pode ser chamado de "IVS oficial do Ipea"; use "Índice Lupa Territorial".

Se alguma API estiver inacessível no seu ambiente, **pare e me avise**; não simule resposta.

---

## 3. Plano B (obrigatório)

- Salve respostas **reais** em `data/fallback/` (JSON), uma por fonte/indicador. Para o Rio: `rio-populacao.json`, `rio-domicilios.json`, `rio-agua.json`, `rio-esgoto.json`, `rio-alfabetizacao.json`, `rio-renda.json`.
- **Importante:** como o índice usa min-max entre os municípios do estado, o plano B também precisa de uma amostra real **de todos os municípios do RJ** por indicador e da malha do estado (`data/fallback/rj-*.json`). Sem isso, o índice não funciona offline.
- Crie o script `npm run collect:fallback` que baixa e grava esses arquivos, para eu poder regenerá-los.
- Fluxo no servidor: **banco/cache → API → (erro) → JSON de fallback**. A interface mostra o aviso: "Fonte principal temporariamente indisponível. Exibindo amostra oficial armazenada localmente (coletada em DD/MM/AAAA)."
- Teste o plano B desligando a rede (ou apontando a URL base para um endereço inválido) e comprove que o sistema segue funcionando.

---

## 4. Banco de dados

Mínimo de 3 tabelas relacionadas, com PK e FK, documentadas no README com diagrama Mermaid:

- `municipalities` (id, ibge_code único, name, state, state_code, created_at)
- `indicators` (id, slug único, name, description, unit, source, table_code, variable_code, classification, reference_year)
- `municipality_indicators` (id, municipality_id FK, indicator_id FK, value, raw_value, reference_year, collected_at, is_test_data, **UNIQUE** (municipality_id, indicator_id, reference_year))
- `api_cache` (id, municipality_id FK nulo, source, endpoint, response_json, collected_at, reference_year, from_fallback)

Só dados públicos e agregados. Nunca dados pessoais. Dados de teste, se existirem, ficam com `is_test_data = true` e aparecem com o aviso "Dados de teste, não são reais" em toda tela que os usar. Na entrega, nenhum dado de teste.

---

## 5. Cálculos

- Água % = domicílios com rede geral como forma principal ÷ total de domicílios × 100.
- Esgoto % = domicílios na categoria validada ÷ total de domicílios × 100.
- Alfabetização % = pessoas alfabetizadas 15+ ÷ total de pessoas 15+ × 100.
- População e domicílios são **indicadores de contexto**: aparecem no retrato e na tabela, mas **não entram no índice**.
- Normalização min-max **entre todos os municípios do estado**: `norm = (v − mín) / (máx − mín)`. Trate `máx = mín` (divisão por zero) e valores ausentes (não entram no cálculo e a UI avisa).
- Todos os indicadores do índice (renda, água, esgoto, alfabetização) são "maior = melhor". Logo: `vulnerabilidade = 1 − norm`. **Índice maior = maior vulnerabilidade territorial.**
- Índice = Σ (vulnerabilidade_i × peso_i), com pesos somando 100%. Se um indicador estiver indisponível, redistribua ou bloqueie o cálculo de forma explícita e visível; nunca assuma zero.
- Como a referência são todos os municípios do estado, **o índice funciona mesmo com 1 município selecionado**. Mostre a posição dele no estado (ex.: "34º de 92"). Não use 0 ou 1 artificiais.
- Pesos iniciais sugeridos (ajuste aos indicadores realmente disponíveis): renda 30%, água 25%, esgoto 25%, alfabetização 20%.
- Lógica de cálculo em módulo puro (`/shared` ou `/server/lib`), sem dependência de UI, para ser testável e reutilizada no frontend (recalcular em tempo real sem nova chamada ao servidor).

---

## 6. Telas

Todas com **fonte, ano de referência, data da coleta**, estados de carregamento ("Buscando dados do IBGE..."), erro (com fallback automático) e vazio ("Não há dados disponíveis para este indicador neste município/período").

1. **Início:** título "Lupa Territorial", subtítulo "Retrato social e índice de vulnerabilidade territorial", resumo curto, botão "Começar análise".
2. **Seleção:** busca de municípios (Localidades), até 3, Rio de Janeiro pré-selecionado, adicionar/remover/trocar, bloqueio do 4º. Mostrar nome, UF e código IBGE.
3. **Comparação:** cards, tabela (município, população, domicílios, água %, esgoto %, alfabetização %, renda R$, índice 0–1, ano, com unidade em cada coluna) e radar com indicadores normalizados.
4. **Índice:** índice por município, indicadores normalizados, sliders/inputs de peso com validação de soma 100%, fórmula visível com os pesos atuais, botão "Restaurar pesos", explicação metodológica. Recalcula na hora.
5. **Mapa:** coroplético do estado (Leaflet + OSM + malha IBGE), legenda por faixas, tooltip, painel com info do município, "sem dados" em cinza hachurado.
6. **Metodologia/Fontes:** objetivo, fontes, indicadores, fórmulas, normalização, pesos, limitações, diferença para índices oficiais, data de coleta.

**"De onde vem?"** em **todo** número (cards, tabela, radar, índice, mapa): botão real que abre modal com fonte, tabela, variável, classificação, ano, município, URL da API e data da coleta, indicando se veio da API ou do plano B.

**Desafio extra — sensibilidade:** comparar configuração A (pesos atuais) com B (editável; ex.: renda 40/água 15/esgoto 15/alfabetização 30). Mostrar ranking A, ranking B, posição de cada município e se mudou, com o texto: "Alterações nos pesos podem modificar a posição relativa dos municípios. Isso demonstra que o índice depende de escolhas metodológicas."

---

## 7. Acessibilidade, responsividade, design

- HTML semântico, `label` em controles, foco visível, navegação por teclado (inclusive modal com foco preso e `Esc`), contraste AA, texto alternativo, `aria-label` quando necessário, **não depender só de cor** (padrões/rótulos no mapa e radar; tabela alternativa ao radar).
- Mobile-first; testar seleção, tabela (rolagem horizontal ou cartões), radar, mapa e pesos em celular, tablet e desktop.
- Visual institucional e limpo, bom espaçamento, poucas animações, sem cara de template genérico. Dados em primeiro plano.

---

## 8. Testes (Vitest ou Jest)

Casos pequenos e conferíveis:
1. normalização: mín 10, máx 30, valor 20 → 0,5 (e caso máx = mín);
2. cálculo do índice com pesos conhecidos;
3. validação de pesos (soma 100%, rejeita ≠ 100);
4. taxa de água; 5. taxa de esgoto; 6. taxa de alfabetização;
7. inversão (1 − norm) e ordenação do ranking;
8. fallback: API falha → usa JSON local e marca `from_fallback`.

---

## 9. README.md (completo)

Objetivo; tecnologias; **nível de cada fonte** (A: IBGE e Ipeadata); para cada API: URL, endpoint, parâmetros, tabela, variável, classificação, período e exemplo de resposta; esquema do banco com PK/FK (Mermaid); como executar (comandos exatos); variáveis de ambiente (sem segredos); plano B; metodologia; limitações (não é diagnóstico, não prova causalidade, depende de indicadores e pesos, dados ausentes limitam a comparação, não confundir com o IVS do Ipea); links oficiais (IBGE, SIDRA, Localidades, Malhas, Ipeadata); **registro de uso de IA** com este prompt; **checklist final**; instruções de deploy.

---

## 10. Publicação

Prepare deploy (frontend + backend + PostgreSQL persistente). Documente passo a passo (ex.: Cloud Run + Cloud SQL, ou Render/Railway + Neon). Se não conseguir publicar, deixe pronto e liste exatamente o que falta. Não considere concluído só porque roda em localhost.

---

## 11. Ordem de execução

1. Ler o PDF e gerar `docs/REQUISITOS.md` → **me mostrar**.
2. Validar as APIs e gerar `docs/APIS.md` → **me mostrar as tabelas/variáveis confirmadas antes de seguir**.
3. Coletar e salvar fallback real.
4. Banco + backend + integração + cache + plano B.
5. Módulo de cálculo + testes (verdes).
6. Frontend: seleção → comparação → índice/pesos → radar → mapa → sensibilidade.
7. Estados de loading/erro/vazio, acessibilidade, responsividade.
8. README, deploy e **auditoria final** contra o PDF.

## 12. Checklist final (marque cada item com evidência; corrija o que faltar)

[ ] APIs reais testadas e URLs registradas  [ ] respostas reais salvas  [ ] plano B funcionando e testado offline
[ ] banco real, ≥3 tabelas, PK/FK, consultas pelo servidor, banco persistente na publicação  [ ] sem dados pessoais
[ ] até 3 municípios, Rio padrão  [ ] Localidades, SIDRA, Malhas; Ipeadata ou aviso de indisponibilidade
[ ] população, domicílios, água, esgoto, alfabetização, renda  [ ] normalização 0–1  [ ] pesos editáveis somando 100%
[ ] recálculo em tempo real, fórmula visível, restaurar pesos  [ ] radar  [ ] tabela com unidades  [ ] mapa coroplético com malha IBGE
[ ] "De onde vem?" em todos os números  [ ] fonte, ano e data em todas as telas  [ ] loading/erro/vazio
[ ] acessibilidade  [ ] responsividade  [ ] sensibilidade  [ ] testes (incluindo normalização)
[ ] README completo, limitações, registro de IA, instruções de execução e deploy  [ ] aviso "não substitui atendimento de saúde" em toda tela

**Não faça:** inventar dados/tabelas/séries/IVS; coletar dados pessoais; chamar o índice de "IVS oficial"; afirmar causalidade; dados por bairro; previsões; dados fictícios como reais; ignorar plano B ou banco; entregar só frontend estático.
