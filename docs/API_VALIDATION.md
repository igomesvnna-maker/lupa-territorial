# Validação das APIs oficiais

Gerado em 2026-12-05T21:59:18.576Z por `npm run validate:apis`. Município de exemplo: Rio de Janeiro (3304557). Período: 2022. Nível territorial: N6 (município).


## População residente (`populacao`)
- Metadados: https://servicodados.ibge.gov.br/api/v3/agregados/4714/metadados
- Tabela 4714: **População Residente, Área territorial e Densidade demográfica**
- Níveis territoriais: N1, N2, N6, N3
- Variável 93: **População residente** (unidade: Pessoas)
- URL de dados (Rio): https://servicodados.ibge.gov.br/api/v3/agregados/4714/periodos/2022/variaveis/93?localidades=N6[3304557]
- Exemplo de resposta real:
```json
[
  {
    "id": "93",
    "variavel": "População residente",
    "unidade": "Pessoas",
    "resultados": [
      {
        "classificacoes": [],
        "series": [
          {
            "localidade": {
              "id": "3304557",
              "nivel": {
                "id": "N6",
                "nome": "Município"
              },
              "nome": "Rio de Janeiro (RJ)"
            },
            "serie": {
              "2022": "6211223"
            }
          }
        ]
      }
    ]
  }
]
```

## Abastecimento de água por rede geral (`agua`)
- Metadados: https://servicodados.ibge.gov.br/api/v3/agregados/6803/metadados
- Tabela 6803: **Domicílios particulares permanentes ocupados, por existência de ligação à rede geral de distribuição de água e principal forma de abastecimento de água**
- Níveis territoriais: N1, N2, N6, N3
- Variável 381: **Domicílios particulares permanentes ocupados** (unidade: Unidades)
- Classificação 1821: **Existência de ligação à rede geral de distribuição de água e principal forma de abastecimento de água**
- Categoria alvo 72144: **Possui ligação à rede geral e a utiliza como forma principal** | Total 72129: **Total**
- URL de dados (Rio): https://servicodados.ibge.gov.br/api/v3/agregados/6803/periodos/2022/variaveis/381?localidades=N6[3304557]&classificacao=1821[72129,72144]
- Exemplo de resposta real:
```json
[
  {
    "id": "381",
    "variavel": "Domicílios particulares permanentes ocupados",
    "unidade": "Unidades",
    "resultados": [
      {
        "classificacoes": [
          {
            "id": "1821",
            "nome": "Existência de ligação à rede geral de distribuição de água e principal forma de abastecimento de água",
            "categoria": {
              "72129": "Total"
            }
          }
        ],
        "series": [
          {
            "localidade": {
              "id": "3304557",
              "nivel": {
                "id": "N6",
                "nome": "Município"
              },
              "nome": "Rio de Janeiro (RJ)"
            },
            "serie": {
              "2022": "2436971"
            }
          }
        ]
      },
      {
        "classificacoes": [
          {
            "id": "1821",
            "nome": "Existência de ligação à rede geral de distribuição de água e principal forma de abastecimento de água",
            "categoria": {
              "72144": "Possui ligação à rede geral e a utiliza como forma principal"
            }
          }
        ],
        "series": [
          {
            "localidade": {
              "id": "3304557",
              "nivel": {
                "id": "N6",
                "nome": "Município"
              },
              "nome": "Rio de Janeiro (RJ)"
            },
            "serie": {
              "2022": "2396945"
            }
          }
        ]
      }
    ]
  }
]
```

## Esgotamento sanitário adequado (`esgoto`)
- Metadados: https://servicodados.ibge.gov.br/api/v3/agregados/6805/metadados
- Tabela 6805: **Domicílios particulares permanentes ocupados, por tipo de esgotamento sanitário**
- Níveis territoriais: N1, N2, N6, N3
- Variável 381: **Domicílios particulares permanentes ocupados** (unidade: Unidades)
- Classificação 11558: **Tipo de esgotamento sanitário**
- Categoria alvo 46290: **Rede geral, rede pluvial ou fossa ligada à rede** | Total 46292: **Total**
- URL de dados (Rio): https://servicodados.ibge.gov.br/api/v3/agregados/6805/periodos/2022/variaveis/381?localidades=N6[3304557]&classificacao=11558[46292,46290]
- Exemplo de resposta real:
```json
[
  {
    "id": "381",
    "variavel": "Domicílios particulares permanentes ocupados",
    "unidade": "Unidades",
    "resultados": [
      {
        "classificacoes": [
          {
            "id": "11558",
            "nome": "Tipo de esgotamento sanitário",
            "categoria": {
              "46292": "Total"
            }
          }
        ],
        "series": [
          {
            "localidade": {
              "id": "3304557",
              "nivel": {
                "id": "N6",
                "nome": "Município"
              },
              "nome": "Rio de Janeiro (RJ)"
            },
            "serie": {
              "2022": "2436971"
            }
          }
        ]
      },
      {
        "classificacoes": [
          {
            "id": "11558",
            "nome": "Tipo de esgotamento sanitário",
            "categoria": {
              "46290": "Rede geral, rede pluvial ou fossa ligada à rede"
            }
          }
        ],
        "series": [
          {
            "localidade": {
              "id": "3304557",
              "nivel": {
                "id": "N6",
                "nome": "Município"
              },
              "nome": "Rio de Janeiro (RJ)"
            },
            "serie": {
              "2022": "2312653"
            }
          }
        ]
      }
    ]
  }
]
```

