import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/base.css';
import './styles/tema-alto-contraste.css';
import './styles/impresion.css';

const raiz = document.getElementById('root');
if (!raiz) {
  throw new Error('No se encuentra el elemento raíz de la aplicación.');
}

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
