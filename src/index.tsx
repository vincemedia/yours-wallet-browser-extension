import { Buffer } from 'buffer';
import process from 'process';
import ReactDOM from 'react-dom/client';
import { Demo } from './components/Demo';
import { App } from './App';
import { ServiceProvider } from './contexts/providers/ServiceProvider';
import { ThemeProvider } from './contexts/providers/ThemeProvider';
import './index.css';
global.Buffer = Buffer;
global.process = process;
window.Buffer = Buffer;

const root = document.getElementById('root');
if (!root) throw new Error('Root element');
const rootDiv = ReactDOM.createRoot(root);
// Local sample links open a new isolated demo without initializing wallet services.
const preview = new URLSearchParams(location.search).has('demo');
const route = /^#\/(collection|collectible|u)\/[^/?#]+$/.test(location.hash) ? location.hash : '';
rootDiv.render(
  preview ? (
    <div className="h-dvh">
      <Demo route={route} exitLabel="Open wallet" onExit={() => location.replace('index.html?expanded')} />
    </div>
  ) : (
    <ServiceProvider>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </ServiceProvider>
  ),
);
