# Central App Devocional

Programa de computador (Windows e Mac) com duas partes:

- **Métricas (nuvem):** acessos da landing e do quiz, funil etapa por etapa, vendas, recuperação, público, assinantes, afiliados e saúde do servidor. Os dados vêm do Supabase em tempo real. O ADM vê tudo; o afiliado vê só o que está ligado ao código dele.
- **Estúdio (local):** Identidade Visual, Criar Frases, Criar Carrosséis, Pastas, ZIP, Reels (FFmpeg) e bot do Telegram. Tudo roda no computador de cada usuário, com a chave Gemini dele.

## Desenvolvimento
```
npm install
npm start
```

## Publicar uma versão nova
1. Aumente `version` no `package.json` (ex.: 1.0.1).
2. `git commit -am "v1.0.1" && git tag v1.0.1 && git push --follow-tags`
3. O GitHub Actions gera os instaladores do Windows e do Mac e publica na aba Releases. Os programas instalados se atualizam sozinhos.
