import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { AlertTriangle } from './icons';
import { Logo } from './Logo';
import { Button } from './ui/Button';

/**
 * Rede de proteção: um erro numa tela mostra um aviso com "Recarregar" em vez de deixar a página branca.
 * Se o erro vier de dado estragado no aparelho, a pessoa pode apagar os dados do Fairuno daqui
 * (quem está logado recebe tudo de volta da conta na próxima sincronização).
 */
export class CrashBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[fairuno] erro na tela:', error, info.componentStack);
  }

  render() {
    return this.state.failed ? <CrashScreen /> : this.props.children;
  }
}

/** Apaga os dados do Fairuno neste aparelho (menos o idioma) e recarrega */
function resetDeviceData() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('isfair:') && key !== 'isfair:lang') localStorage.removeItem(key);
    }
  } catch {
    // sem storage não há o que apagar
  }
  window.location.reload();
}

function CrashScreen() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-ground">
      <div className="bg-navy px-4 py-3">
        <Logo inverted />
      </div>
      <main className="mx-auto max-w-md px-4 py-12 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-abusive" />
        <h1 className="mt-4 text-2xl font-bold text-navy">{t('crash.title')}</h1>
        <p className="mt-2 text-ink-2">{t('crash.body')}</p>
        <Button size="lg" className="mt-6 w-full" onClick={() => window.location.reload()}>
          {t('crash.reload')}
        </Button>
        <div className="mt-10 border-t border-line pt-6">
          <Button variant="ghost" className="w-full text-abusive-text" onClick={resetDeviceData}>
            {t('crash.reset')}
          </Button>
          <p className="mt-2 text-sm text-ink-2">{t('crash.resetHint')}</p>
        </div>
      </main>
    </div>
  );
}
