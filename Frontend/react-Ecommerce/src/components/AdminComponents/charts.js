import { useEffect, useRef } from 'react';
import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController, Filler, LinearScale, LineController, LineElement, PointElement, Tooltip,
} from 'chart.js';
import { useAdmin } from './context';
import { useCalm } from './parts';

Chart.register(ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Filler, LinearScale, LineController, LineElement, PointElement, Tooltip);

const FONT = 'Figtree, system-ui, sans-serif';

// Draws the lines from left to right
const wipe = {
  id: 'wipe',
  beforeDatasetsDraw(chart) {
    if (chart.$drawn == null || chart.$drawn >= 1) return;
    const { left, width } = chart.chartArea;
    chart.ctx.save();
    chart.ctx.beginPath();
    chart.ctx.rect(left - 6, 0, (width + 12) * chart.$drawn, chart.height);
    chart.ctx.clip();
    chart.$clipped = true;
  },
  afterDatasetsDraw(chart) {
    if (!chart.$clipped) return;
    chart.ctx.restore();
    chart.$clipped = false;
  },
};

const crosshair = (color) => ({
  id: 'crosshair',
  beforeDatasetsDraw(chart) {
    const active = chart.tooltip?.getActiveElements?.()[0];
    if (!active) return;
    const { ctx, chartArea } = chart;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(active.element.x, chartArea.top);
    ctx.lineTo(active.element.x, chartArea.bottom);
    ctx.stroke();
    ctx.restore();
  },
});

const tooltip = (color) => ({
  backgroundColor: color('--ink'), titleColor: color('--bg'), bodyColor: color('--bg'), padding: 12, cornerRadius: 9,
  titleFont: { family: FONT, weight: 600 }, bodyFont: { family: FONT }, bodySpacing: 5, boxPadding: 5, usePointStyle: true,
});

const scales = (color, tick) => ({
  x: { grid: { display: false }, border: { display: false }, ticks: { color: color('--soft'), font: { family: FONT }, maxRotation: 0, autoSkipPadding: 18 } },
  y: { beginAtZero: true, grid: { color: color('--line') }, border: { display: false }, ticks: { color: color('--soft'), font: { family: FONT }, maxTicksLimit: 5, padding: 8, callback: tick } },
});

// Redraws only when the figures or the theme change. The drawing animation runs for new figures, not for a new theme.
function useChart(figures, build) {
  const canvas = useRef(null);
  const drawn = useRef(null);
  const latest = useRef(build);
  const { theme } = useAdmin();
  const calm = useCalm();
  const key = JSON.stringify(figures);
  useEffect(() => {
    latest.current = build;
  });
  useEffect(() => {
    const animate = !calm && drawn.current !== key;
    const style = getComputedStyle(canvas.current);
    const { onStart, ...config } = latest.current((name) => style.getPropertyValue(name).trim(), animate);
    const chart = new Chart(canvas.current, config);
    let frame;
    if (animate && onStart) frame = onStart(chart);
    const done = setTimeout(() => { drawn.current = key; }, 100);
    return () => {
      clearTimeout(done);
      frame?.();
      chart.destroy();
    };
  }, [key, theme, calm]);
  return canvas;
}

