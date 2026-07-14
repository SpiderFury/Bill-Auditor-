import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import './lib/apiFallback.ts';
import { CustomAlertProvider } from './context/CustomAlertContext.tsx';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CustomAlertProvider>
      <App />
    </CustomAlertProvider>
  </StrictMode>,
);
