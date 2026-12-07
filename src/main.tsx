import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { getStoredUiGlassColor, getStoredUiGlassBlur, getStoredUiGlassMode, applyUiGlassModeToDom } from './utils/uiGlassTheme';

applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), getStoredUiGlassBlur());

createRoot(document.getElementById('root')!).render(<App />);
