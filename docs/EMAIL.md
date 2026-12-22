# E-mails do Fairuno (Resend, plano grátis)

O que o app envia:

| E-mail | Quem envia | Quando |
|---|---|---|
| Confirmação de cadastro | Supabase, pelo SMTP do Resend | Ao criar a conta |
| Nova senha | Supabase, pelo SMTP do Resend | Em "Esqueci minha senha" |
| Boas-vindas | Nosso servidor (`server/mail.ts`) | Na primeira abertura do app depois de confirmar o e-mail, uma vez só |
| Ofertas de viagem | Você, pelo painel do Resend (Broadcasts) | Só para quem aceitou no cadastro ou em Configurações |

Todos saem nos 8 idiomas do app, conforme o idioma em que a pessoa usa o Fairuno.

## 1. Resend e domínio (uma vez)

1. Crie a conta grátis em resend.com. O plano grátis permite 3.000 e-mails por mês e 100 por dia, sem cartão.
2. **Domains → Add Domain** → `fairuno.com`. Região: São Paulo (sa-east-1), se aparecer.
3. Clique em **Auto configure** (o Resend se conecta ao Cloudflare e cria os registros SPF e DKIM). Sem essa opção, copie cada registro para Cloudflare → DNS → Add record, com o proxy **desligado** (nuvem cinza).
4. No Cloudflare, crie também o registro do **DMARC**:
   - Tipo `TXT`, nome `_dmarc`, conteúdo `v=DMARC1; p=none; rua=mailto:atendimento.fairuno@gmail.com`
   - Depois de umas semanas sem problemas, troque `p=none` por `p=quarantine`.
5. Espere o domínio ficar **Verified** no Resend (minutos a algumas horas).
6. **API Keys → Create API Key**, com permissão "Full access" (o app precisa criar contatos). Copie a chave, que começa com `re_`. Ela aparece uma vez só.

## 2. Supabase: confirmação e nova senha pelo Resend

1. **Authentication → Emails → SMTP Settings** → ligue **Enable Custom SMTP**:
   - Sender email: `ola@fairuno.com`
   - Sender name: `Fairuno`
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: a chave `re_...`
2. **Authentication → Rate Limits** → "Rate limit for sending emails": `30` por hora (sobe mais se precisar; o limite do Resend grátis é 100 por dia).
3. **Authentication → Emails → Templates**:
   - **Confirm signup**: assunto `Confirme seu e-mail · Confirm your email`; no corpo, cole todo o arquivo `supabase/email-templates/confirm-signup.html`.
   - **Reset password**: assunto `Redefina sua senha · Reset your password`; no corpo, cole `supabase/email-templates/reset-password.html`.
4. **Authentication → URL Configuration**: Site URL `https://fairuno.com` (é dele que o e-mail puxa o logo, em `/icon-192.png`). Em Redirect URLs, mantenha `https://fairuno.com/**` e os endereços da Vercel que você usa.

Para mudar um texto: edite `server/emails.ts`, rode `npm run emails:supabase` e cole os arquivos de novo.

## 3. Vercel: boas-vindas e lista de ofertas

Em **Settings → Environment Variables** (Production e Preview):

| Variável | Valor |
|---|---|
| `RESEND_API_KEY` | a chave `re_...` |
| `EMAIL_FROM` | `Fairuno <ola@fairuno.com>` |
| `SITE_URL` | `https://fairuno.com` |
| `SUPABASE_SERVICE_ROLE_KEY` | já usada pelos relatos; obrigatória aqui também |

Depois faça um novo deploy. No computador, as mesmas variáveis vão no `.env.local`.

## 4. Enviar ofertas

1. No Resend, **Contacts** mostra quem aceitou receber ofertas (o app adiciona e atualiza sozinho).
2. **Broadcasts → Create**: escreva a oferta e envie para todos os contatos.
3. Mantenha o link de descadastro que o Resend coloca no rodapé. Quem sai por ele aparece desmarcado em Configurações no app.

## Para não cair no spam

- Envie sempre de `@fairuno.com`, nunca do Gmail.
- SPF, DKIM e DMARC configurados (passos 1.3 e 1.4).
- Comece com poucos envios por dia e aumente aos poucos: domínio novo precisa ganhar reputação.
- Nada de encurtador de link, assunto em CAIXA ALTA ou excesso de "GRÁTIS!!!".
- Só envie ofertas para quem aceitou. Reclamações de spam derrubam a entrega para todo mundo.
- Teste em mail-tester.com: mande um e-mail para o endereço que o site mostra e veja a nota (o ideal é 9 ou 10).
