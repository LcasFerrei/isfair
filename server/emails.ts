/*
 * E-mails do Fairuno: boas-vindas (enviado pelo nosso servidor via Resend) e os modelos de confirmação de
 * cadastro e de nova senha (enviados pelo Supabase; gerados com `npm run emails:supabase`).
 * Sem imports: o gerador roda direto no Node, que lê TypeScript sem compilar.
 */

export type EmailLang = 'pt-BR' | 'en' | 'es' | 'fr' | 'it' | 'ar' | 'zh' | 'ja';
export type EmailKind = 'welcome' | 'confirm' | 'reset';

export const EMAIL_LANGS: EmailLang[] = ['pt-BR', 'en', 'es', 'fr', 'it', 'ar', 'zh', 'ja'];

/** Mesmo e-mail do CONTACT_EMAIL (src/config.ts): o remetente dos e-mails não recebe respostas */
export const SUPPORT_EMAIL = 'atendimento.fairuno@gmail.com';

export const isEmailLang = (value: unknown): value is EmailLang => EMAIL_LANGS.includes(value as EmailLang);

interface Copy {
  subject: string;
  /** Linha que aparece ao lado do assunto na caixa de entrada */
  preheader: string;
  title: string;
  /** Título sem nome (modelos do Supabase e contas sem nome) */
  titleNoName?: string;
  intro: string;
  /** Funções do app, só nas boas-vindas: [nome, descrição] */
  features?: [string, string][];
  button: string;
  outro: string;
}

interface Common {
  linkHint: string;
  reasonAccount: string;
  reasonReset: string;
  help: string;
}

const COMMON: Record<EmailLang, Common> = {
  'pt-BR': {
    linkHint: 'Se o botão não funcionar, copie e cole este link no navegador:',
    reasonAccount: 'Você recebeu este e-mail porque criou uma conta no Fairuno.',
    reasonReset: 'Você recebeu este e-mail porque alguém pediu uma nova senha para esta conta.',
    help: 'Dúvidas? Escreva para {email}.',
  },
  en: {
    linkHint: 'If the button doesn’t work, copy and paste this link into your browser:',
    reasonAccount: 'You received this email because you created a Fairuno account.',
    reasonReset: 'You received this email because someone asked for a new password for this account.',
    help: 'Questions? Write to {email}.',
  },
  es: {
    linkHint: 'Si el botón no funciona, copia y pega este enlace en el navegador:',
    reasonAccount: 'Recibiste este correo porque creaste una cuenta en Fairuno.',
    reasonReset: 'Recibiste este correo porque alguien pidió una contraseña nueva para esta cuenta.',
    help: '¿Dudas? Escribe a {email}.',
  },
  fr: {
    linkHint: 'Si le bouton ne fonctionne pas, copiez et collez ce lien dans votre navigateur :',
    reasonAccount: 'Vous recevez cet e-mail parce que vous avez créé un compte Fairuno.',
    reasonReset: 'Vous recevez cet e-mail parce que quelqu’un a demandé un nouveau mot de passe pour ce compte.',
    help: 'Des questions ? Écrivez à {email}.',
  },
  it: {
    linkHint: 'Se il pulsante non funziona, copia e incolla questo link nel browser:',
    reasonAccount: 'Hai ricevuto questa e-mail perché hai creato un account Fairuno.',
    reasonReset: 'Hai ricevuto questa e-mail perché qualcuno ha chiesto una nuova password per questo account.',
    help: 'Domande? Scrivi a {email}.',
  },
  ar: {
    linkHint: 'إذا لم يعمل الزر، انسخ هذا الرابط والصقه في المتصفح:',
    reasonAccount: 'وصلتك هذه الرسالة لأنك أنشأت حسابًا في Fairuno.',
    reasonReset: 'وصلتك هذه الرسالة لأن شخصًا طلب كلمة مرور جديدة لهذا الحساب.',
    help: 'لديك سؤال؟ راسلنا على {email}.',
  },
  zh: {
    linkHint: '如果按钮无法使用，请复制以下链接并粘贴到浏览器中：',
    reasonAccount: '你收到这封邮件，是因为你注册了 Fairuno 账户。',
    reasonReset: '你收到这封邮件，是因为有人为此账户申请了新密码。',
    help: '有疑问？请写信至 {email}。',
  },
  ja: {
    linkHint: 'ボタンが使えない場合は、このリンクをコピーしてブラウザに貼り付けてください：',
    reasonAccount: 'このメールは、Fairuno のアカウントを作成された方にお送りしています。',
    reasonReset: 'このメールは、このアカウントの新しいパスワードがリクエストされたためお送りしています。',
    help: 'ご不明な点は {email} までご連絡ください。',
  },
};

