import React from 'react';
import ReactDOM from 'react-dom/client';
import {
  Chart as ChartJS,
  BarController,
  LineController,
  DoughnutController,
  RadarController,
  PolarAreaController,
  ScatterController,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import AppCrashBoundary from './components/AppCrashBoundary';
import './index.css';
import App from './App';

ChartJS.register(
  BarController,
  LineController,
  DoughnutController,
  RadarController,
  PolarAreaController,
  ScatterController,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  Tooltip,
  Legend,
  Filler
);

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
