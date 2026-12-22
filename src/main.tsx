import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource/josefin-sans/latin-700.css';
import '@fontsource-variable/archivo/wght.css';
import './style.css';
import { App } from './App';
import { Safety } from './ui/Safety';
registerSW({ immediate: true });
createRoot(document.getElementById('root')!).render(<Safety><App /></Safety>);
