import { useEffect, useState, type ReactNode } from "react";
import { Banknote } from "../components/Money";
import { LogoSymbol } from "../components/Logo";
import { PLANE_PATH } from "../components/FlightPath";
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ScanLine,
  ShieldAlert,
  Wallet as WalletIcon,
} from "../components/icons";
import { BANKNOTES } from "../data/mockData";
import { PLACES } from "../data/places";
import { cn } from "../lib/cn";

/*
 * Peças para o Instagram do Fairuno (só no `npm run dev`, em /mkt-instagram).
 * Cada peça tem o tamanho real do Instagram (feed 1080×1350, story 1080×1920) e aparece reduzida na página.
 * Com ?only=<id>&lang=<pt|en> a página mostra só a peça em tamanho real: é assim que os PNGs são gerados
 * (Marketing/instagram). Textos de marketing ficam aqui, fora das traduções do app.
 */

type Lang = "pt" | "en";
type Format = "feed" | "story";

const SIZE: Record<Format, [number, number]> = {
  feed: [1080, 1350],
  story: [1080, 1920],
};
/** Sem domínio próprio ainda: as peças mandam para o link da bio. Com o domínio, troque aqui (ex.: 'fairuno.com'). */
const SITE: string | null = null;
const BIO = { pt: "link na bio", en: "link in bio" };

interface Piece {
  id: string;
  format: Format;
  title: Record<Lang, string>;
  caption: Record<Lang, string>;
  render: (lang: Lang) => ReactNode;
}

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

