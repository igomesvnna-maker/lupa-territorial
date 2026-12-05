PROJETO ACADÊMICO — LUPA TERRITORIAL

Quero que você desenvolva COMPLETAMENTE um sistema web acadêmico chamado Lupa Territorial, seguindo rigorosamente o PDF da atividade que estou fornecendo.

O PDF é a fonte principal dos requisitos. Leia o documento inteiro antes de começar e, principalmente, siga exatamente os requisitos do Sistema 6 — Lupa Territorial e as regras gerais da atividade.

O objetivo é entregar um site FUNCIONAL, responsivo e publicável. Não quero apenas protótipo visual: quero o projeto completo, com frontend, backend, banco de dados, integração real com APIs, plano B offline, cálculos, gráficos, mapa e README.

---

1. SISTEMA ESCOLHIDO

Sistema nº 6:

Lupa Territorial: Índice composto de vulnerabilidade social municipal e desenvolvimento de ferramenta web com dados abertos do IBGE e do Ipeadata

Área:
Vulnerabilidade social e determinantes sociais da saúde.

Objetivo:

Gerar um "retrato social" de municípios combinando indicadores de renda, educação, moradia, saneamento e população, permitindo comparação territorial transparente.

IMPORTANTE:

O sistema NÃO deve diagnosticar pessoas, NÃO deve coletar dados pessoais e NÃO deve fazer afirmações de causalidade.

O índice deve ser apresentado como uma ferramenta de comparação territorial, e não como diagnóstico social ou de saúde.

---

2. LEIA O PDF ANTES DE CODAR

Antes de escrever o código:

1. Leia o PDF completo.
2. Localize todas as regras gerais da atividade.
3. Localize especificamente o Sistema 6.
4. Liste internamente todos os requisitos que precisam ser cumpridos.
5. Não ignore requisitos gerais porque eles não aparecem novamente na descrição do Sistema 6.

Não invente requisitos.

Não substitua uma exigência do PDF por uma solução mais simples sem necessidade.

---

3. STACK

Use uma arquitetura simples, moderna e fácil de executar.

Frontend:

- React
- Vite
- JavaScript ou TypeScript
- CSS responsivo

Backend:

- Node.js
- Express

Visualizações:

- Leaflet para mapa
- OpenStreetMap como camada de mapa
- biblioteca adequada para gráfico Radar

Banco:

- PostgreSQL para a versão publicada, se o ambiente disponibilizar banco persistente.
- Se o ambiente de desenvolvimento não disponibilizar PostgreSQL, usar SQLite durante o desenvolvimento, mas deixar a arquitetura preparada para banco persistente na publicação.

O banco é OBRIGATÓRIO.

Não faça um projeto puramente estático.

O servidor deve realizar as consultas necessárias às APIs e ao banco.

---

4. DADOS E FONTES

As fontes principais devem ser oficiais:

IBGE

Usar:

- API de Localidades do IBGE
- API de Agregados/SIDRA
- API de Malhas do IBGE

Documentação e endpoints oficiais devem ser pesquisados/verificados antes da implementação.

Para os indicadores do Censo 2022, utilizar a API de Agregados/SIDRA no padrão:

https://servicodados.ibge.gov.br/api/v3/agregados/{tabela}/periodos/{periodo}/variaveis/{variavel}?localidades=N6[{codigo}]

IMPORTANTE:

Não invente números de tabela, variáveis ou categorias.

Antes de codar cada indicador:

1. Consulte a documentação oficial.
2. Confirme que a tabela existe.
3. Confirme a variável.
4. Confirme a classificação/categoria necessária.
5. Faça uma requisição real.
6. Verifique a resposta.
7. Registre no README:
   - URL
   - tabela
   - variável
   - classificação/categoria
   - período
   - nível territorial
   - exemplo de resposta.

---

5. INDICADORES DO IBGE

O sistema deve buscar dados do Censo 2022 para:

População

Tabela SIDRA:
9923

Variável:
93 — População residente

Usar o total municipal.

Domicílios

Tabela SIDRA:
9922

Variável:
381 — Domicílios particulares permanentes ocupados

