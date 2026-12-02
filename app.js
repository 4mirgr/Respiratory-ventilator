import { airwayTraining as airwayTrainingFa, courseChapters as courseChaptersFa, lesson as lessonFa, scenarios as scenariosFa, conditions as conditionsFa, modes as modesFa, contentEn } from "./content.js?v=10-regional-holds";
import { simulate } from "./model.js?v=10-regional-holds";
import { createWaveforms } from "./waveforms.js?v=4-airway";
import { createOrganMotion } from "./organ-motion.js?v=4-airway";
import { startOfflineAccess } from "./offline-access.js?v=1";

const find = selector => document.querySelector(selector);
const contentFa = { airwayTraining: airwayTrainingFa, courseChapters: courseChaptersFa, lesson: lessonFa, scenarios: scenariosFa, conditions: conditionsFa, modes: modesFa };
let language = (() => { try { return localStorage.getItem("ventilator-language") === "en" ? "en" : "fa"; } catch { return "fa"; } })();
let { airwayTraining, courseChapters, lesson, scenarios, conditions, modes } = language === "en" ? contentEn : contentFa;
const tx = (fa, en) => language === "en" ? en : fa;

const defaults = {
  mode: "VC", rr: 14, vt: 450, peep: 5, fio2: 21, ie: 2, inspPressure: 12, pressureSupport: 8,
  heartRate: null, airway: "clear", airwaySeverity: 50, hold: "none",
};
const settings = { ...defaults };
const controlDefinitions = [
  { key: "rr", label: "RR", name: "تعداد تنفس در دقیقه", nameEn: "Respiratory rate, breaths per minute", min: 6, max: 35, step: 1 },
  { key: "vt", label: "Vₜ", name: "حجم جاری هدف بر حسب میلی‌لیتر", nameEn: "Target tidal volume, millilitres", min: 200, max: 800, step: 5, modes: ["VC", "SIMV"] },
  { key: "peep", label: "PEEP", name: "فشار مثبت انتهای بازدم", nameEn: "Positive end-expiratory pressure", min: 0, max: 20, step: 1 },
  { key: "fio2", label: "FiO₂", name: "درصد اکسیژن دمی", nameEn: "Inspired oxygen percentage", min: 21, max: 100, step: 1, format: value => value + "%" },
  { key: "ie", label: "I:E", name: "نسبت زمان دم به بازدم", nameEn: "Inspiratory to expiratory time ratio", min: 0.5, max: 5, step: 0.5, format: value => "1:" + value },
  { key: "inspPressure", label: "ΔPinsp", name: "فشار دمی بالاتر از فشار بازدمی", nameEn: "Inspiratory pressure above expiratory pressure", min: 4, max: 28, step: 1, modes: ["PC", "BILEVEL"] },
  { key: "pressureSupport", label: "PS", name: "فشار حمایتی در تنفس خودبه‌خودی", nameEn: "Pressure support during spontaneous breaths", min: 0, max: 24, step: 1, modes: ["SIMV"] },
  { key: "heartRate", label: "HR", name: "ضربان قلب در نمای شماتیک، بر حسب ضربان در دقیقه", nameEn: "Heart rate in the schematic, beats per minute", min: 35, max: 190, step: 1 },
];
const mechanicsDefinitions = [
  { key: "compliance", label: "کامپلاینس", labelEn: "Compliance", name: "کامپلاینس دستگاه تنفسی بر حسب میلی‌لیتر بر سانتی‌متر آب", nameEn: "Respiratory system compliance, mL per cmH₂O", min: 15, max: 100 },
  { key: "resistance", label: "مقاومت", labelEn: "Resistance", name: "مقاومت راه هوایی بر حسب سانتی‌متر آب بر لیتر در ثانیه", nameEn: "Airway resistance, cmH₂O per L/s", min: 4, max: 40 },
];
const controlElements = new Map();
const mechanicsElements = new Map();
const airwayElements = new Map();
const mechanicsOverrides = {};
const caseSelect = find("#case-select");
const conditionSelect = find("#condition-select");
const modeSelect = find("#mode-select");
const airwaySelect = find("#airway-select");
const pauseButton = find("#pause-monitor");
const breathIndicators = [find("#breath-phase"), find("#monitor-breath-phase")];
const organMotion = createOrganMotion();
const deviceTabs = [...document.querySelectorAll(".device-navigation button")];
const pagers = new Map();
let regionalMaximum = 1;
let bicarbonate = null;
let renderedScenario = null;
let offlineState = { status: "not-ready" };
let offlineController = null;
let practiceBaseline = null;

function renderOfflineAccess() {
  const expiry = offlineState.validUntil;
  const active = offlineState.status === "ready" && Number.isSafeInteger(expiry) && Date.now() < expiry * 1000;
  const date = active ? new Intl.DateTimeFormat(language === "en" ? "en-US" : "fa-IR", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran",
  }).format(new Date(expiry * 1000)) : "";
  const label = active ? tx("دسترسی کامل آفلاین تا ", "Full offline access until ") + date
    : offlineState.status === "free" ? tx("این حساب فعلا دسترسی آفلاین کامل ندارد.", "This account does not currently have full offline access.")
    : offlineState.status === "unsupported" ? tx("نصب آفلاین در این مرورگر پشتیبانی نمی شود.", "Offline installation is unsupported in this browser.")
    : offlineState.status === "expired" ? tx("مهلت آفلاین پایان یافته است. برای تمدید وصل شوید.", "Offline access has expired. Reconnect to renew it.")
    : tx("برای آماده شدن آفلاین، هنگام اتصال با حساب خود وارد شوید.", "Sign in online to prepare offline access.");
  setText("#offline-status", label);
  const lock = find("#offline-lock");
  const previouslyHidden = lock.hidden;
  lock.hidden = !(offlineState.status === "expired" ||
    (offlineState.status === "ready" && !active) || (!navigator.onLine && !active));
  if (previouslyHidden && !lock.hidden) find("#offline-lock-title").focus({ preventScroll: true });
}