const PIECES: Piece[] = [
  {
    id: "00-em-breve",
    format: "feed",
    title: { pt: "Teaser: em breve", en: "Teaser: coming soon" },
    caption: {
      pt: `Passagem numa aba. Hotel em outra. Câmbio, roteiro, gorjeta, "quanto custa isso aqui?"... 🤯

E se planejar uma viagem coubesse num lugar só?

Algo novo está chegando. Em breve, você nunca mais vai planejar uma viagem do mesmo jeito. ✈️

Ative as notificações 🔔

#embreve #viagem #planejamentodeviagem #dicasdeviagem #fairuno`,
      en: `Flights in one tab. Hotel in another. Exchange rates, itinerary, tipping, "is this price fair?"... 🤯

What if planning a trip fit in one place?

Something new is coming. Soon, you'll never plan a trip the same way again. ✈️

Turn on notifications 🔔

#comingsoon #travel #travelplanning #traveltips #fairuno`,
    },
    render: (lang) => <TeaserPost lang={lang} format="feed" />,
  },
  {
    id: "00-story-em-breve",
    format: "story",
    title: { pt: "Story: em breve", en: "Story: coming soon" },
    caption: {
      pt: 'Poste junto com o post "em breve". Dá para colocar a figurinha de "Contagem regressiva" do Instagram no espaço de baixo.',
      en: 'Post together with the "coming soon" post. You can add Instagram\'s "Countdown" sticker in the bottom space.',
    },
    render: (lang) => <TeaserPost lang={lang} format="story" />,
  },
  {
    id: "01-coco",
    format: "feed",
    title: { pt: "Gancho: o coco de R$ 25", en: "Hook: the R$ 25 coconut" },
    caption: {
      pt: `R$ 25 num coco na praia? 🥥

Na orla do Rio, o preço justo fica entre R$ 6 e R$ 8. Acima disso, é o famoso "preço de gringo".

Com o Fairuno você tira uma foto do produto, digita o preço e descobre na hora se é justo, de área turística ou exagerado. Grátis, sem baixar nada.

👉 Link na bio

#viagem #dicasdeviagem #riodejaneiro #turismo #economizar #praia #fairuno`,
      en: `R$ 25 for a coconut on the beach? 🥥

In Rio, a fair price is around R$ 6–8. Anything way above that is the classic "gringo price".

With Fairuno you snap the item, type the price and instantly see if it's fair, touristy or a rip-off. Free, nothing to install.

👉 Link in bio

#travelbrazil #riodejaneiro #traveltips #budgettravel #brazil #fairuno`,
    },
    render: (lang) => <CoconutPost lang={lang} />,
  },
  {
    id: "02-como-funciona",
    format: "feed",
    title: { pt: "Como funciona em 3 passos", en: "How it works in 3 steps" },
    caption: {
      pt: `Como saber se um preço é justo em 10 segundos 👇

1️⃣ Tire uma foto do produto
2️⃣ Digite o preço que pediram
3️⃣ Veja o veredito: justo, área turística ou Gringo Tax

Funciona em qualquer cidade do mundo, em 8 idiomas.

Salve este post para a próxima viagem ✈️

#dicasdeviagem #viajarbarato #mochilao #turismo #fairuno`,
      en: `How to know if a price is fair in 10 seconds 👇

1️⃣ Snap the item
2️⃣ Type the price they asked
3️⃣ Get the verdict: fair, tourist area or Gringo Tax

Works in any city in the world, in 8 languages.

Save this for your next trip ✈️

#traveltips #budgettravel #backpacking #travelhacks #fairuno`,
    },
    render: (lang) => <StepsPost lang={lang} />,
  },
  {
    id: "03-carteira",
    format: "feed",
    title: {
      pt: "Carteira: qual nota entregar",
      en: "Wallet: which notes to hand over",
    },
    caption: {
      pt: `Nota estranha, troco confuso e fila atrás de você? 💸

A carteira do Fairuno diz quais notas entregar e quanto de troco cobrar. Você conta o dinheiro uma vez e o app faz a conta em cada compra.

Funciona com real, dólar, euro e mais de 20 moedas.

#viagem #dinheiro #cambio #dicasdeviagem #fairuno`,
      en: `Strange banknotes, confusing change and a line behind you? 💸

Fairuno's wallet tells you which notes to hand over and how much change to expect. Count your cash once and the app does the math at every purchase.

Works with reais, dollars, euros and 20+ currencies.

#travelmoney #traveltips #brazil #currency #fairuno`,
    },
    render: (lang) => <WalletPost lang={lang} />,
  },
  {
    id: "04-roteiro",
    format: "feed",
    title: { pt: "Roteiro pronto com IA", en: "AI itinerary" },
    caption: {
      pt: `Roteiro de viagem pronto em segundos ✈️

Diga para onde vai e quando. A IA do Fairuno monta dia a dia, com horários, passeios e quanto vai custar. Dá para editar e levar para o Excel, PDF ou calendário.

E ainda busca passagem, hotel e carro no mesmo lugar.

👉 Link na bio

#roteirodeviagem #planejamentodeviagem #viagem #ferias #fairuno`,
      en: `Your trip itinerary, ready in seconds ✈️

Tell us where and when. Fairuno's AI plans each day with times, activities and estimated costs. Edit it and export to Excel, PDF or your calendar.

Search flights, hotels and cars in the same place.

👉 Link in bio

#travelplanning #itinerary #travel #vacation #fairuno`,
    },
    render: (lang) => <TripPost lang={lang} />,
  },
  {
    id: "05-pix",
    format: "feed",
    title: { pt: "Pix para turistas", en: "Pix for tourists" },
    caption: {
      pt: `Seu amigo gringo sabe usar Pix? 🇧🇷

No Brasil, quase tudo se paga com Pix, até o milho na praia. O Fairuno explica para turistas como funciona, o que dá para fazer sem conta no Brasil e o que perguntar antes de pagar.

Marca aquele amigo que vem visitar 👇

#pix #brasil #turismo #gringo #fairuno`,
      en: `Coming to Brazil? Meet Pix 🇧🇷

Almost everything here is paid with Pix, even corn on the beach. Fairuno explains how it works for tourists, what you can do without a Brazilian account and what to ask before paying.

Tag a friend who's visiting Brazil 👇

#pix #brazil #travelbrazil #traveltips #fairuno`,
    },
    render: (lang) => <PixPost lang={lang} />,
  },
  {
    id: "06-gorjeta",
    format: "feed",
    title: {
      pt: "Gorjeta: os 10% já vieram?",
      en: "Tipping: is service included?",
    },
    caption: {
      pt: `Antes de deixar gorjeta, olhe a conta 🧾

No Brasil, muitos restaurantes já somam 10% de serviço. Nos EUA o costume é 15–20%. No Japão, gorjeta não é costume.

O Fairuno mostra o costume de cada país, calcula a gorjeta e divide a conta entre o grupo.

#gorjeta #viagem #dicasdeviagem #restaurante #fairuno`,
      en: `Check the bill before tipping 🧾

In Brazil many restaurants already add 10% service. In the US it's 15–20%. In Japan, tipping isn't customary.

Fairuno shows the custom in each country, works out the tip and splits the bill for your group.

#tipping #traveltips #travel #restaurant #fairuno`,
    },
    render: (lang) => <TipPost lang={lang} />,
  },
  {
    id: "07-story-quiz",
    format: "story",
    title: { pt: "Story: quiz do coco", en: "Story: coconut quiz" },
    caption: {
      pt: 'Use a figurinha de "Teste" do Instagram em cima das três opções (resposta certa: A). No dia seguinte, poste o story 08 com o link.',
      en: 'Put Instagram\'s "Quiz" sticker over the three options (right answer: A). Next day, post story 08 with the link.',
    },
    render: (lang) => <QuizStory lang={lang} />,
  },
  {
    id: "08-story-link",
    format: "story",
    title: {
      pt: "Story: chamada com link",
      en: "Story: call to action with link",
    },
    caption: {
      pt: 'Coloque a figurinha de "Link" no espaço marcado, apontando para o site.',
      en: 'Place Instagram\'s "Link" sticker on the marked spot, pointing to the site.',
    },
    render: (lang) => <LinkStory lang={lang} />,
  },
];