## Taxa de alfabetização (15 anos ou mais) (`alfab`)
- Metadados: https://servicodados.ibge.gov.br/api/v3/agregados/9542/metadados
- Tabela 9542: **Pessoas de 15 anos ou mais de idade, total e as alfabetizadas, por sexo, cor ou raça e grupos de idade**
- Níveis territoriais: N1, N2, N6, N3
- Variável 950: **Pessoas de 15 anos ou mais de idade** (unidade: Pessoas)
- Classificação 59: **Alfabetização**
- Categoria alvo 1023: **Alfabetizadas** | Total 93024: **Total**
- URL de dados (Rio): https://servicodados.ibge.gov.br/api/v3/agregados/9542/periodos/2022/variaveis/950?localidades=N6[3304557]&classificacao=59[93024,1023]
- Exemplo de resposta real:
```json
[
  {
    "id": "950",
    "variavel": "Pessoas de 15 anos ou mais de idade",
    "unidade": "Pessoas",
    "resultados": [
      {
        "classificacoes": [
          {
            "id": "59",
            "nome": "Alfabetização",
            "categoria": {
              "93024": "Total"
            }
          },
          {
            "id": "2",
            "nome": "Sexo",
            "categoria": {
              "6794": "Total"
            }
          },
          {
            "id": "86",
            "nome": "Cor ou raça",
            "categoria": {
              "95251": "Total"
            }
          },
          {
            "id": "287",
            "nome": "Idade",
            "categoria": {
              "100362": "Total"
            }
          }
        ],
        "series": [
          {
            "localidade": {
              "id": "3304557",
              "nivel": {
                "id": "N6",
                "nome": "Município"
              },
              "nome": "Rio de Janeiro (RJ)"
            },
            "serie": {
              "2022": "5178922"
            }
          }
        ]
      },
      {
        "classificacoes": [
          {
            "id": "59",
            "nome": "Alfabetização",
            "categoria": {
              "1023": "Alfabetizadas"
            }
          },
          {
            "id": "2",
            "nome": "Sexo",
            "categoria": {
              "6794": "Total"
            }
          },
          {
 
```

## Rendimento nominal médio mensal domiciliar per capita (`renda`)
- Metadados: https://servicodados.ibge.gov.br/api/v3/agregados/10295/metadados
- Tabela 10295: **Moradores em domicílios particulares permanentes ocupados, exclusive os cuja condição no domicílio era pensionista, empregado(a) doméstico(a) ou parente do(a) empregado(a) doméstico(a), valor do rendimento domiciliar mensal per capita, médio e mediano, por sexo, cor ou raça e grupos de idade**
- Níveis territoriais: N1, N2, N6, N3
- Variável 13431: **Valor do rendimento nominal médio mensal domiciliar per capita dos moradores em domicílios particulares permanentes ocupados, exclusive os cuja condição no domicílio era pensionista, empregado(a) doméstico(a) ou parente do(a) empregado(a) doméstico(a)** (unidade: Reais)
- URL de dados (Rio): https://servicodados.ibge.gov.br/api/v3/agregados/10295/periodos/2022/variaveis/13431?localidades=N6[3304557]
- Exemplo de resposta real:
```json
[
  {
    "id": "13431",
    "variavel": "Valor do rendimento nominal médio mensal domiciliar per capita dos moradores em domicílios particulares permanentes ocupados, exclusive os cuja condição no domicílio era pensionista, empregado(a) doméstico(a) ou parente do(a) empregado(a) doméstico(a)",
    "unidade": "Reais",
    "resultados": [
      {
        "classificacoes": [
          {
            "id": "2",
            "nome": "Sexo",
            "categoria": {
              "6794": "Total"
            }
          },
          {
            "id": "58",
            "nome": "Grupo de idade",
            "categoria": {
              "95253": "Total"
            }
          },
          {
            "id": "86",
            "nome": "Cor ou raça",
            "categoria": {
              "95251": "Total"
            }
          }
        ],
        "series": [
          {
            "localidade": {
              "id": "3304557",
              "nivel": {
                "id": "N6",
                "nome": "Município"
              },
              "nome": "Rio de Janeiro (RJ)"
            },
            "serie": {
              "2022": "2515.32"
            }
          }
        ]
      }
    ]
  }
]
```

## Localidades
- URL: https://servicodados.ibge.gov.br/api/v1/localidades/estados/33/municipios
- Municípios retornados: **92**; Rio de Janeiro presente: **true**

## Malhas
- URL: https://servicodados.ibge.gov.br/api/v3/malhas/estados/33?intrarregiao=municipio&formato=application/vnd.geo+json&qualidade=minima
- Features: **92**; propriedades da 1ª: `{"codarea":"3300100"}` (o código do município precisa estar em `codarea`)

## Ipeadata (OData)
- URL: https://www.ipeadata.gov.br/api/odata4/Metadados?$filter=contains(SERNOME,'ulnerabilidade')&$select=SERCODIGO,SERNOME&$top=20
- Acessível: **false**
- Ipeadata não disponível agora (HTTP 400 em www.ipeadata.gov.br). Nenhuma série de renda/IVS do Ipeadata foi usada; a renda exibida é do IBGE (Censo 2022, tabela 10295).

---
**Resultado: todas as verificações passaram.**
