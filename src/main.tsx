import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { getStoredUiGlassColor, getStoredUiGlassBlur, getStoredUiGlassMode, applyUiGlassModeToDom } from './utils/uiGlassTheme';

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    void updateSW(true);
  },
});
applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), getStoredUiGlassBlur());

createRoot(document.getElementById('root')!).render(<App />);