Usar o total municipal.

Abastecimento de água

Tabela SIDRA:
6803

Variável:
381

Usar a categoria correspondente a:

"Possui ligação à rede geral e a utiliza como forma principal"

O sistema deve calcular a proporção em relação ao total de domicílios.

Esgotamento sanitário

Tabela SIDRA:
6805

Variável:
381

Usar a categoria:

"Rede geral, rede pluvial ou fossa ligada à rede"

Calcular a proporção em relação ao total de domicílios.

IMPORTANTE:
Antes de usar definitivamente essas tabelas, valide novamente na documentação/API oficial.

Alfabetização

Tabela SIDRA:
9542

Variável:
950 — Pessoas de 15 anos ou mais de idade

Usar a categoria de alfabetizadas.

Calcular:

taxa de alfabetização =
pessoas alfabetizadas com 15 anos ou mais /
total de pessoas com 15 anos ou mais

× 100

Renda

O PDF solicita renda e vulnerabilidade via Ipeadata quando houver série municipal.

Portanto:

1. Investigue a API OData oficial do Ipeadata.
2. Procure uma série municipal adequada para renda.
3. Verifique se existe série municipal válida e disponível.
4. NÃO invente código de série.
5. Se não houver série municipal adequada, o sistema deve informar claramente na interface que o indicador do Ipeadata não está disponível.

Existe também uma consulta já testada para renda no IBGE/SIDRA:

Tabela 10295
Variável 13431
"Rendimento nominal médio mensal domiciliar per capita"

Pode ser usada como indicador complementar de renda SOMENTE se isso for compatível com o PDF e se a API for validada novamente.

Se for usada, documente claramente no README que se trata de um indicador do IBGE/Censo 2022 e não do Ipeadata.

---

6. IPEADATA / IVS

Investigue a API oficial:

https://ipeadata.gov.br/api/

Procure especificamente:

- renda municipal;
- Índice de Vulnerabilidade Social municipal.

Não invente uma série.

Se o IVS municipal não estiver disponível de forma adequada para o período utilizado:

- não invente valores;
- não coloque números falsos;
- mostre na interface "Não disponível para este município/período";
- explique isso no README.

O índice composto desenvolvido pelo próprio sistema NÃO deve ser chamado de "IVS oficial do Ipea".

Use nomes como:

Índice Lupa Territorial

ou

Índice composto de vulnerabilidade territorial

---

7. MUNICÍPIOS

O usuário deve poder selecionar até 3 municípios, conforme especificado no PDF.

Usar a API de Localidades do IBGE para buscar municípios.

O Rio de Janeiro deve aparecer como município inicial/padrão.

Código IBGE do município do Rio de Janeiro:

3304557

Porém, não limite o sistema permanentemente ao Rio.

O usuário deve conseguir escolher outros municípios.

Sugestão de experiência:

- Rio de Janeiro pré-selecionado;
- possibilidade de adicionar até mais 2 municípios;
- impedir seleção de mais de 3;
- permitir remover município;
- permitir trocar município.

---

8. BANCO DE DADOS — OBRIGATÓRIO

Criar banco de dados REAL.

O PDF exige pelo menos 3 tabelas relacionadas com PK/FK.

Crie uma estrutura coerente.

Sugestão:

municipalities

- id
- ibge_code
- name
- state
- state_code
- created_at

indicators

- id
- name
- slug
- description
- unit
- source
- table_code
- variable_code
- reference_year

municipality_indicators

- id
- municipality_id FK
- indicator_id FK
- value
- raw_value
- reference_year
- collected_at
- is_test_data

api_cache

- id
- municipality_id FK
- source
- endpoint
- response_json
- collected_at
- reference_year

Você pode ajustar o esquema se encontrar uma arquitetura melhor, mas deve manter pelo menos 3 tabelas relacionadas e explicar o esquema no README.

O banco deve guardar apenas dados públicos e agregados.

NUNCA armazenar dados pessoais.

---

9. PLANO B — OBRIGATÓRIO

A atividade exige que o sistema funcione mesmo se a API estiver indisponível.

