import '@fontsource-variable/rubik';
import './style.css';
import { App } from './ui/app';

const app = new App(document.getElementById('field') as HTMLCanvasElement, document.getElementById('stage')!);
app.start();
if (import.meta.env.DEV) Object.assign(window, { app });
