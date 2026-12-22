/*
 * Gera os modelos de e-mail do Supabase (confirmação de cadastro e nova senha) nos 8 idiomas do app.
 * Rode `npm run emails:supabase` e cole cada arquivo de supabase/email-templates em
 * Supabase → Authentication → Emails → Templates (passo a passo em docs/EMAIL.md).
 * O idioma vem de user_metadata.locale, gravado no cadastro e atualizado pelo app (server/mail.ts).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { EMAIL_LANGS, emailBody, type EmailKind } from '../server/emails.ts';

const OUT = new URL('../supabase/email-templates/', import.meta.url);
const vars = { actionUrl: '{{ .ConfirmationURL }}', siteUrl: '{{ .SiteURL }}', raw: true };

function template(kind: EmailKind): string {
  // printf evita erro do Go quando a conta não tem idioma salvo (contas antigas ou entrada pelo Google)
  const branches = EMAIL_LANGS.filter((lang) => lang !== 'pt-BR')
    .map((lang, i) => `{{ ${i === 0 ? 'if' : 'else if'} eq $lang "${lang}" }}\n${emailBody(kind, lang, vars)}\n`)
    .join('');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>Fairuno</title>
</head>
<body style="margin:0;padding:0;background:#F4F6F9">
{{ $lang := printf "%v" .Data.locale }}
${branches}{{ else }}
${emailBody(kind, 'pt-BR', vars)}
{{ end }}
</body>
</html>
`;
}

mkdirSync(OUT, { recursive: true });
const files: [EmailKind, string][] = [
  ['confirm', 'confirm-signup.html'],
  ['reset', 'reset-password.html'],
];
for (const [kind, name] of files) {
  writeFileSync(new URL(name, OUT), template(kind));
  console.log(`supabase/email-templates/${name}`);
}
