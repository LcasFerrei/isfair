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
import { IconConfetti, IconCreditCard, IconDownload, IconEye, IconGift, IconHandStop } from "@tabler/icons-react";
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

/* ------------------------------------------------------------------ */
/* Contagem regressiva: um post por dia, de 25/12 até o lançamento     */
/* ------------------------------------------------------------------ */

const LAUNCH = { pt: "01 JAN 2027", en: "JAN 01 2027" };

interface CountdownDay {
  /** Dia do mês em que o post vai ao ar (25 a 31 de dezembro; 1 = 1º de janeiro) */
  day: number;
  /** Dias que faltam para o lançamento */
  left: number;
  special?: "xmas" | "eve" | "launch";
  kicker: Record<Lang, string>;
  headline: Record<Lang, string>;
  sub: Record<Lang, string>;
  caption: Record<Lang, string>;
}

const TAGS = {
  pt: "#fairuno #contagemregressiva #viagem #dicasdeviagem #planejamentodeviagem",
  en: "#fairuno #countdown #travel #traveltips #travelplanning",
};

const COUNTDOWN: CountdownDay[] = [
  {
    day: 25,
    left: 7,
    special: "xmas",
    kicker: { pt: "Feliz Natal", en: "Merry Christmas" },
    headline: {
      pt: "O presente de quem viaja chega em 7 dias.",
      en: "Every traveler’s gift arrives in 7 days.",
    },
    sub: {
      pt: "Embrulhado, com laço, e decola no dia 1º.",
      en: "Wrapped, ribboned, and taking off on Jan 1.",
    },
    caption: {
      pt: `Feliz Natal! 🎄

O presente de quem viaja já está embrulhado. Falta só uma semana para abrir.

Dia 01/01 o Fairuno decola. ✈️ Ative as notificações para não perder.`,
      en: `Merry Christmas! 🎄

Every traveler's gift is already wrapped. Just one week until you can open it.

On Jan 1, Fairuno takes off. ✈️ Turn on notifications so you don't miss it.`,
    },
  },
  {
    day: 26,
    left: 6,
    kicker: { pt: "26 DEZ", en: "DEC 26" },
    headline: {
      pt: "Nunca mais pague preço de turista.",
      en: "Never pay tourist prices again.",
    },
    sub: {
      pt: "Uma foto e você sabe se o preço é justo.",
      en: "One photo tells you if the price is fair.",
    },
    caption: {
      pt: `Faltam 6 dias. ⏳

Coco, táxi, lembrancinha: com uma foto você vai saber na hora se o preço é justo ou se é "preço de gringo".

Dia 01/01 no ar.`,
      en: `6 days to go. ⏳

Coconut, taxi, souvenir: one photo and you'll know right away if the price is fair or a tourist trap.

Live on Jan 1.`,
    },
  },
  {
    day: 27,
    left: 5,
    kicker: { pt: "27 DEZ", en: "DEC 27" },
    headline: {
      pt: "Câmbio, gorjeta e Pix: chegue sabendo.",
      en: "Exchange, tips and payments: arrive ready.",
    },
    sub: {
      pt: "As regras de cada país, antes de embarcar.",
      en: "Each country’s rules, before you board.",
    },
    caption: {
      pt: `Faltam 5 dias. ⏳

Quanto vale a moeda? Gorjeta vem na conta? Dá para pagar com celular? Você vai chegar sabendo tudo isso.

Dia 01/01 no ar.`,
      en: `5 days to go. ⏳

What's the rate? Is the tip on the bill? Can you pay by phone? You'll land knowing all of it.

Live on Jan 1.`,
    },
  },
  {
    day: 28,
    left: 4,
    kicker: { pt: "28 DEZ", en: "DEC 28" },
    headline: {
      pt: "Troco certo, em qualquer moeda.",
      en: "The right change, in any currency.",
    },
    sub: {
      pt: "Sua carteira mostra quais notas entregar.",
      en: "Your wallet shows which notes to hand over.",
    },
    caption: {
      pt: `Faltam 4 dias. ⏳

Nada de ficar contando notas desconhecidas na fila. O Fairuno mostra quais notas entregar e quanto de troco esperar.

Dia 01/01 no ar.`,
      en: `4 days to go. ⏳

No more counting unfamiliar notes in line. Fairuno shows which notes to hand over and how much change to expect.

Live on Jan 1.`,
    },
  },
  {
    day: 29,
    left: 3,
    kicker: { pt: "29 DEZ", en: "DEC 29" },
    headline: {
      pt: "Seu roteiro inteiro num bilhete só.",
      en: "Your whole itinerary on one ticket.",
    },
    sub: {
      pt: "Dia a dia, feito com IA, do seu jeito.",
      en: "Day by day, built with AI, your way.",
    },
    caption: {
      pt: `Faltam 3 dias. ⏳

Diga para onde vai e quantos dias fica. O roteiro sai pronto, dia a dia, como um bilhete de viagem.

Dia 01/01 no ar.`,
      en: `3 days to go. ⏳

Tell it where you're going and for how long. Your itinerary comes out ready, day by day, like a travel ticket.

Live on Jan 1.`,
    },
  },
  {
    day: 30,
    left: 2,
    kicker: { pt: "30 DEZ", en: "DEC 30" },
    headline: {
      pt: "Passagem, hotel e carro sem abrir 10 abas.",
      en: "Flights, hotel and car without 10 tabs.",
    },
    sub: {
      pt: "E suas reservas salvas na sua conta.",
      en: "And your bookings saved to your account.",
    },
    caption: {
      pt: `Faltam 2 dias. ⏳

Busque passagem, hotel e aluguel de carro no mesmo lugar e guarde suas reservas para ver em qualquer aparelho.

Dia 01/01 no ar.`,
      en: `2 days to go. ⏳

Search flights, hotels and car rentals in one place, and keep your bookings on any device.

Live on Jan 1.`,
    },
  },
  {
    day: 31,
    left: 1,
    special: "eve",
    kicker: { pt: "Último dia de 2026", en: "Last day of 2026" },
    headline: {
      pt: "Ano novo, viagem nova. É amanhã.",
      en: "New year, new trips. It’s tomorrow.",
    },
    sub: {
      pt: "Faça a contagem com a gente: o Fairuno decola à meia-noite.",
      en: "Count down with us: Fairuno takes off at midnight.",
    },
    caption: {
      pt: `Falta 1 dia! 🥂

Enquanto você faz a lista de viagens de 2027, a gente aperta os cintos. Amanhã o Fairuno decola.

Feliz Ano Novo! ✨`,
      en: `1 day to go! 🥂

While you write your 2027 travel list, we're fastening our seatbelts. Tomorrow Fairuno takes off.

Happy New Year! ✨`,
    },
  },
  {
    day: 1,
    left: 0,
    special: "launch",
    kicker: { pt: "Feliz 2027", en: "Happy 2027" },
    headline: {
      pt: "Chegou. Embarque liberado.",
      en: "It’s here. Now boarding.",
    },
    sub: {
      pt: "Grátis, direto no navegador. Experimente hoje.",
      en: "Free, right in your browser. Try it today.",
    },
    caption: {
      pt: `Chegou! ✈️

O Fairuno está no ar: preço justo por foto, carteira com troco certo, câmbio, gorjeta, roteiro com IA, passagens, hotel e carro. Tudo num lugar só.

Grátis e sem baixar nada. 👉 Link na bio

Feliz 2027 e boas viagens!`,
      en: `It's here! ✈️

Fairuno is live: fair prices from a photo, a wallet with the right change, exchange rates, tipping, AI itineraries, flights, hotels and cars. All in one place.

Free, nothing to download. 👉 Link in bio

Happy 2027 and safe travels!`,
    },
  },
];