const chart = createWaveforms(sample => {
  const phase = sample.flow > 0.75 ? "inspiration" : sample.flow < -0.75 ? "expiration" : "low";
  for (const indicator of breathIndicators) {
    if (indicator.textContent !== phase) {
      indicator.textContent = phase === "inspiration" ? tx("دم", "Inspiration") : phase === "expiration" ? tx("بازدم", "Expiration") : tx("جریان کم", "Low flow");
      indicator.dataset.phase = phase;
    }
  }
  organMotion.updateBreath(sample);
  updateRegionalFrame(sample.regional);
});

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function replaceContents(element, ...children) {
  while (element.firstChild) element.removeChild(element.firstChild);
  element.append(...children);
}

function setText(selector, value) {
  find(selector).textContent = value;
}

function makeSourceLink(source) {
  const link = node("a", source.label);
  link.href = source.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function fillSelect(select, items, label) {
  replaceContents(select);
  for (const item of items) select.add(new Option(label(item), item.id));
}

function createPager(view) {
  let pages = [...view.querySelectorAll("[data-panel-page]")];
  const nav = node("nav", undefined, "page-navigation");
  nav.setAttribute("aria-label", tx("صفحه‌های این بخش", "Pages in this section"));
  const previous = node("button", tx("قبلی", "Previous"), "text-button");
  const next = node("button", tx("بعدی", "Next"), "text-button");
  previous.type = next.type = "button";
  const select = node("select", undefined, "page-select");
  select.setAttribute("aria-label", tx("انتخاب صفحه", "Select page"));
  nav.append(previous, select, next);
  view.append(nav);
  let available = [];

  function show(key) {
    const index = Math.max(0, available.findIndex(page => page.dataset.panelPage === key));
    const active = available[index];
    for (const page of pages) page.hidden = page !== active;
    select.value = active.dataset.panelPage;
    previous.disabled = index === 0;
    next.disabled = index === available.length - 1;
  }

  function refresh() {
    pages = [...view.querySelectorAll("[data-panel-page]")];
    nav.setAttribute("aria-label", tx("صفحه‌های این بخش", "Pages in this section"));
    previous.textContent = tx("قبلی", "Previous");
    next.textContent = tx("بعدی", "Next");
    select.setAttribute("aria-label", tx("انتخاب صفحه", "Select page"));
    const prior = select.value;
    available = pages.filter(page => !page.closest("[data-optional-pages][hidden]"));
    replaceContents(select, ...available.map(page => new Option(page.dataset.pageTitle, page.dataset.panelPage)));
    show(prior);
  }

  function move(offset, button) {
    show(available[select.selectedIndex + offset].dataset.panelPage);
    if (button.disabled) select.focus();
  }

  previous.addEventListener("click", () => move(-1, previous));
  next.addEventListener("click", () => move(1, next));
  select.addEventListener("change", () => show(select.value));
  refresh();
  return { refresh };
}

function selectedScenario() {
  return scenarios.find(item => item.id === caseSelect.value) ?? scenarios[0];
}

function selectedCondition() {
  return conditions.find(item => item.id === conditionSelect.value) ?? conditions[0];
}

function format(value, digits = 0) {
  return Number.isFinite(value) ? value.toFixed(digits) : "—";
}

function buildControls(definitions, selector, elements, values) {
  for (const config of definitions) {
    const wrapper = node("div", undefined, "setting");
    wrapper.dataset.control = config.key;
    const input = node("input");
    input.type = "range";
    input.id = "control-" + config.key;
    input.min = config.min;
    input.max = config.max;
    input.step = config.step ?? 1;
    input.setAttribute("aria-label", tx(config.name, config.nameEn ?? config.name));
    const label = node("label");
    label.htmlFor = input.id;
    const abbreviation = node("abbr", tx(config.label, config.labelEn ?? config.label));
    abbreviation.title = tx(config.name, config.nameEn ?? config.name);
    const output = node("output");
    output.htmlFor = input.id;
    label.append(abbreviation, output);
    wrapper.append(label, input);
    find(selector).append(wrapper);
    elements.set(config.key, { input, output, wrapper, abbreviation });

    input.addEventListener("input", () => {
      values[config.key] = Number(input.value);
      render();
    });
  }
}

function updateControls(heartRate) {
  const spontaneous = ["CPAP", "BILEVEL"].includes(settings.mode);
  const intermittent = settings.mode === "SIMV";
  for (const config of controlDefinitions) {
    const { input, output, wrapper, abbreviation } = controlElements.get(config.key);
    abbreviation.title = tx(config.name, config.nameEn ?? config.name);
    input.setAttribute("aria-label", abbreviation.title);
    const value = config.key === "heartRate" ? heartRate : settings[config.key];
    input.value = value;
    const display = config.format?.(value) ?? value;
    output.value = display;
    input.setAttribute("aria-valuetext", String(display));
    wrapper.hidden = Boolean(config.modes && !config.modes.includes(settings.mode));
    if (config.key === "rr") {
      const label = spontaneous ? tx("تعداد تنفس خودبه‌خودی مدل", "Modelled spontaneous respiratory rate") : intermittent ? tx("تعداد نفس اجباری تنظیم‌شده", "Set mandatory respiratory rate") : tx(config.name, config.nameEn ?? config.name);
      abbreviation.textContent = intermittent ? "RR set" : config.label;
      abbreviation.title = label;
      input.setAttribute("aria-label", label);
    }
    if (config.key === "peep") abbreviation.textContent = settings.mode === "BILEVEL" ? "EPAP" : settings.mode === "CPAP" ? "CPAP" : config.label;
  }
}

function updateRegionalFrame(sample) {
  if (!sample) return;
  for (const id of ["fast", "slow"]) {
    const volume = Math.max(0, sample[id + "Volume"] ?? 0);
    setText("#region-" + id + "-volume", format(volume));
    find("#region-" + id + "-shape").style.setProperty("--regional-fill", Math.min(100, volume / regionalMaximum * 100) + "%");
  }
}

function updateRegional(regional) {
  if (!regional) return;
  regionalMaximum = Math.max(1, ...regional.samples.flatMap(sample => [sample.fastVolume, sample.slowVolume]));
  for (const unit of regional.units) setText("#region-" + unit.id + "-tau", format(unit.timeConstant, 2));
}

function updateHold(hold, metrics) {
  const active = settings.hold !== "none";
  const available = active && hold?.available;
  const status = find("#hold-status");
  status.hidden = !available;
  status.textContent = settings.hold === "inspiratory" ? tx("مکث دمی", "Inspiratory hold") : tx("مکث بازدمی", "Expiratory hold");
  for (const [id, type] of [["#hold-inspiratory", "inspiratory"], ["#hold-expiratory", "expiratory"]]) {
    find(id).setAttribute("aria-pressed", String(settings.hold === type));
  }
  const reading = !active ? tx("یکی از مکث ها را انتخاب کن.", "Select a hold maneuver.")
    : !hold?.available ? hold?.reason === "blocked"
      ? tx("انسداد کامل لوله، اندازه گیری فشار مکث را ناممکن می کند.", "Complete tube blockage prevents a hold pressure reading.")
      : tx("مکث فقط در نفس اجباری بدون تلاش خودبه خودی بیمار قابل اندازه گیری است.", "A hold reading requires a passive mandatory breath without spontaneous effort.")
    : settings.hold === "inspiratory"
      ? tx("فشار پلاتو در مکث دمی: ", "Inspiratory hold plateau pressure: ") + format(metrics.holdPlateau ?? hold.pressure, 1) + " cmH₂O"
      : tx("فشار کل پایان بازدم: ", "Total end-expiratory pressure: ") + format(hold.pressure, 1) + " cmH₂O · " + tx("فشار مثبت ذاتی: ", "Intrinsic PEEP: ") + format(metrics.holdIntrinsicPeep, 1) + " cmH₂O";
  setText("#hold-reading", reading);
}

function updateMonitor(metrics, scenario, mode) {
  setText("#monitor-mode", mode.short);
  setText("#monitor-case", scenario.title);
  find("#monitor-case").title = scenario.title;
  setText("#metric-peak", format(metrics.peak, 1));
  const measuredPlateau = Number.isFinite(metrics.holdPlateau);
  setText("#metric-plateau", format(measuredPlateau ? metrics.holdPlateau : metrics.plateau, 1));
  const plateauLabel = find("#metric-plateau-label");
  plateauLabel.textContent = measuredPlateau ? "Pplat" : "Pplat*";
  plateauLabel.title = measuredPlateau ? tx("فشار پلاتو در مکث دمی مدل", "Modeled inspiratory hold plateau pressure") : tx("برآورد فشار پلاتو", "Estimated plateau pressure");
  setText("#metric-vt", format(metrics.tidalVolume));
  setText("#metric-ve", format(metrics.minuteVentilation, 1));
  const measuredIntrinsic = Number.isFinite(metrics.holdIntrinsicPeep);
  setText("#metric-auto-peep", format(measuredIntrinsic ? metrics.holdIntrinsicPeep : metrics.intrinsicPeep, 1));
  const peepLabel = find("#metric-auto-peep-label");
  peepLabel.textContent = measuredIntrinsic ? "Auto-PEEP" : "Auto-PEEP*";
  peepLabel.title = measuredIntrinsic ? tx("فشار مثبت ذاتی در مکث بازدمی مدل", "Modeled expiratory hold intrinsic PEEP") : tx("برآورد فشار مثبت ذاتی پایان بازدم", "Estimated intrinsic positive end-expiratory pressure");
  setText("#monitor-rr", format(metrics.breathsPerMinute, 1).replace(/\.0$/, ""));
  const seconds = Number.isFinite(metrics.expiratoryTime) ? format(metrics.expiratoryTime, 2) : "—";
  setText("#monitor-note", tx("زمان بازدم ", "Expiratory time ") + seconds + tx(" ثانیه · ", " s · ") + mode.watch);
  setText("#waveform-summary", tx("خلاصه موج های مدل: فشار پیک ", "Model waveform summary: peak pressure ") + format(metrics.peak, 1) +
    tx("، فشار پلاتو ", ", plateau pressure ") + format(metrics.plateau, 1) +
    tx(" سانتی متر آب؛ حجم جاری ", " cmH₂O; tidal volume ") + format(metrics.tidalVolume) +
    tx(" میلی لیتر؛ فشار مثبت ذاتی انتهای بازدم ", " mL; intrinsic end-expiratory pressure ") +
    format(metrics.intrinsicPeep, 1) + " cmH₂O.");
}

function updateLab(gas, scenario, condition, heartRate) {
  setText("#gas-ph", format(gas.ph, 2));
  setText("#gas-paco2", format(gas.paco2, 1));
  setText("#gas-pao2", format(gas.pao2));
  setText("#gas-hco3", format(gas.hco3, 1));
  setText("#gas-spo2", format(gas.spo2));
  setText("#monitor-spo2", format(gas.spo2));
  const gasNote = find("#gas-note");
  const gasMessage = {
    "insufficient-ventilation": tx("در این وضعیت، تهویهٔ مؤثر برای برآورد گازهای خون در حالت پایدار کافی نیست.", "Effective ventilation is insufficient for a steady-state blood gas estimate in this model."),
    "oxygen-extraction-limit": tx("در این وضعیت مدل نمی‌تواند اکسیژن شریانی را برآورد کند.", "The model cannot estimate arterial oxygen under these conditions."),
  }[gas.status] ?? "";
  if (gasMessage !== gasNote.textContent) gasNote.textContent = gasMessage;
  gasNote.hidden = !gasMessage;
  let phState = "—";
  if (Number.isFinite(gas.ph)) {
    phState = gas.ph < 7.35 ? tx("اسیدمی", "Acidemia") : gas.ph > 7.45 ? tx("آلکالمی", "Alkalemia") : tx("محدودهٔ معمول", "Typical range");
  }
  setText("#ph-state", phState);
  setText("#cardiac-output", format(scenario.cardiacOutput, 1) + " L/min");
  setText("#heart-rate", heartRate + " bpm");
  setText("#monitor-heart-rate", heartRate);
  organMotion.setHeartRate(heartRate);
  organMotion.setCondition(condition.id);
  setText("#shunt-value", Number.isFinite(gas.effectiveShunt) ? format(gas.effectiveShunt * 100) + "%" : "—");
  setText("#alveolar-ventilation", Number.isFinite(gas.alveolarVentilation) ? format(gas.alveolarVentilation, 1) + " L/min" : "—");
  setText("#alveolar-oxygen", Number.isFinite(gas.alveolarOxygen) ? format(gas.alveolarOxygen) + " mmHg" : "—");
  setText("#condition-description", condition.description);
  find("#control-hco3").value = scenario.hco3;
  find("#value-hco3").value = format(scenario.hco3);
}

function renderScenario(scenario) {
  if (renderedScenario === scenario.id) return;
  renderedScenario = scenario.id;
  setText("#case-title", scenario.title);
  setText("#case-summary", scenario.summary);
  setText("#case-clinic", scenario.clinic);

  const { training } = scenario;
  const source = find("#case-source");
  source.href = scenario.source.url;
  source.textContent = scenario.source.label + " ↗";
  source.hidden = Boolean(training);
  find("#case-training").hidden = !training;
  pagers.get("#device-settings-view").refresh();
  if (!training) return;

  setText("#case-presentation", training.presentation);
  setText("#case-challenge", training.challenge);
  setText("#case-answer", training.answer);
  setText("#case-limitations", training.limitations);
  const references = training.references.map(reference => {
    const item = node("li");
    item.append(makeSourceLink(reference), node("p", reference.note));
    return item;
  });
  replaceContents(find("#case-training-references"), ...references);
}

function renderAirway(airway) {
  const state = airwayTraining.states.find(state => state.id === airway.id);
  const active = airway.id !== "clear";
  const blocked = airway.id === "blocked";
  airwaySelect.value = airway.id;
  const { input, output } = airwayElements.get("airwaySeverity");
  input.disabled = !active || blocked;
  input.value = airway.severity;
  output.value = format(airway.severity);
  input.setAttribute("aria-valuetext", output.value + tx(" از ۱۰۰ در مقیاس تمرین", " of 100 on an educational scale"));
  setText("#airway-description", state.description);
  const resistance = value => Number.isFinite(value) ? format(value, 1) + " cmH₂O/(L/s)" : "—";
  setText("#airway-resistance-in", resistance(airway.addedInspiratoryResistance));
  setText("#airway-resistance-out", resistance(airway.addedExpiratoryResistance));
  const tube = find("#airway-tube");
  tube.dataset.airway = airway.severity > 0 ? state.id : "clear";
  tube.style.setProperty("--airway-opening", (blocked ? 0 : 100 - airway.severity * 0.72) + "%");
  const status = find("#airway-status");
  status.hidden = !active || airway.severity === 0;
  status.textContent = state.badge ?? state.title;
  status.setAttribute("aria-label", state.title);
  find("#pressure-unit").hidden = blocked;
  find("#pressure-unavailable").hidden = !blocked;
}

function render() {
  const base = selectedScenario();
  const condition = selectedCondition();
  const scenario = { ...base, ...base.effects?.[condition.id], ...mechanicsOverrides };
  if (bicarbonate !== null) scenario.hco3 = bicarbonate;
  const mode = modes.find(item => item.id === settings.mode) ?? modes[0];
  const { samples, metrics, gas, airway, hold, regional } = simulate(scenario, settings);
  if (regional?.samples.length === samples.length) {
    for (let index = 0; index < samples.length; index++) samples[index].regional = regional.samples[index];
  }
  updateRegional(regional);
  const heartRate = settings.heartRate ?? (condition.id === "rapid-rhythm" ? 145 : 78);

  updateControls(heartRate);
  for (const [key, { input, output }] of mechanicsElements) {
    input.value = scenario[key];
    output.value = format(scenario[key]);
  }
  find("#mechanics-override-note").hidden = !Object.keys(mechanicsOverrides).length;
  setText("#mode-code", mode.short);
  setText("#mode-description", mode.description);
  renderScenario(base);
  organMotion.setBreathingPattern(samples[0]);
  chart.replace(samples);
  updateMonitor(metrics, base, mode);
  updateLab(gas, scenario, condition, heartRate);
  renderAirway(airway);
  updateHold(hold, metrics);
  return hold;
}

function resetSettings() {
  conditionSelect.value = conditions[0].id;
  bicarbonate = null;
  resetMechanics();
  Object.assign(settings, defaults, selectedScenario().defaults);
  modeSelect.value = settings.mode;
  render();
}

function resetMechanics() {
  for (const { key } of mechanicsDefinitions) delete mechanicsOverrides[key];
}

function showView(lessonVisible) {
  document.body.classList.toggle("simulator-active", !lessonVisible);
  find("#simulator-view").hidden = lessonVisible;
  find("#lesson-view").hidden = !lessonVisible;
  find("#tab-simulator").classList.toggle("selected", !lessonVisible);
  find("#tab-lesson").classList.toggle("selected", lessonVisible);
  find("#tab-simulator").setAttribute("aria-pressed", String(!lessonVisible));
  find("#tab-lesson").setAttribute("aria-pressed", String(lessonVisible));
  (lessonVisible ? find("#lesson-title") : find("#simulator-title")).focus({ preventScroll: true });
}

function showDeviceTab(active) {
  for (const button of deviceTabs) {
    const selected = button === active;
    button.setAttribute("aria-pressed", String(selected));
    document.getElementById(button.getAttribute("aria-controls")).hidden = !selected;
  }
  find("#controls").hidden = active.id !== "device-monitor-tab";
}

function setPaused(paused) {
  chart.setPaused(paused);
  organMotion.setPaused(paused);
  const name = paused ? tx("اجرای نمایش موج‌ها و اندام‌ها", "Resume waveforms and organ animation") : tx("توقف نمایش موج‌ها و اندام‌ها", "Pause waveforms and organ animation");
  pauseButton.title = name;
  pauseButton.setAttribute("aria-label", name);
  pauseButton.setAttribute("aria-pressed", String(paused));
  const status = find("#monitor-status");
  status.classList.toggle("paused", paused);
  status.lastElementChild.textContent = paused ? tx("متوقف", "Paused") : tx("در حال اجرا", "Running");
}

function appendSources(list, sources) {
  for (const source of sources) {
    const item = node("li");
    item.append(makeSourceLink(source));
    list.append(item);
  }
}

let lessonChapterIndex = 0;
let lessonPane = "reading";
let practiceIndex = 0;
const practiceChallenges = [
  {
    scenario: "asthma", key: "ie", target: 4,
    titleFa: "آسم شدید · فرصت بازدم", titleEn: "Severe asthma · expiratory time",
    promptFa: "در بیمار فرضیِ آسم شدید، فقط نسبت دم به بازدم (Inspiratory-to-Expiratory Ratio, I:E) را از ۱:۲ به ۱:۴ تغییر بده. سپس جریان انتهای بازدم و فشار مثبت ذاتی انتهای بازدم (Intrinsic PEEP) را روی مانیتور مقایسه کن.",
    promptEn: "In the fictional severe-asthma case, change only the inspiratory-to-expiratory ratio (I:E) from 1:2 to 1:4. Then compare end-expiratory flow and intrinsic positive end-expiratory pressure (PEEP) on the monitor.",
    rationaleFa: "فرصت بازدم بیشتر می شود؛ در این مدل حبس هوا کمتر می شود. فشار پیک ممکن است با جریان دمی بالاتر افزایش یابد.",
    rationaleEn: "Expiration has more time and modeled air trapping falls. Peak pressure can rise because inspiratory flow is higher.",
  },
  {
    scenario: "post-op-atelectasis", key: "peep", target: 9,
    titleFa: "آتلکتازی پس از عمل · فشار بازدم", titleEn: "Postoperative atelectasis · expiratory pressure",
    promptFa: "در بیمار فرضیِ آتلکتازی، فقط فشار مثبت انتهای بازدم (Positive End-Expiratory Pressure, PEEP) را از ۵ به ۹ سانتی متر آب برسان. اثر مدل شده را بر اکسیژناسیون و فشار پلاتو بررسی کن.",
    promptEn: "In the fictional atelectasis case, change only positive end-expiratory pressure (PEEP) from 5 to 9 cmH₂O. Inspect modeled oxygenation and plateau pressure.",
    rationaleFa: "بخشی از شانت فرضی در این کیس به فشار پاسخ می دهد؛ این پاسخ برای همه بیماران قابل تعمیم نیست.",
    rationaleEn: "Some fictional shunt in this case responds to pressure; this response cannot be generalized to every patient.",
  },
  {
    scenario: "aspiration", key: "fio2", target: 60,
    titleFa: "آسپیراسیون · اکسیژن دمی", titleEn: "Aspiration · inspired oxygen",
    promptFa: "در کیس فرضیِ آسپیراسیون، فقط کسر اکسیژن دمی (Fraction of Inspired Oxygen, FiO₂) را از ۴۰٪ به ۶۰٪ برسان. فشار اکسیژن شریانی و شانت مؤثر را مقایسه کن.",
    promptEn: "In the fictional aspiration case, change only fraction of inspired oxygen (FiO₂) from 40% to 60%. Compare arterial oxygen tension and effective shunt.",
    rationaleFa: "اکسیژن آلوئولی مدل افزایش می یابد، ولی شانت ثابت می ماند و پاسخ اکسیژناسیون را محدود می کند.",
    rationaleEn: "Modeled alveolar oxygen rises, while shunt remains unchanged and limits the oxygenation response.",
  },
  {
    scenario: "sepsis-acidosis", key: "rr", target: 25,
    titleFa: "اسیدوز در سپسیس · تعداد تنفس", titleEn: "Sepsis acidosis · respiratory rate",
    promptFa: "در کیس فرضیِ سپسیس، فقط تعداد تنفس (Respiratory Rate, RR) را از ۱۸ به ۲۵ نفس در دقیقه برسان. دی اکسید کربن شریانی و مدت بازدم را بررسی کن.",
    promptEn: "In the fictional sepsis case, change only respiratory rate (RR) from 18 to 25 breaths per minute. Examine arterial carbon dioxide and expiratory time.",
    rationaleFa: "تهویه آلوئولی در مدل بیشتر و دی اکسید کربن کمتر می شود؛ زمان بازدم کوتاه تر را نیز باید دید.",
    rationaleEn: "Modeled alveolar ventilation rises and carbon dioxide falls; expiratory time also becomes shorter.",
  },
];

function courseTable(headers, rows) {
  const table = node("table", undefined, "course-table");
  const head = node("thead");
  const headings = node("tr");
  for (const heading of headers) headings.append(node("th", heading));
  head.append(headings);
  const body = node("tbody");
  for (const row of rows) {
    const tr = node("tr");
    for (const value of row) tr.append(node("td", value));
    body.append(tr);
  }
  table.append(head, body);
  return table;
}

function courseList(items, className = "course-points") {
  const list = node("ul", undefined, className);
  for (const item of items) list.append(node("li", item));
  return list;
}

function lessonDetail(title, contents, className = "concept-card", open = false) {
  const detail = node("details", undefined, className);
  const summary = node("summary");
  summary.append(node("span", title), node("span", "+", "detail-symbol"));
  detail.open = open;
  detail.append(summary, ...contents);
  return detail;
}

function lessonChapter(title, lead) {
  const article = node("article", undefined, "reading-chapter");
  article.append(node("span", tx("درسنامه تعاملی", "Interactive reading"), "reading-kicker"), node("h3", title), node("p", lead, "reading-lead"));
  return article;
}

function introChapter() {
  const chapter = lessonChapter(lesson.title, lesson.intro);
  const volumeDiagram = node("div", undefined, "volume-diagram");
  volumeDiagram.dir = "ltr";
  volumeDiagram.setAttribute("role", "img");
  volumeDiagram.setAttribute("aria-label", tx("بخش های ظرفیت کل ریه: حجم ذخیره دمی، حجم جاری، حجم ذخیره بازدمی و حجم باقیمانده", "Total lung capacity: inspiratory reserve, tidal volume, expiratory reserve and residual volume"));
  for (const text of ["IRV", "Vₜ", "ERV", "RV"]) volumeDiagram.append(node("div", text));
  chapter.append(volumeDiagram);
  for (const [start, titleFa, titleEn] of [[0, "حجم های ریه (Lung Volumes)", "Lung volumes"], [4, "ظرفیت های ریه (Lung Capacities)", "Lung capacities"]]) {
    const grid = node("div", undefined, "reading-volume-grid");
    for (const item of lesson.volumes.slice(start, start + 4)) {
      const entry = node("article", undefined, "volume-entry");
      const abbr = node("span", item.abbr, "mono"); abbr.dir = "ltr";
      entry.append(abbr, node("h4", item.name), node("strong", item.value), node("p", item.definition));
      grid.append(entry);
    }
    chapter.append(lessonDetail(tx(titleFa, titleEn), [grid], "concept-card", start === 0));
  }
  for (const concept of lesson.concepts) chapter.append(lessonDetail(concept.title, [node("p", concept.body)]));
  const sourcesList = node("ul", undefined, "reader-references");
  appendSources(sourcesList, lesson.sources);
  chapter.append(lessonDetail(tx("منابع علمی", "Scientific sources"), [sourcesList], "concept-card source-detail"));
  return chapter;
}

function courseChapter(chapter) {
  const article = lessonChapter(chapter.title, chapter.lead);
  for (const [index, section] of chapter.sections.entries()) {
    const contents = [];
    if (section.table) contents.push(courseTable(section.table.headers, section.table.rows));
    for (const paragraph of section.paragraphs || []) contents.push(node("p", paragraph));
    if (section.bullets) contents.push(courseList(section.bullets));
    article.append(lessonDetail(section.heading, contents, "concept-card", index === 0));
  }
  article.append(lessonDetail(tx("مثال حل شده", "Worked example"), [node("p", chapter.workedExample.prompt), courseList(chapter.workedExample.steps)], "concept-card example-detail"));
  article.append(lessonDetail(tx("نکته های کلیدی", "Key takeaways"), [courseList(chapter.summary)]));
  const glossary = node("dl", undefined, "lesson-glossary");
  for (const term of chapter.glossary) glossary.append(node("dt", term.term), node("dd", term.definition));
  article.append(lessonDetail(tx("واژه نامه", "Glossary"), [glossary]));
  const sourcesList = node("ul", undefined, "reader-references");
  appendSources(sourcesList, chapter.sources);
  article.append(lessonDetail(tx("منابع علمی این فصل", "Chapter references"), [sourcesList], "concept-card source-detail"));
  return article;
}

function modesChapter() {
  const article = lessonChapter(tx("مدهای تهویه", "Ventilation modes"), tx("تفاوت هدف دستگاه، نفس اجباری و تنفس خودبه خودی را با هم مقایسه کن.", "Compare device targets, mandatory breaths and spontaneous breathing."));
  for (const mode of modes) article.append(lessonDetail(mode.short + " · " + mode.title, [
    node("p", mode.description),
    node("h4", tx("کاربرد آموزشی", "Educational use")), node("p", mode.uses),
    node("h4", tx("روی مانیتور ببین", "Inspect on the monitor")), node("p", mode.watch),
  ]));
  return article;
}

function chapterEntries() {
  return [
    { id: "volumes", title: lesson.title, render: introChapter },
    ...courseChapters.map(chapter => ({ id: chapter.id, title: chapter.title, render: () => courseChapter(chapter) })),
    { id: "modes", title: tx("مدهای تهویه", "Ventilation modes"), render: modesChapter },
  ];
}

function showLessonChapter(index) {
  const entries = chapterEntries();
  lessonChapterIndex = Math.min(Math.max(index, 0), entries.length - 1);
  const nav = find("#lesson-chapter-nav");
  replaceContents(nav);
  entries.forEach((entry, itemIndex) => {
    const button = node("button", entry.title, "chapter-button");
    button.type = "button";
    button.setAttribute("aria-current", String(itemIndex === lessonChapterIndex));
    button.addEventListener("click", () => showLessonChapter(itemIndex));
    nav.append(button);
  });
  const reader = find("#lesson-reader");
  replaceContents(reader, entries[lessonChapterIndex].render());
  reader.scrollTop = 0;
}

function showLessonPane(pane) {
  lessonPane = pane;
  const reading = pane === "reading";
  find("#lesson-reading").hidden = !reading;
  find("#lesson-assessment").hidden = reading;
  find("#lesson-reading-tab").setAttribute("aria-pressed", String(reading));
  find("#lesson-assessment-tab").setAttribute("aria-pressed", String(!reading));
}

function downloadHandbook() {
  const chapters = chapterEntries().map(entry => {
    const article = entry.render();
    for (const detail of article.querySelectorAll("details")) detail.open = true;
    return article.outerHTML;
  }).join("\n");
  const style = `@page{size:A4;margin:18mm}*{box-sizing:border-box}body{font-family:Tahoma,Arial,sans-serif;direction:${language === "en" ? "ltr" : "rtl"};color:#102533;background:#e9f4f5;line-height:1.8;margin:0;padding:24px}main{max-width:850px;margin:auto}header{background:#0b2534;color:white;padding:24px;border-radius:14px;margin-bottom:20px}h1{font-size:1.8rem;margin:0}h3{color:#086a75;font-size:1.22rem;margin:0 0 12px}article{background:white;padding:20px;margin:12px 0;border-radius:12px;break-inside:avoid}details{border-bottom:1px solid #bfd4da;padding:10px}summary{font-weight:bold}p{margin:8px 0}table{border-collapse:collapse;width:100%;font-size:.89rem}td,th{border:1px solid #bfd4da;padding:9px;vertical-align:top}th{background:#d9eef0}li{margin:5px 0}a{color:#086a75}.reading-volume-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}@media print{body{background:white;padding:0}header,article{border-radius:0}}`;
  const html = `<!doctype html><html lang="${language}" dir="${language === "en" ? "ltr" : "rtl"}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${tx("جزوه آموزشی ونتیلاتور", "Ventilator learning handbook")}</title><style>${style}</style><main><header><h1>${tx("جزوه آموزشی ونتیلاتور", "Ventilator learning handbook")}</h1><p>${tx("حجم های ریه، تهویه آلوئولی، مکانیک و مدهای ونتیلاتور", "Lung volumes, alveolar ventilation, mechanics and ventilator modes")}</p></header>${chapters}</main></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const link = node("a"); link.href = url; link.download = "ventilator-course-" + language + ".html"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function selectPractice(index) {
  practiceIndex = index;
  const task = practiceChallenges[index];
  for (const [itemIndex, button] of [...find("#practice-list").children].entries()) button.setAttribute("aria-pressed", String(itemIndex === index));
  find("#practice-active").hidden = false;
  setText("#practice-prompt", tx(task.promptFa, task.promptEn));
  find("#practice-feedback").hidden = true;
}

function buildPractice() {
  const list = find("#practice-list"); replaceContents(list);
  for (const [index, task] of practiceChallenges.entries()) {
    const button = node("button", tx(task.titleFa, task.titleEn), "practice-choice");
    button.type = "button";
    button.addEventListener("click", () => selectPractice(index));
    list.append(button);
  }
  selectPractice(practiceIndex);
}

function buildLesson() {
  showLessonChapter(lessonChapterIndex);
  buildQuiz();
  buildPractice();
  showLessonPane(lessonPane);
}

function buildQuiz() {
  const { prompt, options, correct, explanation } = lesson.question;
  const container = find("#quiz-options");
  const feedback = find("#quiz-feedback");
  setText("#quiz-prompt", prompt);
  replaceContents(container);
  feedback.hidden = true;
  options.forEach((option, index) => {
    const answer = node("button", option, "quiz-option");
    answer.type = "button";
    answer.setAttribute("aria-pressed", "false");
    answer.addEventListener("click", () => {
      for (const button of container.children) {
        button.classList.remove("correct", "incorrect");
        button.setAttribute("aria-pressed", "false");
      }
      const isCorrect = index === correct;
      answer.classList.add(isCorrect ? "correct" : "incorrect");
      answer.setAttribute("aria-pressed", "true");
      feedback.hidden = false;
      feedback.textContent = isCorrect ? tx("درست است. ", "Correct. ") + explanation : tx("دوباره تلاش کن. به حجم باقی مانده پس از یک بازدم معمولی فکر کن.", "Try again. Think about the air left after a normal exhalation.");
    });
    container.append(answer);
  });
}

const staticValues = new WeakMap();
function applyStaticLanguage() {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "en" ? "ltr" : "rtl";
  const attributes = ["aria-label", "title", "alt", "content", "href", "page-title"];
  const elements = document.querySelectorAll("[data-en], [data-en-aria-label], [data-en-title], [data-en-alt], [data-en-content], [data-en-href], [data-en-page-title]");
  for (const element of elements) {
    let originals = staticValues.get(element);
    if (!originals) {
      originals = { text: element.textContent };
      for (const attribute of attributes) originals[attribute] = attribute === "page-title" ? element.dataset.pageTitle : element.getAttribute(attribute);
      staticValues.set(element, originals);
    }
    if (element.hasAttribute("data-en")) element.textContent = language === "en" ? element.dataset.en : originals.text;
    for (const attribute of attributes) {
      const english = element.getAttribute("data-en-" + attribute);
      if (english === null) continue;
      const value = language === "en" ? english : originals[attribute];
      if (attribute === "page-title") element.dataset.pageTitle = value;
      else if (value === null) element.removeAttribute(attribute);
      else element.setAttribute(attribute, value);
    }
  }
  const button = find("#language-toggle");
  if (button) {
    button.textContent = language === "en" ? "فارسی" : "EN";
    button.setAttribute("aria-label", tx("تغییر زبان به انگلیسی", "Switch language to Persian"));
    button.title = button.getAttribute("aria-label");
  }
}

function switchLanguage(next) {
  if (next === language) return;
  language = next;
  try { localStorage.setItem("ventilator-language", language); } catch {}
  ({ airwayTraining, courseChapters, lesson, scenarios, conditions, modes } = language === "en" ? contentEn : contentFa);
  applyStaticLanguage();
  for (const [select, items, label] of [
    [caseSelect, scenarios, item => item.title],
    [conditionSelect, conditions, item => item.title],
    [modeSelect, modes, item => item.short + " — " + item.title],
    [airwaySelect, airwayTraining.states, item => item.title],
  ]) {
    const selected = select.value;
    fillSelect(select, items, label);
    select.value = selected;
  }
  for (const config of [...mechanicsDefinitions, ...controlDefinitions]) {
    const control = (mechanicsElements.get(config.key) ?? controlElements.get(config.key));
    control.abbreviation.textContent = tx(config.label, config.labelEn ?? config.label);
    control.abbreviation.title = tx(config.name, config.nameEn ?? config.name);
    control.input.setAttribute("aria-label", control.abbreviation.title);
  }
  const severity = airwayElements.get("airwaySeverity");
  severity.abbreviation.textContent = tx("شدت فرضی تنگی", "Narrowing severity");
  severity.abbreviation.title = tx("شدت تنگی در مقیاس آموزشی", "Illustrative airway narrowing severity");
  severity.input.setAttribute("aria-label", severity.abbreviation.title);
  const airwaySources = find("#airway-sources");
  replaceContents(airwaySources);
  appendSources(airwaySources, airwayTraining.sources);
  buildLesson();
  for (const pager of pagers.values()) pager.refresh();
  renderedScenario = null;
  setPaused(chart.paused);
  render();
  updateFullscreenLabel();
  renderOfflineAccess();
}

function updateFullscreenLabel() {
  const button = find("#fullscreen-toggle");
  const fullscreen = Boolean(document.fullscreenElement);
  button.setAttribute("aria-pressed", String(fullscreen));
  button.lastElementChild.textContent = fullscreen ? tx("خروج از تمام‌صفحه", "Exit fullscreen") : tx("تمام‌صفحه", "Fullscreen");
}

applyStaticLanguage();
find("#language-toggle")?.addEventListener("click", () => switchLanguage(language === "en" ? "fa" : "en"));
fillSelect(caseSelect, scenarios, scenario => scenario.title);
fillSelect(conditionSelect, conditions, condition => condition.title);
fillSelect(modeSelect, modes, mode => mode.short + " — " + mode.title);
fillSelect(airwaySelect, airwayTraining.states, state => state.title);
caseSelect.value = "normal";
buildControls(controlDefinitions, "#controls", controlElements, settings);
buildControls(mechanicsDefinitions, "#mechanic-controls", mechanicsElements, mechanicsOverrides);
buildControls(
  [{ key: "airwaySeverity", label: "شدت فرضی تنگی", labelEn: "Narrowing severity", name: "شدت تنگی در مقیاس آموزشی", nameEn: "Illustrative airway narrowing severity", min: 0, max: 100 }],
  "#airway-control-group", airwayElements, settings,
);
appendSources(find("#airway-sources"), airwayTraining.sources);
buildLesson();
find("#download-handbook").addEventListener("click", downloadHandbook);
for (const selector of ["#device-settings-view", "#device-airway-view", "#device-physiology-view"]) {
  pagers.set(selector, createPager(find(selector)));
}
resetSettings();
setPaused(chart.paused);

caseSelect.addEventListener("change", () => resetSettings());
conditionSelect.addEventListener("change", () => {
  settings.heartRate = null;
  render();
});
modeSelect.addEventListener("change", () => {
  settings.mode = modeSelect.value;
  render();
});
airwaySelect.addEventListener("change", () => {
  settings.airway = airwaySelect.value;
  render();
});
find("#control-hco3").addEventListener("input", event => {
  bicarbonate = Number(event.target.value);
  render();
});
for (const [id, type] of [["#hold-inspiratory", "inspiratory"], ["#hold-expiratory", "expiratory"]]) {
  find(id).addEventListener("click", () => {
    settings.hold = type;
    const hold = render();
    if (hold?.available) {
      setPaused(false);
      showDeviceTab(find("#device-monitor-tab"));
    }
  });
}
find("#hold-clear").addEventListener("click", () => { settings.hold = "none"; render(); });
find("#reset-monitor").addEventListener("click", () => resetSettings());
pauseButton.addEventListener("click", () => setPaused(!chart.paused));
find("#tab-simulator").addEventListener("click", () => showView(false));
find("#tab-lesson").addEventListener("click", () => showView(true));
find("#open-simulator").addEventListener("click", () => showView(false));
find("#lesson-reading-tab").addEventListener("click", () => showLessonPane("reading"));
find("#lesson-assessment-tab").addEventListener("click", () => showLessonPane("assessment"));
find("#practice-open-monitor").addEventListener("click", () => {
  caseSelect.value = practiceChallenges[practiceIndex].scenario;
  resetSettings();
  practiceBaseline = { scenario: caseSelect.value, condition: conditionSelect.value, settings: { ...settings }, mechanics: { ...mechanicsOverrides }, bicarbonate };
  showDeviceTab(find("#device-monitor-tab"));
  showView(false);
});
find("#practice-check").addEventListener("click", () => {
  const task = practiceChallenges[practiceIndex];
  const onlyRequestedChange = practiceBaseline &&
    caseSelect.value === practiceBaseline.scenario && conditionSelect.value === practiceBaseline.condition &&
    bicarbonate === practiceBaseline.bicarbonate &&
    Object.keys({ ...practiceBaseline.mechanics, ...mechanicsOverrides }).every(key => mechanicsOverrides[key] === practiceBaseline.mechanics[key]) &&
    Object.keys(practiceBaseline.settings).every(key => key === task.key || settings[key] === practiceBaseline.settings[key]);
  const correct = onlyRequestedChange && settings[task.key] === task.target;
  const feedback = find("#practice-feedback");
  feedback.hidden = false;
  feedback.dataset.correct = String(correct);
  feedback.textContent = correct
    ? tx("تنظیم خواسته شده ثبت شد. ", "Requested setting reached. ") + tx(task.rationaleFa, task.rationaleEn)
    : tx("هنوز تنظیم هدف دیده نمی شود. کیس فرضی و همان یک متغیر را روی مانیتور بررسی کن.", "The target setting is not shown yet. Check the fictional case and the single requested control on the monitor.");
});
for (const [button, tab] of [
  ["#case-open-monitor", "#device-monitor-tab"],
  ["#airway-open-monitor", "#device-monitor-tab"],
  ["#airway-status", "#device-airway-tab"],
]) {
  find(button).addEventListener("click", () => {
    const target = find(tab);
    showDeviceTab(target);
    target.focus();
  });
}
for (const button of deviceTabs) button.addEventListener("click", () => showDeviceTab(button));

const fullscreenButton = find("#fullscreen-toggle");
document.body.classList.toggle("fullscreen-available", Boolean(document.fullscreenEnabled));
if (document.fullscreenEnabled) {
  fullscreenButton.hidden = false;
  fullscreenButton.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      fullscreenButton.hidden = true;
    }
  });
  document.addEventListener("fullscreenchange", updateFullscreenLabel);
}

find("#offline-clear").addEventListener("click", () => offlineController?.clear());
window.addEventListener("offline", renderOfflineAccess);
window.addEventListener("online", renderOfflineAccess);
renderOfflineAccess();
startOfflineAccess(state => { offlineState = state; renderOfflineAccess(); })
  .then(controller => { offlineController = controller; })
  .catch(() => { offlineState = { status: "not-ready" }; renderOfflineAccess(); });
