import '@testing-library/jest-dom/vitest';
// IndexedDB em memória: cada arquivo de teste roda isolado, sem dados reais.
import 'fake-indexeddb/auto';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom não implementa rolagem; a navegação chama scrollTo ao trocar de tela.
window.scrollTo = () => {};

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});
