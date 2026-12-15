import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { getStoredUiGlassColor, getStoredUiGlassBlur, getStoredUiGlassMode, applyUiGlassModeToDom } from './utils/uiGlassTheme';
import { applyUiFontToDom, getStoredUiFont } from './utils/uiFont';

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    void updateSW(true);
  },
});
applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), getStoredUiGlassBlur());
applyUiFontToDom(getStoredUiFont());

createRoot(document.getElementById('root')!).render(<App />);
