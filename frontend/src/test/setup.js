import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// jsdom compartilha o localStorage entre os testes de um mesmo arquivo; sem
// limpar, o carrinho de um teste vaza para o seguinte.
afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});
