import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

const raiz = document.getElementById('root');
if (!raiz) {
  throw new Error('No se encuentra el elemento raíz de la aplicación.');
}

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
