import React from 'react';
import ReactDOM from 'react-dom/client';
import {
  Chart as ChartJS,
  BarController,
  LineController,
  DoughnutController,
  ScatterController,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  LogarithmicScale,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import AppCrashBoundary from './components/AppCrashBoundary';
import './index.css';
import App from './App';
import { FONT_STACK } from './theme/tokens';

ChartJS.register(
  BarController,
  LineController,
  DoughnutController,
  ScatterController,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  LogarithmicScale,
  Tooltip,
  Legend,
  Filler
);
// One font for every chart's text, the page's own stack (`chart-readability`); read at chart creation.
ChartJS.defaults.font.family = FONT_STACK;

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element not found');

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    {/* Outermost boundary, outside the router, theme and providers: plain HTML, and its one action
        reloads the page (see AppCrashBoundary). */}
    <AppCrashBoundary>
      <App />
    </AppCrashBoundary>
  </React.StrictMode>
);
