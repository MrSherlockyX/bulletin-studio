import { chromium, type Browser } from 'playwright';

const globalForPdf = globalThis as unknown as {
  __bulletinPdfBrowserPromise?: Promise<Browser> | null;
};

/**
 * Reutiliza uma única instância do Chromium headless para evitar cold start a cada exportação de PDF.
 */
export async function getSharedBrowser(): Promise<Browser> {
  if (globalForPdf.__bulletinPdfBrowserPromise) {
    try {
      const existing = await globalForPdf.__bulletinPdfBrowserPromise;
      if (existing.isConnected()) {
        return existing;
      }
    } catch {
      globalForPdf.__bulletinPdfBrowserPromise = null;
    }
  }

  const launchPromise = chromium
    .launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    })
    .then((browser) => {
      browser.on('disconnected', () => {
        if (globalForPdf.__bulletinPdfBrowserPromise === launchPromise) {
          globalForPdf.__bulletinPdfBrowserPromise = null;
        }
      });
      return browser;
    })
    .catch((err) => {
      if (globalForPdf.__bulletinPdfBrowserPromise === launchPromise) {
        globalForPdf.__bulletinPdfBrowserPromise = null;
      }
      throw err;
    });

  globalForPdf.__bulletinPdfBrowserPromise = launchPromise;
  return launchPromise;
}