const pad2 = (n: number) => String(n).padStart(2, "0");

const COUNTDOWN_PIECES: Piece[] = COUNTDOWN.flatMap((d) =>
  (["feed", "story"] as const).map((format) => ({
    id: `contagem-${pad2(d.day)}${format === "story" ? "-story" : ""}`,
    format,
    title: {
      pt: `${format === "story" ? "Story" : "Feed"}: ${d.left ? `faltam ${d.left}` : "lançamento"} (${pad2(d.day)}/${d.day === 1 ? "01" : "12"})`,
      en: `${format === "story" ? "Story" : "Feed"}: ${d.left ? `${d.left} to go` : "launch"} (${d.day === 1 ? "01" : "12"}/${pad2(d.day)})`,
    },
    caption:
      format === "feed"
        ? { pt: `${d.caption.pt}\n\n${TAGS.pt}`, en: `${d.caption.en}\n\n${TAGS.en}` }
        : {
            pt: "Poste no mesmo dia do post do feed. Dá para pôr a figurinha de contagem regressiva ou de link no espaço de baixo.",
            en: "Post on the same day as the feed post. Add the countdown or link sticker in the bottom space.",
          },
    render: (lang: Lang) => <CountdownPost lang={lang} format={format} d={d} />,
  })),
);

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
  ...COUNTDOWN_PIECES,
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
  {
    id: "09-maquininha",
    format: "feed",
    title: {
      pt: "Notícia: amendoim de R$ 20, quase R$ 80 mil na maquininha",
      en: "News: R$ 20 peanuts, almost R$ 80,000 on the card machine",
    },
    caption: {
      pt: `🥜 Um pacote de amendoim de R$ 20. Quase R$ 80 mil na maquininha.

Aconteceu em Copacabana. Segundo a Polícia Civil, um homem foi preso em flagrante no dia de Natal. Ele chefiava um grupo que aplicava o golpe da maquininha em turistas estrangeiros na Zona Sul do Rio. (Fonte: g1 Rio, 26/12/2026)

Como não cair nessa:
✅ Pergunte o preço antes de pedir
✅ Confira o valor na tela antes de digitar a senha
✅ Não deixe o cartão sair da sua mão

O Fairuno mostra na hora quanto é o preço justo, em qualquer cidade do mundo. Chega em 01/01/2027. ✈️

👉 Link na bio
Marque aquele amigo que vem pro Rio 👇

#golpe #golpedamaquininha #copacabana #riodejaneiro #turismo #dicasdeviagem #fairuno`,
      en: `🥜 A R$ 20 bag of peanuts. Almost R$ 80,000 on the card machine.

It happened in Copacabana, Rio. According to the Civil Police, a man was arrested on Christmas Day. He led a group running card machine scams on foreign tourists in Rio's South Zone. (Source: g1 Rio, Dec 26, 2026)

How to stay safe:
✅ Ask the price before you order
✅ Check the amount on the screen before entering your PIN
✅ Never let your card leave your hand

Fairuno shows you the fair price instantly, in any city in the world. Launching Jan 1, 2027. ✈️

👉 Link in bio
Tag a friend who's visiting Rio 👇

#travelscam #riodejaneiro #copacabana #brazil #traveltips #travelbrazil #fairuno`,
    },
    render: (lang) => <ScamPost lang={lang} />,
  },
];

/* ------------------------------------------------------------------ */
/* Carnaval 2027 (6 a 9 de fevereiro): série para postar em fevereiro */
/* ------------------------------------------------------------------ */

const CARNIVAL_TAGS = {
  pt: "#carnaval #carnaval2027 #bloquinho #folia #viagem #dicasdeviagem #fairuno",
  en: "#carnival #brazilcarnival #carnaval2027 #travelbrazil #traveltips #fairuno",
};

const CARNIVAL_PIECES: Piece[] = [
  {
    id: "carnaval-01-destinos",
    format: "feed",
    title: { pt: "Carnaval: onde vai ser o seu?", en: "Carnival: where will you be?" },
    caption: {
      pt: `Rio, Salvador, Recife e Olinda ou São Paulo: onde vai ser o seu Carnaval? 🎉

Cada cidade pula de um jeito: blocos e Sapucaí, trio elétrico, frevo e bonecos gigantes, megablocos.

Já decidiu? No Fairuno você monta o roteiro com IA e busca passagem e hotel no mesmo lugar.

Conta nos comentários qual é o seu 👇

${CARNIVAL_TAGS.pt}`,
      en: `Rio, Salvador, Recife & Olinda or São Paulo: where will you spend Carnival? 🎉

Every city celebrates its own way: street blocos and the Sambadrome, trios elétricos, frevo and giant puppets, huge street parties.

Made up your mind? On Fairuno you build the itinerary with AI and search flights and hotels in the same place.

Tell us yours in the comments 👇

${CARNIVAL_TAGS.en}`,
    },
    render: (lang) => <CarnivalCitiesPost lang={lang} />,
  },
  {
    id: "carnaval-02-checklist",
    format: "feed",
    title: { pt: "Carnaval: checklist do folião", en: "Carnival: checklist" },
    caption: {
      pt: `Checklist do folião ✅

Salva este post e confere antes de sair para o bloco. Marca quem sempre esquece alguma coisa 😅

${CARNIVAL_TAGS.pt}`,
      en: `Carnival checklist ✅

Save this post and check it before heading out to the street party. Tag the friend who always forgets something 😅

${CARNIVAL_TAGS.en}`,
    },
    render: (lang) => <CarnivalChecklistPost lang={lang} />,
  },
  {
    id: "carnaval-03-dinheiro",
    format: "feed",
    title: { pt: "Carnaval: notas pequenas no bloco", en: "Carnival: small notes" },
    caption: {
      pt: `Bloco não tem troco para R$ 100 💸

No meio da multidão, leve notas de 2, 5, 10 e 20 e divida o dinheiro em mais de um bolso.

Na hora de pagar, a carteira do Fairuno mostra quais notas entregar e quanto de troco esperar.

${CARNIVAL_TAGS.pt}`,
      en: `Nobody at a street party has change for R$ 100 💸

In the crowd, carry R$ 2, 5, 10 and 20 notes and split your cash between pockets.

When you pay, Fairuno's wallet shows which notes to hand over and how much change to expect.

${CARNIVAL_TAGS.en}`,
    },
    render: (lang) => <CarnivalCashPost lang={lang} />,
  },
  {
    id: "carnaval-04-precos",
    format: "feed",
    title: { pt: "Carnaval: quanto é justo no bloco?", en: "Carnival: what's fair at a bloco?" },
    caption: {
      pt: `Quanto é justo pagar no bloco? 🧐

Água, picolé, lata: o preço muda de uma esquina para a outra, e no Carnaval sobe mais ainda.

Com o Fairuno você tira uma foto, digita o preço e vê na hora se é justo, de área turística ou Gringo Tax.

Valores de referência, podem variar por cidade e bloco.

${CARNIVAL_TAGS.pt}`,
      en: `What's a fair price at a Carnival street party? 🧐

Water, popsicles, beer: prices change from one corner to the next, and go up even more during Carnival.

With Fairuno, snap a photo, type the price and instantly see if it's fair, touristy or Gringo Tax.

Reference prices, they vary by city and party.

${CARNIVAL_TAGS.en}`,
    },
    render: (lang) => <CarnivalPricesPost lang={lang} />,
  },
  {
    id: "carnaval-story-contagem",
    format: "story",
    title: { pt: "Story: falta pouco pro Carnaval", en: "Story: Carnival is almost here" },
    caption: {
      pt: 'Poste no fim de janeiro ou começo de fevereiro. Coloque a figurinha de "Contagem regressiva" do Instagram (até 6/2) no espaço de baixo.',
      en: 'Post in late January or early February. Put Instagram\'s "Countdown" sticker (to Feb 6) in the bottom space.',
    },
    render: (lang) => <CarnivalCountdownStory lang={lang} />,
  },
  {
    id: "carnaval-story-quiz",
    format: "story",
    title: { pt: "Story: quiz da água no bloco", en: "Story: water price quiz" },
    caption: {
      pt: 'Use a figurinha de "Teste" em cima das três opções (resposta certa: A). No dia seguinte, poste o story com a resposta e o link.',
      en: 'Put the "Quiz" sticker over the three options (right answer: A). Next day, post the story with the answer and the link.',
    },
    render: (lang) => <CarnivalQuizStory lang={lang} />,
  },
  {
    id: "carnaval-story-resposta",
    format: "story",
    title: { pt: "Story: resposta do quiz com link", en: "Story: quiz answer with link" },
    caption: {
      pt: 'Poste no dia seguinte ao quiz. Coloque a figurinha de "Link" no espaço marcado.',
      en: 'Post the day after the quiz. Place the "Link" sticker on the marked spot.',
    },
    render: (lang) => <CarnivalAnswerStory lang={lang} />,
  },
];

