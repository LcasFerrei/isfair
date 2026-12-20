/** Voz do aparelho (grátis, sem servidor). `lang` decide a pronúncia: "pt-BR", "zh-CN"… */
export function speak(text: string, lang: string) {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  window.speechSynthesis.speak(utterance);
}

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