Para cada fonte/API utilizada:

1. Fazer uma requisição real.
2. Salvar uma resposta real como JSON.
3. Colocar esses arquivos em uma pasta como:

/data/fallback/

Exemplo:

/data/fallback/rio-populacao.json
/data/fallback/rio-domicilios.json
/data/fallback/rio-agua.json
/data/fallback/rio-esgoto.json
/data/fallback/rio-alfabetizacao.json
/data/fallback/rio-renda.json

O backend deve tentar primeiro a API.

Se a API falhar:

API
↓
erro
↓
JSON de fallback
↓
sistema continua funcionando

A interface deve informar claramente quando estiver utilizando o plano B.

Exemplo:

"Fonte principal temporariamente indisponível. Exibindo amostra oficial armazenada localmente."

Não usar dados fictícios como substituição dos dados reais na entrega.

---

10. DADOS DE TESTE

Dados fictícios podem existir apenas para desenvolvimento.

Se existirem:

- devem ter uma coluna indicando que são dados de teste;
- devem ser claramente identificados;
- nenhuma tela pode apresentar dados fictícios como se fossem reais.

Na versão final, priorizar:

API real

ou

amostra real do plano B.

---

11. CÁLCULO DOS INDICADORES

Os indicadores devem ser transformados em valores comparáveis.

Indicadores de proporção:

Água:

domicílios com abastecimento pela rede geral como principal forma /
domicílios totais

Esgoto:

domicílios na categoria selecionada /
domicílios totais

Alfabetização:

alfabetizados 15+ /
total de pessoas 15+

Apresentar essas taxas também em porcentagem para o usuário.

---

12. ÍNDICE COMPOSTO

Implementar o índice descrito no PDF.

A normalização deve ser de 0 a 1 utilizando min-max entre os municípios do estado.

Fórmula:

normalizado =
(valor - mínimo) /
(máximo - mínimo)

Para indicadores em que valor maior representa MELHOR condição:

vulnerabilidade_normalizada =
1 - normalizado

Isso deve ser aplicado de maneira coerente para que:

índice maior = maior vulnerabilidade territorial.

IMPORTANTE:

Não tratar população simplesmente como "quanto maior, mais vulnerável".

População deve ser apresentada como indicador contextual, a menos que exista uma justificativa metodológica clara para sua inclusão no índice.

Dê preferência a indicadores de condição social para o índice:

- renda;
- água;
- esgoto;
- alfabetização;
- eventualmente outros indicadores de condição social se o PDF permitir e a fonte for validada.

População e número de domicílios podem aparecer no retrato territorial sem necessariamente entrarem na fórmula de vulnerabilidade.

---

13. PESOS EDITÁVEIS

Os pesos devem aparecer na interface.

Exemplo inicial:

Renda: 25%
Água: 20%
Esgoto: 20%
Alfabetização: 20%
Outro indicador social válido: 15%

Porém, os pesos finais devem ser definidos de maneira coerente com os indicadores realmente disponíveis.

Os pesos devem somar 100%.

O usuário deve conseguir alterá-los.

O índice precisa recalcular EM TEMPO REAL.

Adicionar botão:

Restaurar pesos

Mostrar a fórmula utilizada.

Exemplo:

Índice =
(renda × peso)
+
(água × peso)
+
(esgoto × peso)
+
(alfabetização × peso)

---

14. CASO DE APENAS UM MUNICÍPIO

ATENÇÃO:

A normalização min-max não funciona adequadamente quando existe somente um município.

Portanto, não produzir um índice artificialmente normalizado como 0 ou 1.

Se o usuário selecionar apenas um município:

- mostrar os indicadores normalmente;
- mostrar aviso de que o índice comparativo necessita de referência;
- solicitar pelo menos 2 municípios para comparação;

OU usar a referência estadual, se os dados estaduais necessários estiverem disponíveis.

Como o PDF especifica normalização em relação aos municípios do estado, a implementação deve buscar uma solução coerente com isso.

---

15. MAPA COROPLÉTICO

Implementar mapa usando:

- Leaflet
- OpenStreetMap
- malhas oficiais do IBGE.