function drawLine(chart) {
  const began = performance.now();
  let frame;
  chart.$drawn = 0;
  const step = (now) => {
    const part = Math.min(1, Math.max(0, (now - began) / 1100));
    chart.$drawn = 1 - (1 - part) ** 3;
    chart.draw();
    if (part < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

// current and previous: [{ label, name, value }]. A value of null is not drawn, for hours that are still to come.
export function TrendChart({ current, previous, format, tick, label }) {
  const canvas = useChart([current, previous], (color) => {
    const accent = color('--accent');
    const line = { cubicInterpolationMode: 'monotone', pointRadius: 0, pointHoverRadius: 5 };
    return {
      type: 'line',
      plugins: [wipe, crosshair(color('--faint'))],
      onStart: drawLine,
      data: {
        labels: current.map((slot) => slot.label),
        datasets: [
          {
            ...line, data: current.map((slot) => slot.value), borderColor: accent, borderWidth: 2.5, fill: true,
            pointHoverBackgroundColor: accent, pointHoverBorderColor: color('--surface'), pointHoverBorderWidth: 2,
            backgroundColor: ({ chart }) => {
              if (!chart.chartArea) return 'transparent';
              const fade = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
              fade.addColorStop(0, `${accent}4D`);
              fade.addColorStop(1, `${accent}00`);
              return fade;
            },
          },
          { ...line, data: previous.map((slot) => slot.value), borderColor: color('--faint'), borderWidth: 2, borderDash: [5, 5], pointHoverRadius: 4, pointHoverBackgroundColor: color('--faint') },
        ],
      },
      options: {
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        layout: { padding: { top: 8 } },
        plugins: {
          tooltip: {
            ...tooltip(color),
            callbacks: {
              title: () => '',
              label: ({ datasetIndex, dataIndex, raw }) => ` ${(datasetIndex ? previous : current)[dataIndex].name}: ${format(raw)}`,
              labelPointStyle: () => ({ pointStyle: 'circle', rotation: 0 }),
            },
          },
        },
        scales: scales(color, tick),
      },
    };
  });
  return <div className="adm-chart"><canvas ref={canvas} role="img" aria-label={label} /></div>;
}

// parts: [{ key, name, value, tone }] where tone is the name of a CSS colour
export function RingChart({ parts, format, label, onPick, children }) {
  const canvas = useChart(parts, (color, animate) => ({
    type: 'doughnut',
    data: {
      labels: parts.map((part) => part.name),
      datasets: [{ data: parts.map((part) => part.value), backgroundColor: parts.map((part) => color(part.tone)), borderColor: color('--surface'), borderWidth: 3, borderRadius: 5, hoverOffset: 7 }],
    },
    options: {
      maintainAspectRatio: false,
      cutout: '74%',
      layout: { padding: 8 },
      animation: animate ? { duration: 1000, easing: 'easeOutQuart' } : false,
      onHover: ({ native }, active) => { native.target.style.cursor = active.length ? 'pointer' : ''; },
      onClick: (_, active) => active.length && onPick(parts[active[0].index].key),
      plugins: { tooltip: { ...tooltip(color), callbacks: { title: () => '', label: (item) => ` ${item.label}: ${format(item.raw)}` } } },
    },
  }));
  return <div className="adm-ring"><canvas ref={canvas} role="img" aria-label={label} /><div>{children}</div></div>;
}

// slots: [{ label, name, value, note }]
export function BarChart({ slots, format, tick, label }) {
  const canvas = useChart(slots, (color, animate) => ({
    type: 'bar',
    data: {
      labels: slots.map((slot) => slot.label),
      datasets: [{ data: slots.map((slot) => slot.value), backgroundColor: color('--accent'), hoverBackgroundColor: color('--accent-strong'), borderRadius: { topLeft: 6, topRight: 6 }, maxBarThickness: 34 }],
    },
    options: {
      maintainAspectRatio: false,
      animation: animate ? { duration: 750, easing: 'easeOutQuart' } : false,
      animations: { x: { duration: 0 }, width: { duration: 0 } }, // bars only grow upwards
      interaction: { mode: 'index', intersect: false },
      layout: { padding: { top: 8 } },
      plugins: { tooltip: { ...tooltip(color), displayColors: false, callbacks: { title: ([item]) => slots[item.dataIndex].name, label: ({ dataIndex, raw }) => `${format(raw)} ${slots[dataIndex].note}` } } },
      scales: scales(color, tick),
    },
  }));
  return <div className="adm-chart"><canvas ref={canvas} role="img" aria-label={label} /></div>;
}

export function Sparkline({ values }) {
  const max = Math.max(...values, 1);
  const path = values.map((value, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * 84).toFixed(1)} ${(32 - (value / max) * 30).toFixed(1)}`).join('');
  return (
    <svg className="adm-spark" viewBox="0 0 84 34" preserveAspectRatio="none" aria-hidden="true">
      <path key={path} pathLength="1" vectorEffect="non-scaling-stroke" d={path} />
    </svg>
  );
}