const COPY: Record<EmailKind, Record<EmailLang, Copy>> = {
  welcome: {
    'pt-BR': {
      subject: 'Boas-vindas ao Fairuno!',
      preheader: 'Preço justo em qualquer lugar do mundo.',
      title: 'Boas-vindas, {name}!',
      titleNoName: 'Boas-vindas ao Fairuno!',
      intro: 'Sua conta está pronta. Com o Fairuno você descobre o preço justo das coisas em qualquer cidade e viaja sem pagar a mais.',
      features: [
        ['Scanner', 'Fotografe um produto ou uma etiqueta e veja se o preço é justo.'],
        ['Carteira', 'Conte o dinheiro local e saiba quanto vale na sua moeda.'],
        ['Viagem', 'Monte um roteiro com o custo aproximado de cada dia.'],
      ],
      button: 'Abrir o Fairuno',
      outro: 'Seus dados ficam salvos na sua conta e acompanham você em qualquer aparelho.',
    },
    en: {
      subject: 'Welcome to Fairuno!',
      preheader: 'Fair prices anywhere in the world.',
      title: 'Welcome, {name}!',
      titleNoName: 'Welcome to Fairuno!',
      intro: 'Your account is ready. Fairuno shows you the fair price of things in any city, so you can travel without overpaying.',
      features: [
        ['Scanner', 'Snap a product or price tag and see if the price is fair.'],
        ['Wallet', 'Count local cash and see what it’s worth in your currency.'],
        ['Trip', 'Plan an itinerary with the estimated cost of each day.'],
      ],
      button: 'Open Fairuno',
      outro: 'Your data is saved to your account and follows you on any device.',
    },
    es: {
      subject: '¡Bienvenido a Fairuno!',
      preheader: 'Precios justos en cualquier lugar del mundo.',
      title: '¡Hola, {name}! Te damos la bienvenida',
      titleNoName: '¡Bienvenido a Fairuno!',
      intro: 'Tu cuenta está lista. Con Fairuno descubres el precio justo de las cosas en cualquier ciudad y viajas sin pagar de más.',
      features: [
        ['Escáner', 'Fotografía un producto o una etiqueta y mira si el precio es justo.'],
        ['Cartera', 'Cuenta el dinero local y mira cuánto vale en tu moneda.'],
        ['Viaje', 'Arma un itinerario con el costo aproximado de cada día.'],
      ],
      button: 'Abrir Fairuno',
      outro: 'Tus datos quedan guardados en tu cuenta y te acompañan en cualquier dispositivo.',
    },
    fr: {
      subject: 'Bienvenue sur Fairuno !',
      preheader: 'Le juste prix partout dans le monde.',
      title: 'Bienvenue, {name} !',
      titleNoName: 'Bienvenue sur Fairuno !',
      intro: 'Votre compte est prêt. Fairuno vous indique le juste prix des choses dans n’importe quelle ville, pour voyager sans payer trop cher.',
      features: [
        ['Scanner', 'Photographiez un produit ou une étiquette et voyez si le prix est juste.'],
        ['Portefeuille', 'Comptez l’argent local et voyez sa valeur dans votre devise.'],
        ['Voyage', 'Préparez un itinéraire avec le coût estimé de chaque jour.'],
      ],
      button: 'Ouvrir Fairuno',
      outro: 'Vos données sont enregistrées dans votre compte et vous suivent sur tous vos appareils.',
    },
    it: {
      subject: 'Benvenuto su Fairuno!',
      preheader: 'Il prezzo giusto in tutto il mondo.',
      title: 'Benvenuto, {name}!',
      titleNoName: 'Benvenuto su Fairuno!',
      intro: 'Il tuo account è pronto. Fairuno ti mostra il prezzo giusto delle cose in qualsiasi città, così viaggi senza pagare troppo.',
      features: [
        ['Scanner', 'Fotografa un prodotto o un’etichetta e scopri se il prezzo è giusto.'],
        ['Portafoglio', 'Conta i contanti locali e scopri quanto valgono nella tua valuta.'],
        ['Viaggio', 'Crea un itinerario con il costo stimato di ogni giorno.'],
      ],
      button: 'Apri Fairuno',
      outro: 'I tuoi dati sono salvati nel tuo account e ti seguono su qualsiasi dispositivo.',
    },
    ar: {
      subject: 'مرحبًا بك في Fairuno!',
      preheader: 'السعر العادل في أي مكان في العالم.',
      title: 'مرحبًا يا {name}!',
      titleNoName: 'مرحبًا بك في Fairuno!',
      intro: 'حسابك جاهز. يعرّفك Fairuno بالسعر العادل للأشياء في أي مدينة، لتسافر دون أن تدفع أكثر من اللازم.',
      features: [
        ['الماسح', 'صوّر منتجًا أو بطاقة سعر واعرف إن كان السعر عادلًا.'],
        ['المحفظة', 'احسب النقود المحلية واعرف قيمتها بعملتك.'],
        ['الرحلة', 'خطّط برنامج رحلة مع التكلفة التقريبية لكل يوم.'],
      ],
      button: 'افتح Fairuno',
      outro: 'بياناتك محفوظة في حسابك وترافقك على أي جهاز.',
    },
    zh: {
      subject: '欢迎使用 Fairuno！',
      preheader: '走遍世界，都知道公道价。',
      title: '欢迎你，{name}！',
      titleNoName: '欢迎使用 Fairuno！',
      intro: '你的账户已准备就绪。Fairuno 告诉你任何城市里东西的公道价格，让你旅行不再多花冤枉钱。',
      features: [
        ['扫描', '拍下商品或价签，看看价格是否公道。'],
        ['钱包', '清点当地现金，看看折合你的货币是多少。'],
        ['行程', '规划行程，并查看每天的大致花费。'],
      ],
      button: '打开 Fairuno',
      outro: '你的数据保存在账户中，在任何设备上都能使用。',
    },
    ja: {
      subject: 'Fairuno へようこそ！',
      preheader: '世界のどこでも、適正価格がわかる。',
      title: '{name} さん、ようこそ！',
      titleNoName: 'Fairuno へようこそ！',
      intro: 'アカウントの準備ができました。Fairuno なら、どの街でもモノの適正価格がわかるので、払いすぎずに旅ができます。',
      features: [
        ['スキャン', '商品や値札を撮影して、価格が適正かどうかを確認。'],
        ['財布', '現地のお金を数えて、自分の通貨でいくらかを確認。'],
        ['旅行', '1日ごとのおおよその費用つきで旅程を作成。'],
      ],
      button: 'Fairuno を開く',
      outro: 'データはアカウントに保存され、どの端末でも使えます。',
    },
  },
  confirm: {
    'pt-BR': {
      subject: 'Confirme seu e-mail no Fairuno',
      preheader: 'Falta só um passo para ativar sua conta.',
      title: 'Confirme seu e-mail',
      intro: 'Falta só um passo para ativar sua conta no Fairuno. Toque no botão abaixo para confirmar que este e-mail é seu.',
      button: 'Confirmar e-mail',
      outro: 'Se você não criou uma conta no Fairuno, ignore este e-mail.',
    },
    en: {
      subject: 'Confirm your email for Fairuno',
      preheader: 'Just one step left to activate your account.',
      title: 'Confirm your email',
      intro: 'You’re one step away from activating your Fairuno account. Tap the button below to confirm this email is yours.',
      button: 'Confirm email',
      outro: 'If you didn’t create a Fairuno account, just ignore this email.',
    },
    es: {
      subject: 'Confirma tu correo en Fairuno',
      preheader: 'Solo falta un paso para activar tu cuenta.',
      title: 'Confirma tu correo',
      intro: 'Solo falta un paso para activar tu cuenta en Fairuno. Toca el botón de abajo para confirmar que este correo es tuyo.',
      button: 'Confirmar correo',
      outro: 'Si no creaste una cuenta en Fairuno, ignora este correo.',
    },
    fr: {
      subject: 'Confirmez votre e-mail sur Fairuno',
      preheader: 'Plus qu’une étape pour activer votre compte.',
      title: 'Confirmez votre e-mail',
      intro: 'Plus qu’une étape pour activer votre compte Fairuno. Touchez le bouton ci-dessous pour confirmer que cet e-mail est bien le vôtre.',
      button: 'Confirmer l’e-mail',
      outro: 'Si vous n’avez pas créé de compte Fairuno, ignorez cet e-mail.',
    },
    it: {
      subject: 'Conferma la tua e-mail su Fairuno',
      preheader: 'Manca solo un passo per attivare il tuo account.',
      title: 'Conferma la tua e-mail',
      intro: 'Manca solo un passo per attivare il tuo account Fairuno. Tocca il pulsante qui sotto per confermare che questa e-mail è tua.',
      button: 'Conferma e-mail',
      outro: 'Se non hai creato un account Fairuno, ignora questa e-mail.',
    },
    ar: {
      subject: 'أكّد بريدك الإلكتروني في Fairuno',
      preheader: 'بقيت خطوة واحدة لتفعيل حسابك.',
      title: 'أكّد بريدك الإلكتروني',
      intro: 'بقيت خطوة واحدة لتفعيل حسابك في Fairuno. اضغط الزر أدناه لتأكيد أن هذا البريد يخصك.',
      button: 'تأكيد البريد',
      outro: 'إذا لم تنشئ حسابًا في Fairuno، فتجاهل هذه الرسالة.',
    },
    zh: {
      subject: '确认你在 Fairuno 的邮箱',
      preheader: '只差一步即可激活账户。',
      title: '确认你的邮箱',
      intro: '只差一步即可激活你的 Fairuno 账户。点击下方按钮，确认这个邮箱属于你。',
      button: '确认邮箱',
      outro: '如果你没有注册 Fairuno 账户，请忽略这封邮件。',
    },
    ja: {
      subject: 'Fairuno のメールアドレスを確認してください',
      preheader: 'あと1ステップでアカウントが有効になります。',
      title: 'メールアドレスの確認',
      intro: 'あと1ステップで Fairuno のアカウントが有効になります。下のボタンを押して、このメールアドレスがご本人のものであることを確認してください。',
      button: 'メールアドレスを確認',
      outro: 'Fairuno のアカウントを作成していない場合は、このメールを無視してください。',
    },
  },
  reset: {
    'pt-BR': {
      subject: 'Redefina sua senha do Fairuno',
      preheader: 'Crie uma nova senha para entrar.',
      title: 'Crie uma nova senha',
      intro: 'Recebemos um pedido para trocar a senha da sua conta no Fairuno. Toque no botão abaixo para criar uma nova.',
      button: 'Criar nova senha',
      outro: 'Se você não pediu, ignore este e-mail. Sua senha continua a mesma.',
    },
    en: {
      subject: 'Reset your Fairuno password',
      preheader: 'Create a new password to sign in.',
      title: 'Create a new password',
      intro: 'We received a request to change the password for your Fairuno account. Tap the button below to create a new one.',
      button: 'Create new password',
      outro: 'If you didn’t ask for this, ignore this email. Your password stays the same.',
    },
    es: {
      subject: 'Restablece tu contraseña de Fairuno',
      preheader: 'Crea una contraseña nueva para entrar.',
      title: 'Crea una contraseña nueva',
      intro: 'Recibimos un pedido para cambiar la contraseña de tu cuenta en Fairuno. Toca el botón de abajo para crear una nueva.',
      button: 'Crear contraseña nueva',
      outro: 'Si no lo pediste, ignora este correo. Tu contraseña sigue siendo la misma.',
    },
    fr: {
      subject: 'Réinitialisez votre mot de passe Fairuno',
      preheader: 'Créez un nouveau mot de passe pour vous connecter.',
      title: 'Créez un nouveau mot de passe',
      intro: 'Nous avons reçu une demande de changement du mot de passe de votre compte Fairuno. Touchez le bouton ci-dessous pour en créer un nouveau.',
      button: 'Créer un mot de passe',
      outro: 'Si vous n’avez rien demandé, ignorez cet e-mail. Votre mot de passe reste le même.',
    },
    it: {
      subject: 'Reimposta la password di Fairuno',
      preheader: 'Crea una nuova password per accedere.',
      title: 'Crea una nuova password',
      intro: 'Abbiamo ricevuto una richiesta per cambiare la password del tuo account Fairuno. Tocca il pulsante qui sotto per crearne una nuova.',
      button: 'Crea nuova password',
      outro: 'Se non l’hai chiesto tu, ignora questa e-mail. La tua password resta la stessa.',
    },
    ar: {
      subject: 'أعد تعيين كلمة مرور Fairuno',
      preheader: 'أنشئ كلمة مرور جديدة لتسجيل الدخول.',
      title: 'أنشئ كلمة مرور جديدة',
      intro: 'تلقّينا طلبًا لتغيير كلمة مرور حسابك في Fairuno. اضغط الزر أدناه لإنشاء كلمة جديدة.',
      button: 'إنشاء كلمة مرور جديدة',
      outro: 'إذا لم تطلب ذلك، فتجاهل هذه الرسالة. تبقى كلمة مرورك كما هي.',
    },
    zh: {
      subject: '重置你的 Fairuno 密码',
      preheader: '设置新密码以登录。',
      title: '设置新密码',
      intro: '我们收到了更改你 Fairuno 账户密码的请求。点击下方按钮设置新密码。',
      button: '设置新密码',
      outro: '如果不是你本人操作，请忽略这封邮件，你的密码不会改变。',
    },
    ja: {
      subject: 'Fairuno のパスワードを再設定してください',
      preheader: '新しいパスワードを作成してログインしてください。',
      title: '新しいパスワードの作成',
      intro: 'Fairuno アカウントのパスワード変更のリクエストを受け付けました。下のボタンを押して、新しいパスワードを作成してください。',
      button: '新しいパスワードを作成',
      outro: 'お心当たりがない場合は、このメールを無視してください。パスワードは変更されません。',
    },
  },
};

