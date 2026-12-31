import '@fontsource-variable/rubik';
import './style.css';
import { startPwa } from './pwa';
import { App } from './ui/app';

const app = new App(document.getElementById('field') as HTMLCanvasElement, document.getElementById('stage')!);
startPwa();
app.start();
if (import.meta.env.DEV) Object.assign(window, { app });