O mapa deve mostrar os municípios do estado por faixa de índice.

Para o estado do Rio de Janeiro:

- carregar a malha oficial do IBGE;
- associar cada município ao índice;
- colorir os municípios de acordo com a vulnerabilidade.

Não inventar geometrias.

Usar dados oficiais de malha do IBGE.

Adicionar legenda.

Se um município não possuir dados suficientes:

- não atribuir valor inventado;
- mostrar como "sem dados".

---

16. GRÁFICO RADAR

Implementar gráfico radar comparando os municípios selecionados.

Indicadores apresentados devem ser normalizados para permitir comparação.

O radar deve atualizar automaticamente quando:

- município mudar;
- dados mudarem;
- pesos mudarem, se aplicável.

---

17. TABELA COMPARATIVA

Criar tabela mostrando:

- município;
- população;
- domicílios;
- abastecimento de água;
- esgotamento;
- alfabetização;
- renda;
- índice composto;
- ano de referência.

Mostrar unidade de cada indicador.

Exemplo:

População → pessoas

Domicílios → domicílios

Água → %

Esgoto → %

Alfabetização → %

Renda → R$

Índice → 0–1

---

18. "DE ONDE VEM?"

ESTE REQUISITO É MUITO IMPORTANTE.

Cada número apresentado deve ter um botão ou mecanismo chamado:

De onde vem?

Ao clicar, abrir um pequeno painel/modal contendo:

- fonte;
- tabela;
- variável;
- classificação/categoria, quando aplicável;
- ano;
- município;
- URL da API;
- data da coleta.

Exemplo:

Fonte: IBGE / SIDRA
Tabela: 9923
Variável: 93
Ano: 2022
Município: Rio de Janeiro
URL: [endpoint utilizado]

Isso deve funcionar para todos os indicadores.

---

19. TELAS

Criar pelo menos:

Tela 1 — Início

Explicação curta do projeto.

Título:

Lupa Territorial

Subtítulo:

Retrato social e índice de vulnerabilidade territorial

Botão:

Começar análise

Mostrar fonte e data.

---

Tela 2 — Seleção de municípios

Permitir selecionar até 3 municípios.

Mostrar:

- nome;
- UF;
- código IBGE.

Rio de Janeiro deve vir inicialmente selecionado.

---

Tela 3 — Comparação

Mostrar:

- cards dos municípios;
- tabela comparativa;
- gráfico radar;
- ano de referência;
- botões "De onde vem?".

---

Tela 4 — Índice

Mostrar:

- índice de cada município;
- indicadores normalizados;
- pesos;
- controles para editar pesos;
- fórmula;
- botão "Restaurar pesos";
- explicação metodológica.

O índice deve recalcular imediatamente.

---

Tela 5 — Mapa

Mapa coroplético do estado.

Mostrar:

- legenda;
- município;
- índice;
- tooltip;
- opção de visualizar informações do município.

---

Tela 6 — Metodologia / Fontes

Explicar:

- objetivo;
- fontes;
- indicadores;
- fórmulas;
- normalização;
- pesos;
- limitações;
- diferença entre o índice do projeto e índices oficiais;
- data da coleta.

---

20. ANÁLISE DE SENSIBILIDADE — DESAFIO EXTRA

Implementar o desafio extra pedido pelo PDF.

Permitir alterar os pesos e mostrar se o ranking dos municípios muda.

Exemplo:

Configuração A:
Renda 25%
Água 20%
Esgoto 20%
Alfabetização 20%
Outro 15%

Depois:

Configuração B:
Renda 40%
Água 15%
Esgoto 15%
Alfabetização 20%
Outro 10%

Mostrar:

- ranking original;
- ranking após alteração;
- posição de cada município;
- se houve mudança.

Adicionar uma pequena explicação:

"Alterações nos pesos podem modificar a posição relativa dos municípios. Isso demonstra que o índice depende de escolhas metodológicas."

---

21. ACESSIBILIDADE

O PDF exige interface acessível.

Implementar:

- HTML semântico;
- labels nos controles;
- navegação por teclado;
- foco visível;
- contraste adequado;
- textos alternativos;
- botões reais;
- aria-label quando necessário;
- não depender somente de cor para transmitir informação;
- layout responsivo.

---

22. RESPONSIVIDADE

Priorizar mobile-first.

O site deve funcionar bem em:

- celular;
- tablet;
- desktop.

Testar especialmente:

- seleção de municípios;
- tabela;
- gráfico;
- mapa;
- controles de peso.

---

23. ESTADOS DA INTERFACE

Todas as consultas devem possuir:

Loading

Exemplo:

"Buscando dados do IBGE..."

Erro

Exemplo:

"Não foi possível obter os dados da API."

Oferecer fallback automaticamente.

Sem dados

Exemplo:

"Não há dados disponíveis para este indicador neste município/período."

---

24. FONTES E DATA

Toda tela deve informar:

- fonte dos dados;
- ano de referência;
- data de atualização/coleta.

Não apresentar números sem contexto.

---

25. DESIGN

Quero uma aparência profissional, acadêmica e limpa.

Evitar aparência de template genérico de IA.

Visual:

- moderno;
- institucional;
- boa hierarquia visual;
- bastante espaço;
- cards;
- gráficos claros;
- cores coerentes;
- acessível.

Não exagerar em animações.

O conteúdo e os dados devem ser o foco.

---

26. SEGURANÇA

Não colocar:

- senhas;
- tokens;
- chaves secretas;
- credenciais;

no código.

As APIs utilizadas devem ser públicas e, quando necessário, configuradas por variáveis de ambiente.

Não coletar dados pessoais.

Não criar login.

Não criar cadastro de usuários.

---

27. TESTES

Criar testes automatizados para pelo menos:

1. normalização min-max;
2. cálculo do índice;
3. validação dos pesos somando 100%;
4. cálculo das taxas de água;
5. cálculo das taxas de esgoto;
6. cálculo da taxa de alfabetização.

Criar casos pequenos e fáceis de conferir.

Exemplo de normalização:

mínimo = 10
máximo = 30
valor = 20

resultado esperado = 0,5

---

28. README

Criar README.md completo.

Deve conter:

Nome do projeto

Lupa Territorial

Objetivo

Explicação do sistema.

Tecnologias

Frontend, backend, banco, mapas e gráficos.

Fontes

IBGE Localidades
IBGE SIDRA/Agregados
IBGE Malhas
Ipeadata, quando utilizado

APIs

Para cada API:

- URL;
- endpoint;
- parâmetros;
- tabela;
- variável;
- período;
- exemplo.

Banco

Explicar as tabelas.

Mostrar PK/FK.

Pode incluir diagrama em Mermaid.

Como executar

Comandos exatos.

Exemplo:

npm install

npm run dev

etc.

Variáveis de ambiente

Explicar quais são necessárias.

NUNCA colocar segredo real.

Plano B

Explicar os JSONs de fallback.

Metodologia

Explicar:

- indicadores;
- porcentagens;
- normalização;
- pesos;
- índice.

Limitações

Explicar que:

- o índice não é diagnóstico;
- não demonstra causalidade;
- depende dos indicadores e pesos;
- ausência de dados pode limitar comparações;
- o IVS oficial do Ipea não deve ser confundido com o índice criado pelo projeto.

Uso de IA

Como o PDF solicita o registro dos prompts utilizados, incluir uma seção documentando que ferramentas de IA foram utilizadas no desenvolvimento e registrar o prompt principal utilizado.

---

29. README — LINKS DAS FONTES

Adicionar links clicáveis para as páginas oficiais das fontes.

Priorizar:

IBGE
SIDRA
IBGE Localidades
IBGE Malhas
Ipeadata

Não usar blogs ou sites de terceiros como fonte principal quando houver fonte oficial.

---

30. PUBLICAÇÃO

Preparar o projeto para publicação.

Se o ambiente permitir:

- frontend publicado;
- backend publicado;
- banco persistente;
- URLs funcionando.

Não considerar o projeto concluído apenas porque funciona em localhost.