export const emailSubject = (kind: EmailKind, lang: EmailLang) => COPY[kind][lang].subject;

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);

const fill = (text: string, vars: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? '');

/* Cores da Newvisualbeta (tailwind.config.js) e do logo (Logo.tsx) */
const C = { navy: '#0B2545', action: '#0066B3', tag: '#0284C7', ground: '#F4F6F9', ink: '#0F172A', ink2: '#526071', line: '#DCE2EA' };
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export interface EmailVars {
  /** Link do botão. Nos modelos do Supabase, {{ .ConfirmationURL }} */
  actionUrl: string;
  /** Endereço do site, para o logo. Nos modelos do Supabase, {{ .SiteURL }} */
  siteUrl: string;
  /** Nome da pessoa (só nas boas-vindas) */
  name?: string;
  /** Texto já pronto, sem escapar (os modelos do Supabase precisam das chaves {{ }} intactas) */
  raw?: boolean;
}

/** Corpo do e-mail (de <table> a </table>), para encaixar no documento ou nos blocos por idioma do Supabase */
export function emailBody(kind: EmailKind, lang: EmailLang, vars: EmailVars): string {
  const copy = COPY[kind][lang];
  const common = COMMON[lang];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const align = dir === 'rtl' ? 'right' : 'left';
  const url = vars.raw ? vars.actionUrl : escapeHtml(vars.actionUrl);
  const site = vars.raw ? vars.siteUrl : escapeHtml(vars.siteUrl.replace(/\/$/, ''));
  const name = vars.name?.trim();
  const title = name ? fill(copy.title, { name: escapeHtml(name) }) : (copy.titleNoName ?? copy.title);
  const help = fill(escapeHtml(common.help), {
    email: `<a href="mailto:${SUPPORT_EMAIL}" style="color:${C.ink2};text-decoration:underline">${SUPPORT_EMAIL}</a>`,
  });
  const reason = kind === 'reset' ? common.reasonReset : common.reasonAccount;

  const features = (copy.features ?? [])
    .map(
      ([label, text]) => `
              <tr>
                <td style="padding:0 0 14px 0;font-family:${FONT};font-size:15px;line-height:22px;color:${C.ink2};text-align:${align}">
                  <strong style="color:${C.ink}">${escapeHtml(label)}</strong> · ${escapeHtml(text)}
                </td>
              </tr>`,
    )
    .join('');

  // A linha do link escrito só entra nos e-mails com link único (confirmação e senha)
  const linkHint =
    kind === 'welcome'
      ? ''
      : `
              <tr>
                <td style="padding:20px 0 0 0;font-family:${FONT};font-size:13px;line-height:19px;color:${C.ink2};text-align:${align}">
                  ${escapeHtml(common.linkHint)}<br>
                  <a href="${url}" style="color:${C.action};word-break:break-all">${url}</a>
                </td>
              </tr>`;

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${dir}" style="background:${C.ground}">
  <tr>
    <td align="center" style="padding:24px 12px">
      <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.ground}">${escapeHtml(copy.preheader)}</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;border-collapse:separate">
        <tr>
          <td style="background:${C.navy};border-radius:16px 16px 0 0;padding:18px 28px;text-align:${align}" dir="ltr">
            <img src="${site}/icon-192.png" width="32" height="32" alt="" style="vertical-align:middle;border:0;border-radius:8px">
            <span style="vertical-align:middle;font-family:${FONT};font-size:22px;font-weight:700;color:#FFFFFF;padding-left:8px">Fair<span style="color:${C.tag}">uno</span></span>
          </td>
        </tr>
        <tr>
          <td style="background:#FFFFFF;border:1px solid ${C.line};border-top:0;border-radius:0 0 16px 16px;padding:32px 28px">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td style="font-family:${FONT};font-size:24px;line-height:30px;font-weight:700;color:${C.ink};text-align:${align};padding:0 0 12px 0">${title}</td>
              </tr>
              <tr>
                <td style="font-family:${FONT};font-size:16px;line-height:24px;color:${C.ink2};text-align:${align};padding:0 0 ${features ? 20 : 24}px 0">${escapeHtml(copy.intro)}</td>
              </tr>${features}
              <tr>
                <td align="${align}" style="padding:${features ? 10 : 0}px 0 0 0">
                  <a href="${url}" style="display:inline-block;background:${C.action};color:#FFFFFF;font-family:${FONT};font-size:16px;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:12px">${escapeHtml(copy.button)}</a>
                </td>
              </tr>${linkHint}
              <tr>
                <td style="padding:24px 0 0 0;font-family:${FONT};font-size:14px;line-height:21px;color:${C.ink2};text-align:${align}">${escapeHtml(copy.outro)}</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 28px 0 28px;font-family:${FONT};font-size:12px;line-height:18px;color:${C.ink2};text-align:center">
            ${escapeHtml(reason)}<br>${help}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`;
}

/** Documento HTML completo */
export function emailDocument(lang: EmailLang, body: string): string {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>Fairuno</title>
</head>
<body style="margin:0;padding:0;background:${C.ground}">
${body}
</body>
</html>`;
}

/** Versão em texto puro (melhora a entrega e é o que aparece em leitores sem HTML) */
export function emailText(kind: EmailKind, lang: EmailLang, vars: EmailVars): string {
  const copy = COPY[kind][lang];
  const common = COMMON[lang];
  const name = vars.name?.trim();
  const title = name ? fill(copy.title, { name }) : (copy.titleNoName ?? copy.title);
  const features = (copy.features ?? []).map(([label, text]) => `- ${label}: ${text}`).join('\n');
  return [
    title,
    '',
    copy.intro,
    ...(features ? ['', features] : []),
    '',
    `${copy.button}: ${vars.actionUrl}`,
    '',
    copy.outro,
    '',
    '--',
    kind === 'reset' ? common.reasonReset : common.reasonAccount,
    fill(common.help, { email: SUPPORT_EMAIL }),
  ].join('\n');
}

export function renderEmail(kind: EmailKind, lang: EmailLang, vars: EmailVars) {
  return {
    subject: COPY[kind][lang].subject,
    html: emailDocument(lang, emailBody(kind, lang, vars)),
    text: emailText(kind, lang, vars),
  };
}
