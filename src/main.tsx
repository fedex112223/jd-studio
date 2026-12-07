import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { getStoredUiGlassColor, getStoredUiGlassBlur, getStoredUiGlassMode, applyUiGlassModeToDom } from './utils/uiGlassTheme';

registerSW({ immediate: true });
applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), getStoredUiGlassBlur());

createRoot(document.getElementById('root')!).render(<App />);
