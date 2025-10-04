\
# Chuvadegren — Live corners & cards (Next.js)

Este projeto é um **site privado** para monitorar partidas de futebol (hoje e amanhã), identificar jogos com alta probabilidade de **escanteios** e **cartões**, e rodar em tempo real com polling via serverless functions (Next.js API routes).

## O que está pronto
- Frontend (Next.js + Tailwind) com painel para escolher provider e iniciar polling.
- API routes (`/api/fixtures` e `/api/stats`) que funcionam como **proxy** e usam variáveis de ambiente para guardar as chaves (API keys) — assim a chave não fica exposta no frontend.
- Três provedores suportados: `api-football`, `football-data`, `thesportsdb`.
- Heurística simples para marcar `High corners` e `High cards` (pode ser melhorada com dados históricos).

## Como testar localmente (passo a passo)
1. Extraia o ZIP em uma pasta local.
2. Entre na pasta do projeto:

```bash
cd chuvadegren-next
```

3. Instale dependências:

```bash
npm install
```

4. Crie um arquivo `.env.local` na raiz com suas chaves (opcional — TheSportsDB funciona sem chave):

```
# API-Football (recomendado, fornece estatísticas detalhadas)
API_FOOTBALL_KEY=coloque_sua_chave_aqui

# football-data.org (opcional)
FOOTBALL_DATA_KEY=coloque_sua_chave_aqui
```

5. Rode em modo de desenvolvimento:

```bash
npm run dev
```

6. Abra http://localhost:3000 no seu navegador. Configure provider e clique em "Start live".

## Como fazer deploy (Vercel — recomendado)
1. Crie uma conta em https://vercel.com se ainda não tiver.
2. No painel do Vercel, clique em "New Project" e importe este repositório (ou faça upload do ZIP).
3. Defina as **Environment Variables** no projeto (Settings > Environment Variables):
   - `API_FOOTBALL_KEY` (valor: sua chave do api-football)
   - `FOOTBALL_DATA_KEY` (opcional)
4. Deploy automático: Vercel irá rodar `npm install` e `npm run build`. Após o deploy, seu site ficará disponível em uma URL pública gerada pelo Vercel.

## Observações importantes
- **Segurança da chave:** NÃO coloque sua chave no front-end. Use as variáveis de ambiente do Vercel ou de outro provedor serverless.
- **Taxas e limites:** provedores gratuitos têm limites. Para dados realmente \"ao vivo\" de baixa latência para apostas, considere planos pagos.
- **Melhorias possíveis:** armazenar estatísticas históricas, melhorar heurísticas por time/league, adicionar autenticação para uso exclusivo, adicionar caching/DB para reduzir chamadas API.

Se quiser, eu te guio passo-a-passo no deploy no Vercel assim que você fizer o download do ZIP — me peça e eu escrevo exatamente o que clicar/colar.