/* ------------------------------------------------------------------ */
/* Peças: desenho                                                      */
/* ------------------------------------------------------------------ */

const T = {
  brand: "Fairuno",
  try: { pt: "Use grátis", en: "Try it free" },
};

/** Faixa com a marca no topo de cada peça */
function BrandBar({
  dark = false,
  className,
}: {
  dark?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-5", className)}>
      <LogoSymbol
        tone={dark ? "icon" : "light"}
        className="h-[84px] w-[84px]"
      />
      <span className="text-[56px] font-bold leading-none tracking-tight">
        <span className={dark ? "text-white" : "text-navy"}>Fair</span>
        <span className={dark ? "text-[#7DD3FC]" : "text-[#0284C7]"}>uno</span>
      </span>
    </div>
  );
}

/** Rodapé com o site, sempre no mesmo lugar */
function SiteFooter({ lang, dark = false }: { lang: Lang; dark?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between border-t-2 pt-8 text-[34px] font-semibold",
        dark ? "border-white/20 text-white" : "border-line text-navy",
      )}
    >
      <span>{T.try[lang]}</span>
      <span className="flex items-center gap-3 font-mono">
        {SITE ?? BIO[lang]} <ArrowRight className="h-10 w-10" />
      </span>
    </div>
  );
}

const VERDICTS = {
  fair: {
    pt: "Justo",
    en: "Fair",
    className: "border-fair-line bg-fair-soft text-fair",
    Icon: CheckCircle2,
  },
  tourist: {
    pt: "Área turística",
    en: "Tourist area",
    className: "border-tourist-line bg-tourist-soft text-tourist",
    Icon: ShieldAlert,
  },
  abusive: {
    pt: "Gringo Tax",
    en: "Gringo Tax",
    className: "border-abusive-line bg-abusive-soft text-abusive",
    Icon: ShieldAlert,
  },
};

function VerdictStamp({
  verdict,
  lang,
  className,
}: {
  verdict: keyof typeof VERDICTS;
  lang: Lang;
  className?: string;
}) {
  const v = VERDICTS[verdict];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-3 whitespace-nowrap rounded-xl border-4 px-6 py-3 text-[40px] font-extrabold uppercase tracking-wide",
        v.className,
        className,
      )}
    >
      <v.Icon className="h-11 w-11 stroke-[2.25]" />
      {v[lang]}
    </span>
  );
}

