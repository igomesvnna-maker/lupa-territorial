# Plano B (amostra real das APIs)

Esta pasta deve conter as **respostas reais** das APIs oficiais, salvas pelo comando:

    npm run collect:fallback

Ele cria `uf-33/` (Rio de Janeiro) com um arquivo JSON por requisição (`localidades-municipios.json`,
`populacao.json`, `agua-meta.json`, `agua-data.json`, `esgoto-*.json`, `alfab-*.json`, `renda.json`, `malha.json`...)
e um `MANIFEST.json`. Cada arquivo guarda `{ url, collectedAt, body }`.

**Faça commit desses arquivos.** Sem eles, se a API cair e o banco estiver vazio, o sistema mostra
"sem dados" (nunca valores inventados).
