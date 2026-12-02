const traces = [
  { selector: "#pressure-chart", field: "pressure", color: "#57dcca", low: 0, high: 40, step: 10 },
  { selector: "#flow-chart", field: "flow", color: "#8cbbff", low: -80, high: 80, step: 40 },
  { selector: "#volume-chart", field: "volume", color: "#edbd76", low: 0, high: 800, step: 200, timeAxis: true },
];

export function createWaveforms(onFrame) {
  const charts = traces.map(trace => ({ ...trace, canvas: document.querySelector(trace.selector) }));
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(() => redraw()) : null;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let samples = [];
  let duration = 1;
  let phaseTime = 0;
  let previousFrame = null;
  let frameRequest = null;
  let lastPaint = -Infinity;
  let paused = reducedMotion;

  if (observer) for (const chart of charts) observer.observe(chart.canvas);
  else window.addEventListener("resize", redraw);

  function redraw() {
    if (!samples.length || document.hidden || document.querySelector("#simulator-view")?.hidden) return;
    for (const chart of charts) {
      if (!chart.canvas.clientWidth) continue;
      drawTrace(chart, samples, duration, phaseTime);
    }
    onFrame(sampleAtTime(samples, phaseTime));
  }

  function tick(now) {
    const simulatorVisible = !document.hidden && !document.querySelector("#simulator-view")?.hidden;
    if (!simulatorVisible) {
      previousFrame = null;
      frameRequest = requestAnimationFrame(tick);
      return;
    }
    if (previousFrame !== null) phaseTime = (phaseTime + (now - previousFrame) / 1000) % duration;
    previousFrame = now;
    // Thirty paints per second keep the waveform legible while reducing canvas
    // and DOM work on smaller devices. The phase still follows elapsed time.
    if (now - lastPaint >= 1000 / 30) {
      redraw();
      lastPaint = now;
    }
    frameRequest = requestAnimationFrame(tick);
  }

  return {
    replace(nextSamples) {
      samples = nextSamples;
      duration = samples[samples.length - 1]?.time || 1;
      for (const chart of charts) updateScale(chart, samples);
      phaseTime %= duration;
      redraw();
    },
    setPaused(value) {
      paused = value;
      if (frameRequest !== null) cancelAnimationFrame(frameRequest);
      frameRequest = null;
      previousFrame = null;
      if (!paused && samples.length) frameRequest = requestAnimationFrame(tick);
      redraw();
    },
    get paused() {
      return paused;
    },
  };
}

function sampleAtTime(samples, time) {
  let first = 0;
  let last = samples.length - 1;
  while (first < last) {
    const midpoint = Math.ceil((first + last) / 2);
    if (samples[midpoint].time <= time) first = midpoint;
    else last = midpoint - 1;
  }
  return samples[first];
}

function updateScale(chart, samples) {
  let minimum = chart.low;
  let maximum = chart.high;
  for (const sample of samples) {
    if (!Number.isFinite(sample[chart.field])) continue;
    minimum = Math.min(minimum, sample[chart.field]);
    maximum = Math.max(maximum, sample[chart.field]);
  }
  chart.minimum = Math.floor(minimum / chart.step) * chart.step;
  chart.maximum = Math.ceil(maximum / chart.step) * chart.step;
}

function drawTrace(chart, samples, duration, phaseTime) {
  const { canvas, field, color, minimum, maximum } = chart;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * pixelRatio);
  const pixelHeight = Math.round(height * pixelRatio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const plotLeft = 30;
  const plotRight = width - 6;
  const compact = height <= 75;
  const plotTop = compact ? 6 : 10;
  const plotBottom = height - (chart.timeAxis ? (compact ? 16 : 24) : 7);
  if (plotBottom <= plotTop || plotRight <= plotLeft) return;
  const x = time => plotLeft + (plotRight - plotLeft) * time / duration;
  const y = value => plotBottom - (plotBottom - plotTop) * (value - minimum) / (maximum - minimum);
  ctx.lineWidth = 1;
  ctx.font = (compact ? "9px" : "10px") + " ui-monospace, monospace";
  ctx.textBaseline = "middle";
  ctx.direction = "ltr";
  ctx.textAlign = "left";

  for (let time = 0; time <= duration; time++) {
    ctx.strokeStyle = time % 4 === 0 ? "#293d4f" : "#192b3b";
    ctx.beginPath();
    ctx.moveTo(x(time), plotTop);
    ctx.lineTo(x(time), plotBottom);
    ctx.stroke();
  }
  if (chart.timeAxis) {
    ctx.fillStyle = "#a1b2c5";
    const tickSpacing = width < 240 && duration >= 16 ? 8 : 4;
    for (let time = 0; time <= duration; time += tickSpacing) {
      const label = time + " s";
      ctx.fillText(label, Math.min(x(time), plotRight - ctx.measureText(label).width), height - (compact ? 5 : 9));
    }
  }
  for (let index = 0; index <= 4; index++) {
    const value = Math.round(minimum + (maximum - minimum) * index / 4);
    ctx.strokeStyle = value === 0 ? "#425a70" : "#26394b";
    ctx.beginPath();
    ctx.moveTo(plotLeft, y(value));
    ctx.lineTo(plotRight, y(value));
    ctx.stroke();
    if (index % 2 === 0) {
      ctx.fillStyle = "#a1b2c5";
      ctx.fillText(String(value), 2, y(value));
    }
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  let started = false;
  for (const sample of samples) {
    if (!Number.isFinite(sample[field])) {
      started = false;
      continue;
    }
    const px = x(sample.time);
    const py = y(sample[field]);
    if (!started) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
    started = true;
  }
  ctx.stroke();

  const sweep = x(phaseTime);
  ctx.strokeStyle = "#ddf2ff66";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sweep, plotTop);
  ctx.lineTo(sweep, plotBottom);
  ctx.stroke();
}