Se alguma limitação do ambiente impedir publicação, deixar o projeto pronto para deploy e documentar exatamente o que falta.

---

31. BANCO NA PUBLICAÇÃO

ATENÇÃO:

O PDF alerta que SQLite pode perder dados em determinados ambientes de hospedagem com disco temporário.

Portanto:

- usar banco persistente na versão publicada;
- PostgreSQL, Firestore ou outro banco persistente adequado;
- documentar a configuração.

Não depender de um SQLite temporário para a versão final publicada.

---

32. NÃO FAZER

Não:

- inventar dados;
- inventar APIs;
- inventar códigos de tabela;
- inventar séries do Ipeadata;
- inventar valores de IVS;
- coletar dados pessoais;
- colocar API key falsa;
- chamar o índice de IVS oficial;
- afirmar causalidade;
- criar dados por bairro;
- criar previsões;
- colocar dados fictícios como reais;
- ignorar o plano B;
- ignorar o banco;
- fazer apenas um frontend estático.

---

33. ORDEM DE EXECUÇÃO

Siga esta ordem:

Fase 1

Ler e analisar o PDF.

Fase 2

Validar as APIs oficiais.

Fase 3

Testar as requisições reais.

Fase 4

Salvar respostas reais para fallback.

Fase 5

Criar banco de dados.

Fase 6

Criar backend.

Fase 7

Criar integração das APIs.

Fase 8

Criar cálculo dos indicadores.

Fase 9

Criar normalização e índice.

Fase 10

Criar frontend.

Fase 11

Criar gráfico radar.

Fase 12

Criar mapa coroplético.

Fase 13

Criar análise de sensibilidade.

Fase 14

Implementar loading, erro e estados vazios.

Fase 15

Implementar acessibilidade e responsividade.

Fase 16

Criar testes.

Fase 17

Criar README.

Fase 18

Executar auditoria final contra o PDF.

---

34. AUDITORIA FINAL OBRIGATÓRIA

Antes de considerar o projeto pronto, faça uma checklist comparando o projeto inteiro com o PDF.

Crie no README ou em um arquivo interno uma checklist:

[ ] API real testada
[ ] URLs registradas
[ ] respostas reais salvas
[ ] plano B funcionando
[ ] banco real
[ ] pelo menos 3 tabelas relacionadas
[ ] PK/FK
[ ] consultas pelo servidor
[ ] sem dados pessoais
[ ] até 3 municípios
[ ] IBGE Localidades
[ ] SIDRA
[ ] Ipeadata quando disponível
[ ] população
[ ] domicílios
[ ] água
[ ] esgoto
[ ] alfabetização
[ ] renda
[ ] normalização 0–1
[ ] pesos editáveis
[ ] pesos somam 100%
[ ] recalculação em tempo real
[ ] fórmula visível
[ ] restaurar pesos
[ ] radar
[ ] tabela comparativa
[ ] mapa coroplético
[ ] malha IBGE
[ ] botão "De onde vem?"
[ ] fonte em todas as telas
[ ] ano em todas as telas
[ ] loading
[ ] erro
[ ] estado vazio
[ ] acessibilidade
[ ] responsividade
[ ] análise de sensibilidade
[ ] teste unitário da normalização
[ ] README
[ ] instruções de execução
[ ] limitações
[ ] registro de uso de IA

Se algum item estiver faltando, CORRIJA antes de considerar o projeto finalizado.

---

35. REGRA MAIS IMPORTANTE

Não pare em um mockup.

Quero um sistema funcional de ponta a ponta:

USUÁRIO
↓
REACT
↓
NODE/EXPRESS
↓
API IBGE/IPEADATA
↓
BANCO
↓
CÁLCULOS
↓
REACT
↓
GRÁFICOS/MAPA

Com fallback:

API
↓
falha
↓
JSON real salvo
↓
sistema continua funcionando.

Faça o máximo possível autonomamente.

Quando encontrar uma informação que precise ser verificada, consulte a documentação oficial em vez de inventar.

Quando uma API não fornecer determinado dado, trate isso explicitamente na interface e no README.

Ao final, deixe o projeto executável, organizado e pronto para publicação.