PIECES.push(...CARNIVAL_PIECES);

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

/** Notícia real (g1 Rio, 26/12/2026): amendoim de R$ 20 cobrado como quase R$ 80 mil na maquininha */
function ScamPost({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const tips = pt
    ? [
        { Icon: IconEye, text: "Confira o valor na tela antes da senha" },
        { Icon: IconHandStop, text: "Não deixe o cartão sair da sua mão" },
        { Icon: ScanLine, text: "Saiba o preço justo antes de pagar" },
      ]
    : [
        { Icon: IconEye, text: "Check the screen before your PIN" },
        { Icon: IconHandStop, text: "Never let your card leave your hand" },
        { Icon: ScanLine, text: "Know the fair price before you pay" },
      ];
  return (
    <div className="flex h-full flex-col bg-navy p-[72px] text-white">
      <div className="flex items-center justify-between">
        <BrandBar dark />
        <span className="rounded-lg bg-abusive px-5 py-2 font-mono text-[26px] font-bold uppercase tracking-widest">
          {pt ? "Caso real" : "True story"}
        </span>
      </div>
      <h2 className="mt-12 text-[84px] font-extrabold leading-[1.02] tracking-tight">
        {pt ? "Amendoim de R$ 20." : "R$ 20 peanuts."}
        <br />
        <span className="text-amber-400">{pt ? "Quase R$ 80 mil" : "Almost R$ 80,000"}</span>
        <br />
        {pt ? "na maquininha." : "on the card machine."}
      </h2>

      {/* Recibo: o preço do amendoim e o que foi cobrado */}
      <div className="relative mt-12 rounded-3xl bg-white p-10 text-ink">
        <p className="flex items-center gap-3 font-mono text-[26px] uppercase tracking-widest text-ink-2">
          <IconCreditCard className="h-9 w-9" stroke={2} />
          {pt ? "Copacabana · Rio de Janeiro" : "Copacabana · Rio de Janeiro"}
        </p>
        <div className="mt-6 flex items-end justify-between gap-6 border-b-2 border-dashed border-line pb-6">
          <p className="text-[44px] font-bold leading-tight">{pt ? "Pacote de amendoim" : "Bag of peanuts"}</p>
          <p className="font-mono text-[52px] font-semibold tabular-nums">R$ 20</p>
        </div>
        <div className="mt-6 flex items-end justify-between gap-6">
          <p className="text-[36px] font-semibold leading-tight text-ink-2">{pt ? "Cobrado do turista" : "Charged to the tourist"}</p>
          <p className="font-mono text-[52px] font-bold text-abusive tabular-nums">{pt ? "≈ R$ 80.000" : "≈ R$ 80,000"}</p>
        </div>
        <span className="absolute -right-4 -top-8 rotate-6 rounded-xl border-4 border-abusive-line bg-abusive-soft px-6 py-2 text-[40px] font-extrabold uppercase tracking-wide text-abusive">
          {pt ? "Golpe" : "Scam"}
        </span>
      </div>

      <ul className="mt-12 flex flex-1 flex-col justify-center gap-5">
        {tips.map(({ Icon, text }) => (
          <li key={text} className="flex items-center gap-5 text-[38px] font-semibold leading-tight">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/10 text-amber-400">
              <Icon className="h-10 w-10" stroke={2} />
            </span>
            {text}
          </li>
        ))}
      </ul>

      <p className="mb-5 mt-8 text-[24px] text-white/55">{pt ? "Fonte: g1 Rio, 26/12/2026" : "Source: g1 Rio, Dec 26, 2026"}</p>
      <SiteFooter lang={lang} dark />
    </div>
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

/** Placa de embarque: dígitos em "split-flap", com o vinco no meio */
function FlapTiles({ text, big }: { text: string; big: boolean }) {
  const many = text.length > 2;
  return (
    <div className="flex gap-4">
      {text.split("").map((ch, i) => (
        <span
          key={i}
          className={cn(
            "relative grid place-items-center overflow-hidden rounded-2xl border-2 border-white/15 bg-white/[0.07] font-mono font-bold text-[#F59E0B]",
            many
              ? big ? "h-[230px] w-[170px] text-[160px]" : "h-[190px] w-[140px] text-[130px]"
              : big ? "h-[330px] w-[240px] text-[250px]" : "h-[260px] w-[190px] text-[200px]",
          )}
        >
          {ch}
          <span className="absolute inset-x-0 top-1/2 h-[4px] -translate-y-1/2 bg-navy" />
        </span>
      ))}
    </div>
  );
}

function CountdownPost({ lang, format, d }: { lang: Lang; format: Format; d: CountdownDay }) {
  const pt = lang === "pt";
  const story = format === "story";
  const launch = d.special === "launch";
  const KickerIcon = d.special === "xmas" ? IconGift : d.special ? IconConfetti : null;
  /* O avião anda na rota: 7 dias antes fica no começo, no lançamento chega ao fim */
  const progress = (7 - d.left) / 7;
  return (
    <div
      className={cn(
        "relative flex h-full flex-col overflow-hidden bg-navy text-white",
        story ? "px-[80px] pb-[260px] pt-[240px]" : "p-[72px]",
      )}
    >
      <div className="flex items-center justify-between">
        <BrandBar dark />
        <span
          className={cn(
            "flex items-center gap-3 rounded-lg px-5 py-2 font-mono text-[30px] font-bold uppercase tracking-[0.12em]",
            d.special ? "bg-[#F59E0B] text-navy" : "border-2 border-white/30 text-white/80",
          )}
        >
          {KickerIcon && <KickerIcon className="h-9 w-9" />}
          {d.kicker[lang]}
        </span>
      </div>

      <div className={cn("flex flex-col items-start", story ? "mt-24" : "mt-14")}>
        <FlapTiles text={launch ? (pt ? "HOJE" : "NOW") : pad2(d.left)} big={story} />
        <p className="mt-6 font-mono text-[34px] font-semibold uppercase tracking-[0.2em] text-white/70">
          {launch
            ? pt ? "Portões abertos" : "Gates open"
            : d.left === 1
              ? pt ? "Dia para o embarque" : "Day to boarding"
              : pt ? "Dias para o embarque" : "Days to boarding"}
        </p>
      </div>

      {/* Rota do dia 25 até o lançamento, com o avião na posição de hoje */}
      <div className={cn("relative", story ? "mt-20" : "mt-12")}>
        <div className="relative h-[60px]">
          <span className="absolute inset-x-0 top-1/2 border-t-[5px] border-dotted border-white/30" />
          <span
            className="absolute start-0 top-1/2 border-t-[5px] border-[#F59E0B]"
            style={{ width: `${progress * 100}%` }}
          />
          {Array.from({ length: 8 }, (_, i) => (
            <span
              key={i}
              className={cn(
                "absolute top-1/2 h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full",
                i / 7 <= progress ? "bg-[#F59E0B]" : "bg-white/30",
              )}
              style={{ left: `${(i / 7) * 100}%` }}
            />
          ))}
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="absolute top-1/2 h-[76px] w-[76px] -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${progress * 100}%` }}
          >
            <circle cx="12" cy="12" r="11" fill="#0B2545" className="fill-navy" />
            <path d={PLANE_PATH} fill="#F59E0B" />
          </svg>
        </div>
        <div className="mt-3 flex justify-between font-mono text-[26px] font-semibold text-white/55">
          <span>{pt ? "25 DEZ" : "DEC 25"}</span>
          <span className="text-[#F59E0B]">{LAUNCH[lang]}</span>
        </div>
      </div>

      <div className="mt-auto pt-10">
        <h2 className={cn("font-extrabold leading-[1.02] tracking-tight", story ? "text-[100px]" : "text-[78px]")}>
          {d.headline[lang]}
        </h2>
        <p className="mt-6 text-[38px] leading-snug text-white/75">{d.sub[lang]}</p>
      </div>

      {story ? (
        <div className="mt-14 grid h-[170px] place-items-center rounded-3xl border-4 border-dashed border-white/30 font-mono text-[32px] text-white/55">
          {launch
            ? pt ? "figurinha de link aqui" : "link sticker here"
            : pt ? "contagem regressiva aqui" : "countdown sticker here"}
        </div>
      ) : (
        <div className="mt-10 flex items-center justify-between border-t-2 border-white/20 pt-8 text-[34px] font-semibold">
          <span>
            {launch ? (pt ? "Experimente grátis" : "Try it free") : pt ? "Ative as notificações" : "Turn on notifications"}
          </span>
          <span className="font-mono text-[#F59E0B]">{launch ? (SITE ?? BIO[lang]) : "fairuno"}</span>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Carnaval: desenho                                                   */
/* ------------------------------------------------------------------ */

const FOLIA = ["#F59E0B", "#EC4899", "#22C55E", "#38BDF8", "#A855F7", "#FACC15"];

/** Confete e serpentina nos cantos; sempre o mesmo desenho (gerador com semente fixa) */
function Confetti({ height, seed = 7, dense = false }: { height: number; seed?: number; dense?: boolean }) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const bits: ReactNode[] = [];
  const total = dense ? 150 : 90;
  for (let i = 0; bits.length < total && i < 3000; i++) {
    const x = rnd() * 1080;
    const y = rnd() * height;
    // Só nas bordas e no canto de cima à direita, longe dos textos
    const corner = x > 720 && y < 250;
    const edge = x < 40 || x > 1040 || y > height - 40;
    if (!corner && !edge) continue;
    const color = FOLIA[Math.floor(rnd() * FOLIA.length)];
    const rot = Math.round(rnd() * 180);
    if (rnd() < 0.55) {
      bits.push(<rect key={i} x={x} y={y} width={14} height={26} rx={3} fill={color} transform={`rotate(${rot} ${x} ${y})`} />);
    } else {
      bits.push(<circle key={i} cx={x} cy={y} r={7 + rnd() * 5} fill={color} />);
    }
  }
  return (
    <svg aria-hidden viewBox={`0 0 1080 ${height}`} className="pointer-events-none absolute inset-0 h-full w-full">
      <path d="M760 -20 C 820 70, 720 110, 810 170 S 980 200, 1100 250" fill="none" stroke="#EC4899" strokeWidth="9" strokeLinecap="round" />
      <path d="M880 -20 C 930 50, 870 100, 960 140 S 1060 170, 1100 100" fill="none" stroke="#FACC15" strokeWidth="9" strokeLinecap="round" />
      {bits}
    </svg>
  );
}

function CarnivalKicker({ lang }: { lang: Lang }) {
  return (
    <span className="inline-flex items-center gap-3 rounded-lg bg-[#F59E0B] px-5 py-2 font-mono text-[30px] font-bold uppercase tracking-[0.12em] text-navy">
      <IconConfetti className="h-9 w-9" />
      {lang === "pt" ? "Carnaval 2027" : "Carnival 2027"}
    </span>
  );
}

function CarnivalCitiesPost({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const cities = [
    { name: "Rio de Janeiro", uf: "RJ", color: FOLIA[1], text: pt ? "Blocos de rua e desfile na Sapucaí" : "Street blocos and the Sambadrome parade" },
    { name: "Salvador", uf: "BA", color: FOLIA[0], text: pt ? "Trios elétricos nos circuitos" : "Trios elétricos along the circuits" },
    { name: "Recife e Olinda", uf: "PE", color: FOLIA[2], text: pt ? "Frevo, maracatu e bonecos gigantes" : "Frevo, maracatu and giant puppets" },
    { name: "São Paulo", uf: "SP", color: FOLIA[3], text: pt ? "Megablocos e desfile no Anhembi" : "Huge blocos and the Anhembi parade" },
  ];
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-navy p-[72px] text-white">
      <Confetti height={1350} />
      <div className="relative flex h-full flex-col">
        <BrandBar dark />
        <div className="mt-14">
          <CarnivalKicker lang={lang} />
        </div>
        <h2 className="mt-6 text-[92px] font-extrabold leading-[0.98] tracking-tight">
          {pt ? "Onde vai ser o seu Carnaval?" : "Where will you spend Carnival?"}
        </h2>
        <div className="mt-10 grid grid-cols-2 gap-5">
          {cities.map((c) => (
            <div key={c.name} className="overflow-hidden rounded-3xl bg-white text-ink">
              <div className="h-[18px]" style={{ background: c.color }} />
              <div className="px-8 py-7">
                <p className="font-mono text-[26px] font-semibold uppercase tracking-widest text-ink-2">{c.uf}</p>
                <p className="mt-1 text-[46px] font-extrabold leading-tight text-navy">{c.name}</p>
                <p className="mt-3 text-[30px] leading-snug text-ink-2">{c.text}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-8 text-[38px] leading-snug text-white/80">
          {pt ? "Roteiro com IA, passagem e hotel num lugar só." : "AI itinerary, flights and hotel in one place."}
        </p>
        <div className="mt-auto pt-8">
          <SiteFooter lang={lang} dark />
        </div>
      </div>
    </div>
  );
}

function CarnivalChecklistPost({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const items = pt
    ? [
        "Documento com foto (ou a versão digital)",
        "Dinheiro em notas pequenas",
        "Protetor solar e água",
        "Celular na pochete, por dentro da roupa",
        "Ponto de encontro combinado com o grupo",
        "Roteiro dos blocos salvo no celular",
        "Carregador portátil",
      ]
    : [
        "Photo ID (or a digital copy)",
        "Cash in small notes",
        "Sunscreen and water",
        "Phone in a pouch under your clothes",
        "A meeting point agreed with your group",
        "Your party itinerary saved on your phone",
        "Power bank",
      ];
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-ground p-[72px] text-ink">
      <Confetti height={1350} seed={11} />
      <div className="relative flex h-full flex-col">
        <BrandBar />
        <div className="mt-12">
          <CarnivalKicker lang={lang} />
        </div>
        <h2 className="mt-6 text-[96px] font-extrabold leading-[0.98] tracking-tight text-navy">
          {pt ? "Checklist do folião" : "Carnival checklist"}
        </h2>
        <ul className="mt-10 space-y-6 rounded-3xl border-2 border-line bg-white px-10 py-10">
          {items.map((item, i) => (
            <li key={item} className="flex items-center gap-6 text-[40px] font-semibold leading-tight">
              <span
                className="grid h-[56px] w-[56px] shrink-0 place-items-center rounded-xl text-white"
                style={{ background: FOLIA[i % FOLIA.length] === "#FACC15" ? "#0D6832" : FOLIA[i % FOLIA.length] }}
              >
                <Check className="h-9 w-9 stroke-[3.5]" />
              </span>
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-8">
          <SiteFooter lang={lang} />
        </div>
      </div>
    </div>
  );
}

function CarnivalCashPost({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const small = [2, 5, 10, 20].map((v) => BANKNOTES.find((n) => n.value === v) ?? BANKNOTES[0]);
  const hundred = BANKNOTES.find((n) => n.value === 100) ?? BANKNOTES[BANKNOTES.length - 1];
  const tips = pt
    ? ["Leve notas de 2, 5, 10 e 20", "Divida o dinheiro em mais de um bolso", "O app mostra quais notas entregar e o troco"]
    : ["Carry R$ 2, 5, 10 and 20 notes", "Split your cash between pockets", "The app shows which notes to hand over and your change"];
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-navy p-[72px] text-white">
      <Confetti height={1350} seed={23} />
      <div className="relative flex h-full flex-col">
        <BrandBar dark />
        <div className="mt-12">
          <CarnivalKicker lang={lang} />
        </div>
        <h2 className="mt-6 text-[88px] font-extrabold leading-[0.98] tracking-tight">
          {pt ? "Bloco não tem troco para R$ 100." : "No one at the bloco has change for R$ 100."}
        </h2>

        <div className="mt-12 flex items-center gap-8">
          <div className="grid flex-1 grid-cols-2 gap-4">
            {small.map((n) => (
              <Banknote key={n.value} denom={n} />
            ))}
          </div>
          <div className="relative w-[250px] shrink-0 opacity-70">
            <Banknote denom={hundred} />
            <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              <path d="M6 10 L94 90 M94 10 L6 90" stroke="#F43F5E" strokeWidth="9" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <ul className="mt-12 space-y-5">
          {tips.map((t, i) => (
            <li key={t} className="flex items-center gap-6 text-[40px] font-semibold leading-tight">
              <span className="grid h-[60px] w-[60px] shrink-0 place-items-center rounded-full bg-[#F59E0B] font-mono text-[34px] font-bold text-navy">
                {i + 1}
              </span>
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-8">
          <SiteFooter lang={lang} dark />
        </div>
      </div>
    </div>
  );
}

function CarnivalPricesPost({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const rows: { item: string; asked: string; fair: string; verdict: keyof typeof VERDICTS }[] = [
    { item: pt ? "Água 500 ml" : "Water 500 ml", asked: "R$ 5", fair: "R$ 3 – 6", verdict: "fair" },
    { item: pt ? "Picolé" : "Popsicle", asked: "R$ 12", fair: "R$ 5 – 8", verdict: "tourist" },
    { item: pt ? "Lata de cerveja" : "Can of beer", asked: "R$ 25", fair: "R$ 6 – 10", verdict: "abusive" },
  ];
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-ground p-[72px] text-ink">
      <Confetti height={1350} seed={31} />
      <div className="relative flex h-full flex-col">
        <BrandBar />
        <div className="mt-10">
          <CarnivalKicker lang={lang} />
        </div>
        <h2 className="mt-5 text-[84px] font-extrabold leading-[0.98] tracking-tight text-navy">
          {pt ? "Quanto é justo no bloco?" : "What’s fair at the bloco?"}
        </h2>
        <div className="mt-7 space-y-3">
          {rows.map((r) => {
            const v = VERDICTS[r.verdict];
            return (
              <div key={r.item} className="rounded-3xl border-2 border-line bg-white px-10 py-5">
                <div className="flex items-baseline justify-between gap-6">
                  <p className="text-[44px] font-bold leading-tight">{r.item}</p>
                  <p className="font-mono text-[56px] font-semibold tabular-nums">{r.asked}</p>
                </div>
                <div className="mt-2 flex items-center justify-between gap-6">
                  <p className="font-mono text-[28px] uppercase tracking-widest text-ink-2">
                    {pt ? "Justo" : "Fair"}: <span className="font-semibold text-fair">{r.fair}</span>
                  </p>
                  <span className={cn("inline-flex items-center gap-2 rounded-xl border-4 px-5 py-2 text-[30px] font-extrabold uppercase tracking-wide", v.className)}>
                    <v.Icon className="h-8 w-8 stroke-[2.25]" />
                    {v[lang]}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-5 text-[26px] text-ink-2">
          {pt ? "Valores de referência. Variam por cidade e bloco." : "Reference prices. They vary by city and party."}
        </p>
        <div className="mt-auto pt-8">
          <SiteFooter lang={lang} />
        </div>
      </div>
    </div>
  );
}

function CarnivalCountdownStory({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const days = pt ? ["SÁB", "DOM", "SEG", "TER"] : ["SAT", "SUN", "MON", "TUE"];
  return (
    <div className="relative h-full overflow-hidden bg-navy text-white">
      <Confetti height={1920} seed={5} dense />
      <div className="relative flex h-full flex-col px-[80px] pb-[260px] pt-[240px]">
        <BrandBar dark />
        <div className="mt-20">
          <CarnivalKicker lang={lang} />
        </div>
        <h2 className="mt-8 text-[118px] font-extrabold leading-[0.96] tracking-tight">
          {pt ? "Falta pouco pro Carnaval!" : "Carnival is almost here!"}
        </h2>
        <div className="mt-16 grid grid-cols-4 gap-4">
          {[6, 7, 8, 9].map((d, i) => (
            <div key={d} className="overflow-hidden rounded-2xl bg-white text-center text-navy">
              <p className="py-2 font-mono text-[28px] font-bold text-white" style={{ background: FOLIA[[1, 0, 2, 4][i]] }}>
                {days[i]}
              </p>
              <p className="py-4 font-mono text-[96px] font-bold leading-none">{d}</p>
              <p className="pb-4 font-mono text-[24px] font-semibold uppercase tracking-widest text-ink-2">{pt ? "fev" : "feb"}</p>
            </div>
          ))}
        </div>
        <p className="mt-12 text-[44px] font-semibold leading-snug text-white/85">
          {pt ? "Já sabe para qual bloco vai? Monte o roteiro no Fairuno." : "Know which party you’re going to? Plan it on Fairuno."}
        </p>
        <div className="mt-auto grid h-[170px] place-items-center rounded-3xl border-4 border-dashed border-white/30 font-mono text-[32px] text-white/55">
          {pt ? "contagem regressiva aqui" : "countdown sticker here"}
        </div>
      </div>
    </div>
  );
}

function CarnivalQuizStory({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const options = ["A · R$ 5", "B · R$ 10", "C · R$ 15"];
  return (
    <div className="relative h-full overflow-hidden bg-navy text-white">
      <Confetti height={1920} seed={13} dense />
      <div className="relative flex h-full flex-col px-[80px] pb-[260px] pt-[240px]">
        <BrandBar dark />
        <p className="mt-20 font-mono text-[38px] font-semibold uppercase tracking-widest text-[#FCD34D]">
          {pt ? "Teste de Carnaval" : "Carnival quiz"}
        </p>
        <h2 className="mt-4 text-[110px] font-extrabold leading-[0.98] tracking-tight">
          {pt ? "Água no bloco: quanto é justo?" : "Water at a bloco: what’s fair?"}
        </h2>
        <div className="mt-auto space-y-6">
          {options.map((o) => (
            <div key={o} className="rounded-3xl bg-white px-12 py-9 font-mono text-[56px] font-semibold text-navy">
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

function CarnivalAnswerStory({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  return (
    <div className="relative h-full overflow-hidden bg-navy text-white">
      <Confetti height={1920} seed={17} dense />
      <div className="relative flex h-full flex-col px-[80px] pb-[260px] pt-[240px]">
        <BrandBar dark />
        <p className="mt-20 font-mono text-[38px] font-semibold uppercase tracking-widest text-[#FCD34D]">
          {pt ? "Resposta: A · R$ 5" : "Answer: A · R$ 5"}
        </p>
        <h2 className="mt-4 text-[106px] font-extrabold leading-[0.98] tracking-tight">
          {pt ? "Curta o Carnaval sem pagar preço de gringo." : "Enjoy Carnival without the gringo price."}
        </h2>
        <div className="mt-14 space-y-6 text-[44px] font-semibold">
          {(
            [
              [ScanLine, pt ? "Preço justo pela foto" : "Fair price from a photo"],
              [WalletIcon, pt ? "Troco certo em dinheiro" : "Right change in cash"],
              [CheckCircle2, pt ? "Roteiro dos blocos com IA" : "AI itinerary for the parties"],
            ] as const
          ).map(([Icon, text]) => (
            <p key={text} className="flex items-center gap-6">
              <Icon className="h-14 w-14 shrink-0 text-[#7DD3FC]" /> {text}
            </p>
          ))}
        </div>
        <div className="mt-auto grid h-[180px] place-items-center rounded-3xl border-4 border-dashed border-white/40 font-mono text-[34px] text-white/60">
          {pt ? "figurinha de link aqui" : "link sticker here"}
        </div>
        <p className="mt-8 text-center font-mono text-[40px] font-semibold">{SITE ?? BIO[lang]}</p>
      </div>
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

/* ------------------------------------------------------------------ */
/* Vídeos (Reels): gerados por Marketing/video/render.mjs              */
/* ------------------------------------------------------------------ */

/** Arquivos em Marketing/video/saida; o Vite do `npm run dev` serve a pasta do projeto, então o link baixa direto */
const VIDEO_DIR = "/Marketing/video/saida";

const PHOTO_CREDITS =
  "Matthias Bethke, DXR, Basile Morin, King of Hearts, Giles Laurent, Martin St-Amant · CC BY-SA · Wikimedia Commons";

const VIDEOS: {
  id: string;
  title: Record<Lang, string>;
  caption: Record<Lang, string>;
}[] = [
  {
    id: "fairuno-chegando",
    title: {
      pt: "Reel: o Fairuno está chegando (24 s, com música e legendas)",
      en: "Reel: Fairuno is coming (24 s, music and captions)",
    },
    caption: {
      pt: `O mundo é grande. O preço não precisa ser pegadinha. ✈️

Dia 01/01 o Fairuno chega: ative as notificações.

Fotos: ${PHOTO_CREDITS}

#fairuno #viagem #embreve #dicasdeviagem`,
      en: `The world is big. Prices shouldn't be a trap. ✈️

Fairuno lands on Jan 1. Turn on notifications.

Photos: ${PHOTO_CREDITS}

#fairuno #travel #comingsoon #traveltips`,
    },
  },
  {
    id: "preco-de-turista",
    title: {
      pt: "Reel: você já pagou preço de turista? (24 s, com música e legendas)",
      en: "Reel: ever paid tourist prices? (24 s, music and captions)",
    },
    caption: {
      pt: `Você já pagou preço de turista? 🙋

A "taxa de serviço" que ninguém explicou, o câmbio do aeroporto, o táxi sem taxímetro… Conta aqui nos comentários a sua pegadinha de viagem 👇

Dia 01/01 chega o Fairuno: você descobre o preço justo antes de pagar. Ative as notificações.

Valores ilustrativos. Fotos: Wilfredo Rodríguez · CC0 · Wikimedia Commons

#fairuno #viagem #precodeturista #dicasdeviagem #embreve`,
      en: `Ever paid tourist prices? 🙋

The "service fee" nobody explained, the airport exchange, the taxi with no meter… Tell us your travel trap in the comments 👇

Fairuno lands on Jan 1: know the fair price before you pay. Turn on notifications.

Illustrative amounts. Photos: Wilfredo Rodríguez · CC0 · Wikimedia Commons

#fairuno #travel #touristtrap #traveltips #comingsoon`,
    },
  },
  {
    id: "coco-copacabana",
    title: {
      pt: "Reel: POV, coco de R$ 25 em Copacabana (24 s, com música e legendas)",
      en: "Reel: POV, a R$ 25 coconut in Copacabana (24 s, music and captions)",
    },
    caption: {
      pt: `POV: primeiro dia em Copacabana e o coco sai por R$ 25 🥥

Uma foto no Fairuno e pronto: Gringo Tax. Ali o justo é de R$ 8 a R$ 12. Com o preço certo na mão, dá para negociar sem medo.

Qual foi o coco mais caro que você já pagou? 👇

Dia 01/01 chega o Fairuno. Ative as notificações 🔔

Faixa de preço do app; cena ilustrativa. Fotos: Mariordo (Mario Roberto Durán Ortiz), Boaventuravinicius, Photoexpo · CC BY-SA 4.0 · Wikimedia Commons

#fairuno #riodejaneiro #copacabana #aguadecoco #precodeturista #dicasdeviagem #embreve`,
      en: `POV: your first day in Copacabana and a coconut costs R$ 25 🥥

One photo in Fairuno: Gringo Tax. The fair price there is R$ 8 to R$ 12. With the real price in hand, you can negotiate with confidence.

What's the most you've ever paid for a coconut? 👇

Fairuno lands on Jan 1. Turn on notifications 🔔

Price range from the app; staged scene. Photos: Mariordo (Mario Roberto Durán Ortiz), Boaventuravinicius, Photoexpo · CC BY-SA 4.0 · Wikimedia Commons

#fairuno #riodejaneiro #copacabana #coconutwater #touristtrap #traveltips #comingsoon`,
    },
  },
  {
    id: "carteira-moedas",
    title: {
      pt: "Reel: a carteira em várias moedas (24 s, com música e legendas)",
      en: "Reel: the multi-currency wallet (24 s, music and captions)",
    },
    caption: {
      pt: `Viajando com real, euro, dólar e iene no mesmo bolso? 💶💴💵

No Fairuno cada moeda tem a sua carteira (são 20). Na hora de pagar, o app mostra quais notas entregar e quanto de troco receber. Pagou? A carteira se atualiza sozinha.

Nunca mais fique contando nota estrangeira na fila. 😅

Dia 01/01 chega o Fairuno. Ative as notificações 🔔

Telas reais do app com uma carteira de exemplo.

#fairuno #viagem #cambio #dicasdeviagem #euro #mochilao #embreve`,
      en: `Traveling with reais, euros, dollars and yen in one pocket? 💶💴💵

In Fairuno every currency has its own wallet (20 of them). When it's time to pay, the app shows which notes to hand over and the change you get back. Paid? Your wallet updates itself.

No more counting foreign notes in line. 😅

Fairuno lands on Jan 1. Turn on notifications 🔔

Real app screens with a sample wallet.

#fairuno #travel #currency #traveltips #euro #backpacking #comingsoon`,
    },
  },
  {
    id: "monte-sua-viagem",
    title: {
      pt: "Reel: monte sua viagem com a IA (24 s, com música e legendas)",
      en: "Reel: plan your trip with AI (24 s, music and captions)",
    },
    caption: {
      pt: `Planejar viagem dá trabalho? Deixa com a IA. ✈️

No Fairuno você escolhe o destino, as datas e marca o que quer fazer. A IA monta o roteiro dia a dia (manhã, tarde e noite), com o custo estimado de cada passeio.

Depois é só levar em PDF, em planilha ou direto para a agenda do celular. 📅

Dia 01/01 chega o Fairuno. Ative as notificações 🔔

Telas reais do app com um roteiro de exemplo para Lisboa. Os valores são estimativas.

#fairuno #viagem #roteirodeviagem #lisboa #portugal #dicasdeviagem #embreve`,
      en: `Trip planning feels like work? Let AI do it. ✈️

In Fairuno you pick the destination, the dates and what you'd like to do. AI builds a day-by-day itinerary (morning, afternoon and evening), with the estimated cost of each activity.

Then take it as a PDF, a spreadsheet or straight to your phone's calendar. 📅

Fairuno lands on Jan 1. Turn on notifications 🔔

Real app screens with a sample Lisbon itinerary. Costs are estimates.

#fairuno #travel #itinerary #lisbon #portugal #traveltips #comingsoon`,
    },
  },
  {
    id: "carnaval-folia-sossego",
    title: {
      pt: "Reel: Carnaval, folia ou sossego? (26 s, com música e legendas)",
      en: "Reel: Carnival, party or peace? (26 s, music and captions)",
    },
    caption: {
      pt: `Carnaval 2027: você é da folia ou do sossego? 🎉🌿

🎉 Folia
Rio de Janeiro: blocos e Sapucaí
Olinda: ladeiras, frevo e bonecos gigantes
Salvador: trio elétrico do Farol da Barra a Ondina
Fortaleza: bloquinhos na Praia de Iracema

🌿 Sossego
Guaramiranga (CE): clima de serra, cachoeiras e café
Paraty (RJ): ruas de pedra, casarões e passeio de barco

Seja qual for o seu estilo, o Fairuno ajuda a planejar o feriado: roteiro com IA, passagem e hotel no mesmo lugar e preço justo na hora de pagar.

Conta aqui: folia ou sossego? 👇

Grátis, sem baixar nada. 👉 Link na bio

Fotos: OsvaldoROVE, Prefeitura de Olinda, Ruy Carvalho, Mayra Pavanello Munerato, Zegarciajr e Prburley, via Wikimedia Commons (CC BY e CC BY-SA).

#carnaval #carnaval2027 #folia #sossego #riodejaneiro #olinda #salvador #fortaleza #guaramiranga #paraty #fairuno`,
      en: `Carnival 2027 in Brazil: are you here to party or for some peace and quiet? 🎉🌿

🎉 Party
Rio de Janeiro: street blocos and the Sambadrome
Olinda: hilly streets, frevo and giant puppets
Salvador: trios elétricos from Barra to Ondina
Fortaleza: street parties at Praia de Iracema

🌿 Peace & quiet
Guaramiranga (Ceará): cool mountain air, waterfalls and coffee
Paraty (Rio de Janeiro state): cobblestones, colonial houses and boat trips

Whatever your style, Fairuno helps you plan the holiday: AI itineraries, flights and hotels in one place, and fair prices when you pay.

Tell us: party or peace? 👇

Free, nothing to download. 👉 Link in bio

Photos: OsvaldoROVE, Prefeitura de Olinda, Ruy Carvalho, Mayra Pavanello Munerato, Zegarciajr and Prburley, via Wikimedia Commons (CC BY and CC BY-SA).

#carnival #brazilcarnival #carnaval2027 #travelbrazil #riodejaneiro #olinda #salvador #paraty #fairuno`,
    },
  },
  {
    id: "america-do-sul",
    title: {
      pt: "Reel: América do Sul em 7 moedas (24 s, com música e legendas)",
      en: "Reel: South America in 7 currencies (24 s, music and captions)",
    },
    caption: {
      pt: `Mochilão pela América do Sul? Cada parada, uma moeda. 🌎

🇨🇱 Santiago: peso chileno
🇦🇷 Buenos Aires: peso argentino
🇧🇴 Salar de Uyuni: boliviano
🇵🇪 Cusco: sol
🇻🇪 Salto Ángel: bolívar
🇵🇾 Assunção: guarani
🇧🇷 São Paulo: real

O Fairuno mostra o preço justo na moeda local e tem carteira para 20 moedas, entre elas o peso argentino, o peso chileno, o boliviano, o sol, o guarani e o real.

Salva pra próxima viagem e marca quem vai junto! 👇

Dia 01/01 chega o Fairuno. Ative as notificações 🔔

Cédulas ilustradas no estilo do app (não são reproduções). Fotos: Sunlex, Dpalma01, Mario Falcetti, Martin St-Amant, Paulo Capiotti, Office of the President ROC (Taiwan) e Yeuxpapilon, via Wikimedia Commons (CC BY, CC BY-SA e CC0).

#fairuno #mochilao #americadosul #viagem #santiago #buenosaires #cusco #uyuni #embreve`,
      en: `Backpacking South America? Every stop, a new currency. 🌎

🇨🇱 Santiago: Chilean peso
🇦🇷 Buenos Aires: Argentine peso
🇧🇴 Uyuni Salt Flat: boliviano
🇵🇪 Cusco: sol
🇻🇪 Angel Falls: bolívar
🇵🇾 Asunción: guaraní
🇧🇷 São Paulo: real

Fairuno shows the fair price in the local currency and has wallets for 20 currencies, including the Argentine peso, Chilean peso, boliviano, sol, guaraní and real.

Save it for your next trip and tag who's coming! 👇

Fairuno lands on Jan 1. Turn on notifications 🔔

Banknotes illustrated in the app's style (not reproductions). Photos: Sunlex, Dpalma01, Mario Falcetti, Martin St-Amant, Paulo Capiotti, Office of the President ROC (Taiwan) and Yeuxpapilon, via Wikimedia Commons (CC BY, CC BY-SA and CC0).

#fairuno #backpacking #southamerica #travel #santiago #buenosaires #cusco #uyuni #comingsoon`,
    },
  },
  {
    id: "gorjeta-pelo-mundo",
    title: {
      pt: "Reel: gorjeta pelo mundo (24 s, com música e legendas)",
      en: "Reel: tipping around the world (24 s, music and captions)",
    },
    caption: {
      pt: `Quanto dar de gorjeta em… 💸

🇺🇸 EUA: 15–20%, é esperada
🇯🇵 Japão: não dê, o bom atendimento já está no preço
🇫🇷 França: o serviço já vem incluído
🇧🇷 Brasil: os 10% costumam vir na conta, e são opcionais

Salve para a próxima viagem e mande para quem vai viajar ✈️

Dia 01/01 chega o Fairuno: ele mostra o costume de cada país, calcula a gorjeta e divide a conta.

Fotos: King of Hearts, Basile Morin, DXR, Matthias Bethke · CC BY-SA · Wikimedia Commons

#gorjeta #viagem #dicasdeviagem #fairuno #embreve`,
      en: `How much to tip in… 💸

🇺🇸 US: 15–20%, it's expected
🇯🇵 Japan: don't, good service is already in the price
🇫🇷 France: service is already included
🇧🇷 Brazil: the 10% is usually on the bill, and it's optional

Save it for your next trip and send it to a traveler ✈️

Fairuno lands on Jan 1: it shows each country's custom, works out the tip and splits the bill.

Photos: King of Hearts, Basile Morin, DXR, Matthias Bethke · CC BY-SA · Wikimedia Commons

#tipping #travel #traveltips #fairuno #comingsoon`,
    },
  },
  {
    id: "contagem-reveillon",
    title: {
      pt: "Reel: contagem do Réveillon (24 s; agende para 01/01 à meia-noite)",
      en: "Reel: New Year countdown (24 s; schedule for midnight on Jan 1)",
    },
    caption: {
      pt: `10, 9, 8… FELIZ 2027! 🎆

Machu Picchu, Santorini, Quioto, Capadócia, Paris, Nova York, Roma, Iguaçu, Miami e o Rio pra fechar. Pra qual desses você vai em 2027? 👇

O Fairuno decolou ✈️ Preço justo em qualquer viagem: acesse pelo link na bio.

Fotos: Martin St-Amant, Giles Laurent, Basile Morin, Benh LIEU SONG, DXR, King of Hearts, Bernard Gagnon, Matthias Bethke (CC BY-SA) e Wilfredo Rodríguez (CC0) · Wikimedia Commons

#feliz2027 #reveillon #viagem #fairuno #anonovo`,
      en: `10, 9, 8… HAPPY 2027! 🎆

Machu Picchu, Santorini, Kyoto, Cappadocia, Paris, New York, Rome, Iguazu, Miami and Rio to close it out. Which one are you visiting in 2027? 👇

Fairuno has taken off ✈️ Fair prices on every trip: open it from the link in bio.

Photos: Martin St-Amant, Giles Laurent, Basile Morin, Benh LIEU SONG, DXR, King of Hearts, Bernard Gagnon, Matthias Bethke (CC BY-SA) and Wilfredo Rodríguez (CC0) · Wikimedia Commons

#happynewyear #2027 #travel #fairuno #newyear`,
    },
  },
];

function DownloadLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      download
      className="inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-navy hover:bg-ground"
    >
      <IconDownload className="h-4 w-4" />
      {children}
    </a>
  );
}

function VideoCard({ video, lang }: { video: (typeof VIDEOS)[number]; lang: Lang }) {
  const base = `${VIDEO_DIR}/${video.id}-${lang}`;
  return (
    <article className="panel flex flex-col p-4 sm:flex-row sm:gap-6">
      <video
        key={base}
        src={`${base}.mp4`}
        poster={`${VIDEO_DIR}/${video.id}-capa-${lang}.jpg`}
        controls
        playsInline
        preload="metadata"
        className="aspect-[9/16] w-full max-w-[300px] shrink-0 rounded-xl bg-navy"
      />
      <div className="mt-4 flex flex-1 flex-col sm:mt-0">
        <p className="font-mono text-xs text-ink-2">
          {video.id}-{lang}.mp4 · 1080×1920
        </p>
        <h3 className="font-bold">{video.title[lang]}</h3>
        <p className="mt-2 flex-1 whitespace-pre-line text-sm text-ink-2">{video.caption[lang]}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <DownloadLink href={`${base}.mp4`}>{lang === "pt" ? "Baixar vídeo" : "Download video"}</DownloadLink>
          <DownloadLink href={`${VIDEO_DIR}/${video.id}-capa-${lang}.jpg`}>{lang === "pt" ? "Capa" : "Cover"}</DownloadLink>
          <DownloadLink href={`${base}.srt`}>{lang === "pt" ? "Legenda .srt" : "Captions .srt"}</DownloadLink>
          <CopyButton text={video.caption[lang]} />
        </div>
      </div>
    </article>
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

        <section className="mt-10">
          <h2 className="text-xl font-bold">Vídeos (Reels)</h2>
          <div className="mt-4 grid gap-8">
            {VIDEOS.map((video) => (
              <VideoCard key={video.id} video={video} lang={lang} />
            ))}
          </div>
        </section>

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