function CoconutPost({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  return (
    <div className="flex h-full flex-col bg-navy p-[72px] text-white">
      <BrandBar dark />
      <h2 className="mt-14 text-[104px] font-extrabold leading-[0.98] tracking-tight">
        {pt ? "R$ 25 num coco?" : "R$ 25 for a coconut?"}
      </h2>
      <p className="mt-6 text-[40px] leading-snug text-white/75">
        {pt ? "Confira antes de pagar." : "Check before you pay."}
      </p>

      {/* Recibo com o carimbo, no meio do espaço livre */}
      <div className="flex flex-1 items-center">
        <div className="relative w-full rounded-3xl bg-white p-12 text-ink">
          <p className="font-mono text-[28px] uppercase tracking-widest text-ink-2">
            {pt ? "Rio de Janeiro · praia" : "Rio de Janeiro · beach"}
          </p>
          <div className="mt-6 flex items-end justify-between gap-6 border-b-2 border-dashed border-line pb-8">
            <p className="text-[52px] font-bold leading-tight">
              {pt ? "Água de coco" : "Coconut water"}
            </p>
            <p className="font-mono text-[64px] font-semibold tabular-nums">
              R$ 25,00
            </p>
          </div>
          <div className="mt-8 flex items-center justify-between gap-6">
            <div>
              <p className="font-mono text-[26px] uppercase tracking-widest text-ink-2">
                {pt ? "Preço justo" : "Fair price"}
              </p>
              <p className="mt-1 font-mono text-[48px] font-semibold text-fair tabular-nums">
                R$ 6 – 8
              </p>
            </div>
            <VerdictStamp verdict="abusive" lang={lang} className="-rotate-6" />
          </div>
        </div>
      </div>
      <div>
        <SiteFooter lang={lang} dark />
      </div>
    </div>
  );
}

function StepsPost({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const steps = [
    {
      Icon: Camera,
      title: pt ? "Tire uma foto" : "Snap the item",
      text: pt ? "A IA reconhece o produto" : "AI recognizes the product",
    },
    {
      Icon: ScanLine,
      title: pt ? "Digite o preço" : "Type the price",
      text: pt ? "O que o vendedor pediu" : "What the seller asked",
    },
    {
      Icon: CheckCircle2,
      title: pt ? "Veja o veredito" : "Get the verdict",
      text: pt
        ? "Justo, turístico ou exagerado"
        : "Fair, touristy or a rip-off",
    },
  ];
  return (
    <div className="flex h-full flex-col bg-ground p-[72px] text-ink">
      <BrandBar />
      <h2 className="mt-14 text-[92px] font-extrabold leading-[1] tracking-tight text-navy">
        {pt ? "Preço justo em 10 segundos" : "A fair price in 10 seconds"}
      </h2>
      <ol className="mt-14 space-y-7">
        {steps.map(({ Icon, title, text }, i) => (
          <li
            key={title}
            className="flex items-center gap-9 rounded-3xl border-2 border-line bg-white p-10"
          >
            <span className="font-mono text-[72px] font-semibold leading-none text-action">
              {i + 1}
            </span>
            <Icon className="h-20 w-20 shrink-0 text-navy" />
            <span>
              <span className="block text-[50px] font-bold leading-tight">
                {title}
              </span>
              <span className="mt-1 block text-[34px] text-ink-2">{text}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-auto pt-10">
        <SiteFooter lang={lang} />
      </div>
    </div>
  );
}

function WalletPost({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const fifty =
    BANKNOTES.find((n) => n.value === 50) ?? BANKNOTES[BANKNOTES.length - 1];
  const twenty = BANKNOTES.find((n) => n.value === 20) ?? BANKNOTES[0];
  return (
    <div className="flex h-full flex-col bg-white p-[72px] text-ink">
      <BrandBar />
      <h2 className="mt-14 text-[96px] font-extrabold leading-[1] tracking-tight text-navy">
        {pt ? "Qual nota eu entrego?" : "Which notes do I hand over?"}
      </h2>
      <p className="mt-6 text-[40px] text-ink-2">
        {pt ? "O app faz a conta por você." : "The app does the math for you."}
      </p>

      <div className="mt-12 rounded-3xl border-2 border-line bg-ground p-12">
        <div className="flex items-baseline justify-between">
          <p className="font-mono text-[28px] uppercase tracking-widest text-ink-2">
            {pt ? "Total" : "Total"}
          </p>
          <p className="font-mono text-[60px] font-semibold tabular-nums">
            R$ 57,50
          </p>
        </div>
        <p className="mt-8 font-mono text-[28px] uppercase tracking-widest text-ink-2">
          {pt ? "Entregue" : "Hand over"}
        </p>
        <div className="mt-5 flex items-start gap-6">
          <div className="w-1/2">
            <Banknote denom={fifty} />
          </div>
          <div className="w-1/2">
            <Banknote denom={twenty} />
          </div>
        </div>
        <div className="mt-10 flex items-center justify-between rounded-2xl bg-fair-soft px-8 py-6 text-fair">
          <span className="flex items-center gap-4 text-[40px] font-bold">
            <Check className="h-12 w-12 stroke-[3]" />{" "}
            {pt ? "Seu troco" : "Your change"}
          </span>
          <span className="font-mono text-[56px] font-semibold tabular-nums">
            R$ 12,50
          </span>
        </div>
      </div>
      <div className="mt-auto pt-10">
        <SiteFooter lang={lang} />
      </div>
    </div>
  );
}

function TripPost({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const place = PLACES.find((p) => p.id === "santorini") ?? PLACES[0];
  const days = pt
    ? [
        "Dia 1 · Oia e pôr do sol",
        "Dia 2 · Praia Vermelha",
        "Dia 3 · Passeio de barco",
      ]
    : ["Day 1 · Oia at sunset", "Day 2 · Red Beach", "Day 3 · Boat tour"];
  return (
    <div className="relative flex h-full flex-col overflow-hidden text-white">
      <img
        src={`/places/${place.id}.webp`}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: place.focus }}
      />
      <div className="absolute inset-0 bg-navy/55" />
      <div className="relative flex h-full flex-col p-[72px]">
        <BrandBar dark />
        <h2 className="mt-14 text-[100px] font-extrabold leading-[0.98] tracking-tight">
          {pt ? "Roteiro pronto em segundos" : "Your itinerary in seconds"}
        </h2>

        {/* Bilhete */}
        <div className="mt-auto overflow-hidden rounded-3xl bg-ticket text-ink">
          <div className="flex items-center justify-between bg-navy px-12 py-6 text-white">
            <span className="font-mono text-[28px] uppercase tracking-widest">
              {pt ? "Bilhete de viagem" : "Travel ticket"}
            </span>
            <span className="font-mono text-[28px]">
              7 {pt ? "dias" : "days"}
            </span>
          </div>
          <div className="flex items-center gap-8 px-12 pt-10">
            <div>
              <p className="font-mono text-[84px] font-semibold leading-none">
                GRU
              </p>
              <p className="text-[30px] text-ink-2">São Paulo</p>
            </div>
            <div className="flex flex-1 items-center gap-3 text-navy">
              <span className="flex-1 border-t-4 border-dotted border-navy/40" />
              <ArrowRight className="h-12 w-12" />
            </div>
            <div className="text-end">
              <p className="font-mono text-[84px] font-semibold leading-none">
                JTR
              </p>
              <p className="text-[30px] text-ink-2">Santorini</p>
            </div>
          </div>
          <ul className="mt-8 space-y-3 border-t-2 border-dashed border-line px-12 py-9 text-[36px] font-semibold">
            {days.map((d) => (
              <li key={d} className="flex items-center gap-4">
                <Check className="h-10 w-10 shrink-0 stroke-[3] text-fair" />{" "}
                {d}
              </li>
            ))}
          </ul>
        </div>
        <div className="-mx-[72px] -mb-[72px] mt-10 bg-navy px-[72px] pb-10 pt-2">
          <SiteFooter lang={lang} dark />
          <p className="mt-4 text-[20px] text-white/70">
            {pt ? "Foto" : "Photo"}: {place.author} ·{" "}
            {place.license === "CC0" ? "CC0" : `CC ${place.license}`} ·
            Wikimedia Commons
          </p>
        </div>
      </div>
    </div>
  );
}

function PixPost({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const facts = pt
    ? [
        "Paga por QR code ou chave",
        "Cai na hora, a qualquer hora",
        "Turista: confira antes se o seu app aceita",
      ]
    : [
        "Pay with a QR code or key",
        "Instant, 24/7",
        "Tourists: check first if your app supports it",
      ];
  return (
    <div className="flex h-full flex-col bg-[#E8F5ED] p-[72px] text-ink">
      <BrandBar />
      <p className="mt-14 font-mono text-[34px] font-semibold uppercase tracking-widest text-fair">
        {pt ? "Para o seu amigo gringo" : "Visiting Brazil?"}
      </p>
      <h2 className="mt-4 text-[110px] font-extrabold leading-[0.95] tracking-tight text-navy">
        {pt ? "Ele sabe usar Pix?" : "Meet Pix."}
      </h2>
      <p className="mt-6 text-[42px] leading-snug text-ink-2">
        {pt
          ? "No Brasil, até o milho da praia se paga com Pix."
          : "In Brazil, even beach corn is paid with Pix."}
      </p>
      <ul className="mt-12 space-y-6">
        {facts.map((f) => (
          <li
            key={f}
            className="flex items-center gap-6 rounded-3xl border-2 border-fair-line bg-white px-10 py-8 text-[42px] font-semibold"
          >
            <CheckCircle2 className="h-14 w-14 shrink-0 text-fair" /> {f}
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-10">
        <SiteFooter lang={lang} />
      </div>
    </div>
  );
}

function TipPost({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const rows: [string, string][] = pt
    ? [
        ["Moqueca", "R$ 120,00"],
        ["Caipirinha × 2", "R$ 44,00"],
        ["Água", "R$ 8,00"],
      ]
    : [
        ["Moqueca", "R$ 120.00"],
        ["Caipirinha × 2", "R$ 44.00"],
        ["Water", "R$ 8.00"],
      ];
  return (
    <div className="flex h-full flex-col bg-ground p-[72px] text-ink">
      <BrandBar />
      <h2 className="mt-14 text-[96px] font-extrabold leading-[1] tracking-tight text-navy">
        {pt ? "Os 10% já vieram na conta?" : "Is the tip already on the bill?"}
      </h2>

      <div className="mx-auto mt-12 w-[78%] rotate-[-2deg] rounded-2xl border-2 border-line bg-white px-12 py-10 font-mono text-[34px]">
        <p className="text-center text-[28px] uppercase tracking-widest text-ink-2">
          {pt ? "Conta · mesa 7" : "Bill · table 7"}
        </p>
        <div className="mt-6 space-y-3 border-b-2 border-dashed border-line pb-6">
          {rows.map(([item, value]) => (
            <p key={item} className="flex justify-between">
              <span>{item}</span>
              <span className="tabular-nums">{value}</span>
            </p>
          ))}
        </div>
        <p className="-mx-4 mt-5 flex justify-between rounded-lg bg-tourist-soft px-4 py-2 font-bold text-tourist">
          <span>{pt ? "Serviço 10%" : "Service 10%"}</span>
          <span className="tabular-nums">{pt ? "R$ 17,20" : "R$ 17.20"}</span>
        </p>
        <p className="mt-5 flex justify-between text-[40px] font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{pt ? "R$ 189,20" : "R$ 189.20"}</span>
        </p>
      </div>

      <p className="mt-12 text-[40px] leading-snug text-ink-2">
        {pt
          ? "Brasil 10% · EUA 15–20% · Japão 0%. O app mostra o costume de cada país e divide a conta."
          : "Brazil 10% · USA 15–20% · Japan 0%. The app shows each country’s custom and splits the bill."}
      </p>
      <div className="mt-auto pt-10">
        <SiteFooter lang={lang} />
      </div>
    </div>
  );
}

function QuizStory({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const place = PLACES.find((p) => p.id === "rio") ?? PLACES[0];
  const options = ["A · R$ 7", "B · R$ 15", "C · R$ 25"];
  return (
    <div className="relative h-full overflow-hidden text-white">
      <img
        src={`/places/${place.id}.webp`}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: "50% 50%" }}
      />
      <div className="absolute inset-0 bg-navy/60" />
      {/* Margens seguras do story: 250 px em cima e embaixo ficam sob os botões do Instagram */}
      <div className="relative flex h-full flex-col px-[80px] pb-[260px] pt-[240px]">
        <BrandBar dark />
        <p className="mt-16 font-mono text-[38px] font-semibold uppercase tracking-widest text-[#FCD34D]">
          {pt ? "Teste rápido" : "Quick quiz"}
        </p>
        <h2 className="mt-4 text-[110px] font-extrabold leading-[0.98] tracking-tight">
          {pt
            ? "Coco na praia do Rio: quanto é justo?"
            : "Coconut on a Rio beach: what’s fair?"}
        </h2>
        <div className="mt-auto space-y-6">
          {options.map((o) => (
            <div
              key={o}
              className="rounded-3xl bg-white px-12 py-9 font-mono text-[56px] font-semibold text-navy"
            >
              {o}
            </div>
          ))}
        </div>
        <p className="mt-8 text-[30px] text-white/80">
          {pt ? "Resposta amanhã nos stories" : "Answer tomorrow in stories"}
        </p>
      </div>
    </div>
  );
}

function LinkStory({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  return (
    <div className="flex h-full flex-col bg-navy px-[80px] pb-[260px] pt-[240px] text-white">
      <BrandBar dark />
      <p className="mt-16 font-mono text-[38px] font-semibold uppercase tracking-widest text-[#FCD34D]">
        {pt ? "Resposta: A · R$ 7" : "Answer: A · R$ 7"}
      </p>
      <h2 className="mt-4 text-[112px] font-extrabold leading-[0.98] tracking-tight">
        {pt
          ? "Nunca mais pague preço de gringo."
          : "Never pay the gringo price again."}
      </h2>
      <div className="mt-14 space-y-6 text-[44px] font-semibold">
        {[
          [ScanLine, pt ? "Preço justo pela foto" : "Fair price from a photo"],
          [WalletIcon, pt ? "Troco certo em dinheiro" : "Right change in cash"],
          [
            CheckCircle2,
            pt
              ? "Roteiro, voo, hotel e carro"
              : "Itinerary, flights, hotel, car",
          ],
        ].map(([Icon, text]) => {
          const I = Icon as typeof ScanLine;
          return (
            <p key={text as string} className="flex items-center gap-6">
              <I className="h-14 w-14 shrink-0 text-[#7DD3FC]" />{" "}
              {text as string}
            </p>
          );
        })}
      </div>
      {/* Lugar da figurinha de link */}
      <div className="mt-auto grid h-[180px] place-items-center rounded-3xl border-4 border-dashed border-white/40 font-mono text-[34px] text-white/60">
        {pt ? "figurinha de link aqui" : "link sticker here"}
      </div>
      <p className="mt-8 text-center font-mono text-[40px] font-semibold">
        {SITE ?? BIO[lang]}
      </p>
    </div>
  );
}

/** Abas que hoje a pessoa abre para planejar uma viagem: somem dentro do Fairuno */
const TABS = {
  pt: ["Passagens", "Hotel", "Câmbio", "Roteiro", "Aluguel de carro", "Gorjeta", "Preço justo?", "Mapa", "Pix?", "Clima"],
  en: ["Flights", "Hotel", "Exchange", "Itinerary", "Car rental", "Tipping", "Fair price?", "Map", "Pix?", "Weather"],
};

function TeaserPost({ lang, format }: { lang: Lang; format: Format }) {
  const pt = lang === "pt";
  const story = format === "story";
  return (
    <div
      className={cn(
        "relative flex h-full flex-col overflow-hidden bg-navy text-white",
        story ? "px-[80px] pb-[260px] pt-[240px]" : "p-[72px]",
      )}
    >
      {/* Rota pontilhada com o avião atravessando a peça */}
      <svg aria-hidden viewBox="0 0 1080 600" className={cn("pointer-events-none absolute inset-x-0 w-full", story ? "top-[470px]" : "top-[300px]")}>
        <path d="M-40 520 C 260 520, 360 120, 640 200 S 980 380, 1140 80" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="5" strokeDasharray="2 16" strokeLinecap="round" />
        <g transform="translate(1000 150) rotate(-38) scale(3.4) translate(-12 -12)">
          <path d={PLANE_PATH} fill="#F59E0B" />
        </g>
      </svg>

      <BrandBar dark />

      {/* As abas de hoje, riscadas */}
      <div className={cn("relative flex flex-wrap", story ? "mt-20 gap-4" : "mt-12 gap-3")}>
        {TABS[lang].map((tab, i) => (
          <span
            key={tab}
            className={cn("rounded-full border-2 border-white/25 font-semibold text-white/45 line-through decoration-[#F59E0B] decoration-[4px]", story ? "px-7 py-3 text-[34px]" : "px-6 py-2 text-[30px]")}
            style={{ transform: `rotate(${[-3, 2, -1, 3, -2, 1, -3, 2, 0, -2][i]}deg)` }}
          >
            {tab}
          </span>
        ))}
      </div>

      <div className="relative mt-auto pt-12">
        <span className="inline-block rounded-lg bg-[#F59E0B] px-6 py-2 font-mono text-[38px] font-bold uppercase tracking-[0.2em] text-navy">
          {pt ? "Em breve" : "Coming soon"}
        </span>
        <h2 className={cn("mt-8 font-extrabold leading-[0.98] tracking-tight", story ? "text-[112px]" : "text-[88px]")}>
          {pt ? "Você nunca mais vai planejar uma viagem do mesmo jeito." : "You’ll never plan a trip the same way again."}
        </h2>
        <p className="mt-6 text-[38px] leading-snug text-white/75">
          {pt ? "Tudo o que hoje fica em 10 abas, num lugar só." : "Everything that lives in 10 tabs today, in one place."}
        </p>
      </div>

      {story ? (
        <div className="relative mt-14 grid h-[170px] place-items-center rounded-3xl border-4 border-dashed border-white/30 font-mono text-[32px] text-white/55">
          {pt ? "contagem regressiva aqui" : "countdown sticker here"}
        </div>
      ) : (
        <div className="relative mt-10 flex items-center justify-between border-t-2 border-white/20 pt-8 text-[34px] font-semibold">
          <span>{pt ? "Ative as notificações" : "Turn on notifications"}</span>
          <span className="font-mono text-[#F59E0B]">fairuno</span>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Página                                                              */
/* ------------------------------------------------------------------ */

function Frame({
  piece,
  lang,
  scale,
}: {
  piece: Piece;
  lang: Lang;
  scale: number;
}) {
  const [w, h] = SIZE[piece.format];
  return (
    <div
      style={{ width: w * scale, height: h * scale }}
      className="overflow-hidden rounded-xl border border-line bg-white"
    >
      <div
        data-piece={piece.id}
        style={{
          width: w,
          height: h,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
        className="font-sans"
      >
        {piece.render(lang)}
      </div>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        });
      }}
      className="inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-navy hover:bg-ground"
    >
      {done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {done ? "Copiado" : "Copiar legenda"}
    </button>
  );
}

export function MktInstagram() {
  const params = new URLSearchParams(window.location.search);
  const only = params.get("only");
  const [lang, setLang] = useState<Lang>(
    params.get("lang") === "en" ? "en" : "pt",
  );

  useEffect(() => {
    document.title = "mkt instagram · Fairuno";
  }, []);

  // Uma peça só, em tamanho real (para gerar o PNG)
  const single = only ? PIECES.find((p) => p.id === only) : null;
  if (single) {
    const [w, h] = SIZE[single.format];
    return (
      <div
        data-piece={single.id}
        style={{ width: w, height: h }}
        className="overflow-hidden font-sans"
      >
        {single.render(lang)}
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-ground px-6 py-10 text-ink">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">mkt instagram</h1>
            <p className="mt-1 text-ink-2">
              Posts do feed (1080×1350) e stories (1080×1920). Os PNGs ficam em{" "}
              <code className="font-mono text-sm">Marketing/instagram</code>.
            </p>
          </div>
          <div role="radiogroup" aria-label="Idioma" className="flex gap-2">
            {(["pt", "en"] as const).map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={lang === l}
                onClick={() => setLang(l)}
                className={cn(
                  "h-11 rounded-full border px-5 text-sm font-semibold",
                  lang === l
                    ? "border-action bg-action-soft text-action"
                    : "border-line bg-white text-ink-2",
                )}
              >
                {l === "pt" ? "Português" : "English"}
              </button>
            ))}
          </div>
        </div>

        {(["feed", "story"] as const).map((format) => (
          <section key={format} className="mt-10">
            <h2 className="text-xl font-bold">
              {format === "feed" ? "Feed" : "Stories"}
            </h2>
            <div className="mt-4 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {PIECES.filter((p) => p.format === format).map((piece) => (
                <article key={piece.id} className="panel flex flex-col p-4">
                  <Frame
                    piece={piece}
                    lang={lang}
                    scale={format === "feed" ? 0.3 : 0.28}
                  />
                  <p className="mt-4 font-mono text-xs text-ink-2">
                    {piece.id}-{lang}.png
                  </p>
                  <h3 className="font-bold">{piece.title[lang]}</h3>
                  <p className="mt-2 flex-1 whitespace-pre-line text-sm text-ink-2">
                    {piece.caption[lang]}
                  </p>
                  <div className="mt-4">
                    <CopyButton text={piece.caption[lang]} />
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
