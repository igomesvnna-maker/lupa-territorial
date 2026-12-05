# Como publicar (GitHub + link público)

Tempo estimado: 20–30 minutos. Você precisa de uma conta no GitHub e de uma conta no Render (ou Cloud Run) e no Neon/Supabase para o banco.

## 1. Preparar no seu computador

```bash
# Node.js >= 22.13 e git instalados
cd lupa-territorial
npm install
npm test                    # 21 testes devem passar
npm run validate:apis       # precisa de internet; gera docs/API_VALIDATION.md
```

Se `validate:apis` apontar problema (tabela, variável, categoria ou `codarea` da malha), corrija `server/ibge.js` (objeto `INDICATORS`) e repita. **Não publique antes disso.**

```bash
npm run collect:fallback    # salva as respostas reais em data/fallback/uf-33
npm start                   # abra http://localhost:3000 e confira: Rio de Janeiro, tabela, radar, mapa
```

Teste o Plano B: clique em **Simular Plano B** (deve mostrar "amostra oficial armazenada localmente").

## 2. GitHub

1. No GitHub: **New repository** → nome `lupa-territorial` → público → *não* marque README/.gitignore (o projeto já tem).
2. No terminal, dentro da pasta:

```bash
git init
git add .
git status                  # confira: data/fallback/uf-33/*.json deve aparecer; .env e *.sqlite NAO
git commit -m "Lupa Territorial: sistema 6 da atividade de programação web"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/lupa-territorial.git
git push -u origin main
```

3. Cole a URL do repositório no topo do `README.md`, faça commit e push.

## 3. Banco PostgreSQL persistente (obrigatório na publicação)

SQLite em disco temporário **perde os dados** em hospedagens como Render free e Cloud Run.

- **Neon** (<https://neon.tech>) ou **Supabase** (<https://supabase.com>): crie um projeto/banco gratuito e copie a *connection string* (`postgres://usuario:senha@host/banco`).
- Alternativas: PostgreSQL do próprio Render, ou Cloud SQL se for usar Cloud Run.

Nunca coloque essa URL no código nem no GitHub: ela vai só nas variáveis de ambiente do serviço.

## 4A. Render (mais simples)

1. <https://render.com> → **New → Blueprint** (ou **Web Service**) → conecte o repositório do GitHub.
2. Se usar o Web Service manual: *Runtime* Node · *Build command* `npm install` · *Start command* `npm start` · *Health check path* `/api/health`.
3. Em **Environment**: `NODE_VERSION = 22.13.0` e `DATABASE_URL = <sua connection string>`. Se o Postgres não usar SSL, adicione `PGSSL = disable`.
4. Deploy. Abra `https://SEU-SERVICO.onrender.com/api/health`: deve responder `{"ok":true,"db":"postgres",...}`.
5. Abra a página inicial. A primeira consulta de uma UF pode demorar (coleta no IBGE); depois fica no banco.

Obs.: no plano gratuito o serviço "dorme" após inatividade; o primeiro acesso demora.

## 4B. Google Cloud Run (se a disciplina pedir)

```bash
gcloud run deploy lupa-territorial --source . --region southamerica-east1 \
  --allow-unauthenticated --set-env-vars DATABASE_URL="postgres://..."
```

O `Dockerfile` já está no projeto. Use Cloud SQL ou Neon como banco.

## 5. Verificação final antes de entregar

- [ ] `/api/health` mostra `"db":"postgres"` na URL pública.
- [ ] A página abre, Rio de Janeiro vem selecionado, a tabela mostra valores reais com "De onde vem?" e URL da API.
- [ ] Faixa de fonte/ano/data aparece e o mapa mostra os municípios coloridos.
- [ ] **Simular Plano B** funciona na URL pública.
- [ ] README com link público, link do GitHub, integrantes e os prompts em `docs/prompts/`.
- [ ] `docs/API_VALIDATION.md` gerado e commitado.
