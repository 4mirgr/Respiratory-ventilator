// Initial settings, weights and reassessment targets describe fictional adults.
// Guideline recommendations are attributed separately in each case.
const words = (fa, en) => ({ fa, en });

const ats = { labelFa: "انجمن قفسهٔ سینه آمریکا · سندرم زجر تنفسی حاد · ۲۰۲۴", label: "American Thoracic Society · ARDS · 2024", url: "https://doi.org/10.1164/rccm.202311-2011ST" };
const ssc = { labelFa: "کارزار بین‌المللی بقا در سپسیس · تهویهٔ تهاجمی، بندهای ۷۱ تا ۷۵ · ۲۰۲۶", label: "Surviving Sepsis Campaign · 2026 · §71–75", url: "https://doi.org/10.1007/s00134-026-08361-1" };
const bts = { labelFa: "انجمن قفسهٔ سینه و انجمن مراقبت‌های ویژهٔ بریتانیا · بندهای ۱۴ و ۱۵ · ۲۰۱۶", label: "British Thoracic Society / Intensive Care Society · 2016 · §14–15", url: "https://thorax.bmj.com/content/71/Suppl_2/ii1" };
const gold = { labelFa: "ابتکار جهانی بیماری انسدادی مزمن ریه · گزارش ۲۰۲۷", label: "Global Initiative for Chronic Obstructive Lung Disease · 2027", url: "https://goldcopd.org/2027-gold-report-and-pocket-guide/" };
const assessment = { labelFa: "انجمن مراقبت تنفسی آمریکا · ارزیابی بیمار و ونتیلاتور · ۲۰۲۴", label: "American Association for Respiratory Care · Patient–Ventilator Assessment · 2024", url: "https://www.aarc.org/wp-content/uploads/2024/10/patient-ventilator-assessment-aarc-cpg.pdf" };
const suction = { labelFa: "انجمن مراقبت تنفسی آمریکا · ساکشن راه هوایی مصنوعی · ۲۰۲۲", label: "American Association for Respiratory Care · Artificial Airway Suctioning · 2022", url: "https://doi.org/10.4187/respcare.09548" };
const acidBase = { labelFa: "راهنمای حرفه‌ای مرک · اختلالات اسید و باز", label: "Merck Manual Professional · Acid–Base Disorders", url: "https://www.merckmanuals.com/professional/endocrine-and-metabolic-disorders/acid-base-regulation-and-disorders/acid-base-disorders" };

export const residentCases = [
  {
    id: "ards-volume", scenario: "ards", weightKg: 60,
    title: words("حجم جاری و فشار پلاتو در زجر تنفسی حاد", "Tidal volume and plateau pressure in acute respiratory distress syndrome"),
    vignette: words(
      "بیمار مبتلا به سندرم زجر تنفسی حاد (Acute Respiratory Distress Syndrome, ARDS) پس از سپسیس، با مد کنترل حجمی (Volume Control) و بدون تلاش تنفسی تهویه می‌شود. وزن ترازو ۹۰ کیلوگرم است، اما وزن پیش‌بینی‌شده بر پایهٔ قد و جنس (Predicted Body Weight, PBW) ۶۰ کیلوگرم است. حجم جاری فعلی ۶۰۰ میلی‌لیتر است.",
      "A passive adult with sepsis-associated acute respiratory distress syndrome (ARDS) is on volume control. Scale weight is 90 kg, but height- and sex-based predicted body weight (PBW) is 60 kg. Current tidal volume is 600 mL."
    ),
    task: words(
      "حجم جاری (Tidal Volume) را بر پایهٔ وزن پیش‌بینی‌شده تنظیم کن. در صورت نیاز تعداد تنفس (Respiratory Rate) را تغییر بده تا pH در محدودهٔ توافق‌شده برای این تمرین، ۷٫۲۵ تا ۷٫۴۵، باشد. از بخش مکث در مانیتور یک مکث انتهای دم بگیر و نتیجه را با حد فشار پلاتو مقایسه کن.",
      "Choose a protective tidal volume using PBW. Adjust respiratory rate if needed for this exercise’s agreed pH range of 7.25–7.45. Perform an end-inspiratory hold on the monitor and check plateau pressure."
    ),
    initialSettings: { mode: "VC", vt: 600, rr: 20, peep: 10, fio2: 55, ie: 2 },
    allowedSettings: ["vt", "rr"], sources: [ssc, ats, assessment],
  },
  {
    id: "copd-expiration", scenario: "copd",
    title: words("فرصت بازدم در تشدید بیماری انسدادی مزمن ریه", "Expiratory time in obstructive lung disease"),
    vignette: words(
      "در تشدید بیماری انسدادی مزمن ریه (Chronic Obstructive Pulmonary Disease, COPD)، بیمار پس از لوله‌گذاری در مد کنترل حجمی بدون تلاش تنفسی است. دستگاه ۲۴ تنفس در دقیقه می‌دهد. جریان بازدم تا شروع دم بعدی ادامه دارد و در مکث انتهای بازدم، فشار ذاتی حدود ۴ سانتی‌متر آب است.",
      "An intubated adult with an exacerbation of chronic obstructive pulmonary disease (COPD) is passive on volume control at 24 breaths/min. Expiratory flow persists into the next breath. An end-expiratory hold measured about 4 cmH₂O of intrinsic pressure."
    ),
    task: words(
      "تعداد تنفس و نسبت زمان دم به بازدم (Inspiratory-to-Expiratory Ratio, I:E) را برای تخلیهٔ ریه تنظیم کن. در مانیتور مکث انتهای بازدم بگیر؛ فشار مثبت ذاتی انتهای بازدم (Intrinsic Positive End-Expiratory Pressure) باید از مقدار اولیه کمتر شود. برای این بیمار فرضی، تیم pH دست‌کم ۷٫۲۰ را پذیرفته است.",
      "Set respiratory rate and the inspiratory-to-expiratory ratio (I:E) to allow lung emptying. Perform an end-expiratory hold on the monitor and verify intrinsic positive end-expiratory pressure falls below baseline. The fictional team accepts pH at or above 7.20 here."
    ),
    initialSettings: { mode: "VC", rr: 24, ie: 1.5, peep: 5, vt: 435, fio2: 21 },
    allowedSettings: ["rr", "ie"], sources: [bts, assessment, gold],
  },
  {
    id: "sepsis-ventilation", scenario: "sepsis-acidosis", weightKg: 65,
    title: words("تهویه در سپسیس همراه با اسیدوز متابولیک", "Ventilation during sepsis with metabolic acidosis"),
    vignette: words(
      "بیمار با پنومونی یک‌طرفه، سپسیس و نارسایی تنفسی هیپوکسمیک لوله‌گذاری شده است. در ارزیابی فعلی معیارهای سندرم زجر تنفسی حاد (Acute Respiratory Distress Syndrome, ARDS) را ندارد. وزن ایده‌آل محاسبه‌شده از قد و جنس ۶۵ کیلوگرم و بیکربنات ۱۴ میلی‌مول در لیتر است. جبران تنفسی پس از لوله‌گذاری ناکافی است.",
      "An adult with unilateral pneumonia, sepsis and hypoxemic respiratory failure is intubated and currently does not meet criteria for acute respiratory distress syndrome (ARDS). Height- and sex-based ideal weight is 65 kg. Bicarbonate is 14 mmol/L and post-intubation respiratory compensation is inadequate."
    ),
    task: words(
      "حجم جاری و تعداد تنفس را تنظیم کن. هدف این تمرین نزدیک‌کردن فشار دی‌اکسید کربن شریانی (Arterial Carbon Dioxide Tension, PaCO₂) به جبران مورد انتظار است. از فرمول وینتر استفاده کن: یک‌ونیم برابر بیکربنات به‌علاوهٔ ۸، با دامنهٔ ۲ میلی‌متر جیوه در هر جهت. گاز خون و فرصت بازدم را دوباره ببین.",
      "Set tidal volume and respiratory rate. For this exercise, aim for arterial carbon dioxide tension (PaCO₂) near expected compensation. Winter’s estimate is 1.5 × bicarbonate + 8, ±2 mmHg. Reassess simulated blood gas and expiratory time."
    ),
    initialSettings: { mode: "VC", vt: 300, rr: 22, ie: 2, peep: 7, fio2: 35 },
    allowedSettings: ["vt", "rr"], sources: [ssc, acidBase],
  },
  {
    id: "ards-oxygen", scenario: "ards",
    title: words("تنظیم اکسیژن و فشار انتهای بازدم در زجر تنفسی حاد", "Oxygen and end-expiratory pressure in ARDS"),
    vignette: words(
      "بیمار بدون تلاش تنفسی با سندرم زجر تنفسی حاد متوسط (Acute Respiratory Distress Syndrome, ARDS) ناشی از سپسیس تهویه می‌شود. پس از تثبیت گردش خون، تیم می‌خواهد اکسیژن دمی ۸۰٪ را کاهش دهد. فشار مثبت انتهای بازدم (Positive End-Expiratory Pressure, PEEP) فعلاً ۵ سانتی‌متر آب است. بخشی از شانت در این مدل به فشار پاسخ می‌دهد.",
      "A passive adult with moderate sepsis-associated acute respiratory distress syndrome (ARDS) has stabilized hemodynamically. The team plans to reduce inspired oxygen from 80%. Positive end-expiratory pressure (PEEP) is 5 cmH₂O. Some shunt is pressure-responsive in this model."
    ),
    task: words(
      "برای آزمودن راهبرد فشار بالاتر یک PEEP بالاتر انتخاب کن و کسر اکسیژن دمی (Fraction of Inspired Oxygen, FiO₂) را کاهش بده. هدف تعیین‌شده برای این تمرین، فشار اکسیژن شریانی ۶۰ تا ۸۰ میلی‌متر جیوه با اکسیژن حداکثر ۵۰٪ است. فشار پلاتو را با مکث انتهای دم در مانیتور بسنج. در بیمار واقعی پس از هر تغییر گردش خون نیز ارزیابی می‌شود.",
      "Trial a higher PEEP and reduce the fraction of inspired oxygen (FiO₂). The case-specific order is arterial oxygen tension of 60–80 mmHg on no more than 50% oxygen. Measure plateau pressure with an end-inspiratory hold on the monitor. Hemodynamics also require reassessment after each change in practice."
    ),
    initialSettings: { mode: "VC", vt: 360, rr: 20, peep: 5, fio2: 80, ie: 2 },
    allowedSettings: ["peep", "fio2"], sources: [ats, ssc, assessment],
  },
  {
    id: "airway-secretions", scenario: "normal",
    title: words("افزایش فشار اوج با ترشحات لولهٔ تراشه", "High peak pressure with endotracheal secretions"),
    vignette: words(
      "بیمار پایدار با حجم جاری ثابت تهویه می‌شود. فشار اوج (Peak Airway Pressure) بالا رفته، ولی فشار پلاتو در مکث انتهای دم نزدیک مقدار قبلی است. ترشحات در لوله دیده می‌شود و صداهای تنفسی خشن‌اند. در این سناریو تیم، مدار و موقعیت لوله را بررسی کرده است.",
      "A stable passive adult is receiving a fixed tidal volume. Peak airway pressure has risen while end-inspiratory plateau remains near the previous value. Secretions are visible in the tube and coarse breath sounds are present. The team has checked the circuit and tube position."
    ),
    task: words(
      "پس از ارزیابی و ساکشن موفق توسط تیم، نتیجه را در زبانهٔ «لولهٔ تراشه» با انتخاب مسیر باز ثبت کن. تنظیمات ونتیلاتور را حفظ کن، فشار اوج را دوباره بخوان و با مکث انتهای دم در مانیتور اختلاف آن با پلاتو را بررسی کن.",
      "After the team assesses the airway and successfully suctions it, represent restored patency in the artificial-airway tab. Keep ventilator settings fixed, read peak pressure again and use an end-inspiratory hold on the monitor to compare it with plateau."
    ),
    initialSettings: { mode: "VC", vt: 450, rr: 14, ie: 2, peep: 5, fio2: 30, airway: "secretions", airwaySeverity: 90 },
    allowedSettings: ["airway", "airwaySeverity"], sources: [suction, assessment],
  },
  {
    id: "ohs-bilevel", scenario: "obesity-hypoventilation",
    title: words("تنظیم فشار دو سطحی در هیپوونتیلاسیون چاقی", "Bilevel support in obesity hypoventilation"),
    vignette: words(
      "بیمار مبتلا به سندرم هیپوونتیلاسیون چاقی (Obesity Hypoventilation Syndrome) با نارسایی حاد روی زمینهٔ مزمن بستری شده است. بیمار بیدار است و راه هوایی خود را حفظ می‌کند. تیم درمان، ماسک و نشت را بررسی کرده و تهویهٔ غیرتهاجمی دو سطحی (Bilevel Noninvasive Ventilation) را آغاز کرده است. با فشار بازدمی ۷، حمایت دمی ۵ سانتی‌متر آب و اکسیژن ۳۰٪، گاز خون شریانی pH حدود ۷٫۳۰ و فشار دی‌اکسید کربن حدود ۶۷ میلی‌متر جیوه نشان می‌دهد.",
      "An awake adult with obesity hypoventilation syndrome has acute-on-chronic ventilatory failure and can protect their airway. The team has checked mask fit and leak and started bilevel noninvasive ventilation. Expiratory pressure is 7 cmH₂O, inspiratory support is 5 cmH₂O above it, and inspired oxygen is 30%. Arterial pH is about 7.30 and carbon dioxide tension is about 67 mmHg."
    ),
    task: words(
      "فشار بازدمی تنظیم‌شده برای باز نگه داشتن راه هوایی را حفظ کن. با تغییر حمایت دمی (ΔPinsp) به هدف آموزشی pH برابر ۷٫۳۵ تا ۷٫۴۵ برس. اکسیژن کمکی را برای اشباع ۸۸ تا ۹۲٪ تنظیم کن. اگر روی هوای اتاق اشباع بالاتر بود، اکسیژن کمکی لازم نیست. حجم جاری و گاز خون را دوباره بخوان.",
      "Keep the expiratory pressure selected for airway patency. Adjust inspiratory support (ΔPinsp) for this exercise’s pH target of 7.35–7.45. Titrate supplemental oxygen for a saturation of 88–92%. A higher saturation on room air needs no added oxygen. Recheck tidal volume and blood gas."
    ),
    initialSettings: { mode: "BILEVEL", peep: 7, inspPressure: 5, rr: 14, fio2: 30, ie: 2 },
    allowedSettings: ["inspPressure", "fio2"],
    sources: [
      { label: "American Thoracic Society · Noninvasive respiratory support · 2026", labelFa: "راهنمای ۲۰۲۶ انجمن قفسه سینهٔ آمریکا برای حمایت تنفسی غیرتهاجمی", url: "https://doi.org/10.1093/ajrccm/aamag302" },
      { label: "NICE · Obesity hypoventilation syndrome · NG202 §2.5.5 · 2021", labelFa: "راهنمای NICE برای سندرم هیپوونتیلاسیون چاقی، ۲۰۲۱", url: "https://www.nice.org.uk/guidance/ng202/chapter/obesity-hypoventilation-syndrome" },
      { label: "BTS/ICS · Acute hypercapnic respiratory failure · §4, 57–58 · 2016", labelFa: "راهنمای انجمن قفسه سینه و انجمن مراقبت‌های ویژهٔ بریتانیا، ۲۰۱۶", url: "https://thorax.bmj.com/content/71/Suppl_2/ii1" },
    ],
  },
];

const tidalVolume = words("حجم جاری تحویلی به ازای وزن مبنا", "Delivered tidal volume per dosing weight");
const plateau = words("فشار پلاتو در مکث انتهای دم", "End-inspiratory plateau pressure");
const acidemia = words("اسیدیتهٔ خون شریانی (pH)", "Arterial pH");
const co2Tension = words("فشار دی‌اکسید کربن شریانی", "Arterial carbon dioxide tension");
const unit = { volume: "mL/kg", pressure: "cmH₂O", rate: "/min", tension: "mmHg" };

function measuredPressure(state, type) {
  const reading = state.hold?.type === type && state.hold.available ? state.hold : state.holds?.[type];
  return reading?.type === type && reading.available && Number.isFinite(reading.pressure) ? reading.pressure : null;
}

export function evaluateResidentCase(caseId, state, language = "fa") {
  const lesson = residentCases.find(item => item.id === caseId);
  if (!lesson) throw new RangeError("Unknown resident case ID");
  const lang = language === "en" ? "en" : "fa";
  const { settings = {}, metrics = {}, gas = {} } = state;
  const rows = [];
  const number = new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en", { maximumFractionDigits: 2 });
  function add(label, observed, passed, feedback) {
    rows.push({ label: label[lang], observed, passed, feedback: feedback[lang] });
  }
  function assessNumber(label, value, units, low, high, below, above, onTarget, missing) {
    if (!Number.isFinite(value)) {
      add(label, "—", false, missing ?? words("دادهٔ معتبر در دسترس نیست؛ تنظیمات و تهویهٔ تحویلی را بررسی کن.", "A valid reading is unavailable. Check settings and delivered ventilation."));
      return;
    }
    // Allow numerical integration noise at clinically inclusive endpoints.
    const feedback = value < low - 1e-8 ? below : value > high + 1e-8 ? above : onTarget;
    add(label, [number.format(value), units].filter(Boolean).join(" "), feedback === onTarget, feedback);
  }
  function assessPlateau() {
    const pressure = measuredPressure(state, "inspiratory");
    if (pressure === null) {
      add(plateau, "—", false, words("در مانیتور مکث انتهای دم بگیر. پس از آخرین تغییر، فشار را در جریان صفر و بدون تلاش تنفسی بسنج.", "Use the monitor’s end-inspiratory hold after your final adjustment. Read plateau at zero flow in this passive patient."));
      return;
    }
    const passed = pressure < 30;
    add(plateau, number.format(pressure) + " cmH₂O", passed, passed
      ? words("فشار اندازه‌گیری‌شده زیر ۳۰ سانتی‌متر آب است؛ این حد حفاظتی را پس از هر تغییر دوباره بسنج.", "The measured pressure is below 30 cmH₂O. Recheck this protective limit after each change.")
      : words("پلاتو به حد ۳۰ سانتی‌متر آب رسیده یا از آن گذشته است. تنظیم اتساع‌دهنده را کمتر کن و با مکث جدید پاسخ را بسنج.", "Plateau is at or above 30 cmH₂O. Reduce the distending setting in this exercise and repeat the hold."));
  }
  const normalizedVolume = Number.isFinite(metrics.tidalVolume) ? metrics.tidalVolume / lesson.weightKg : null;

  if (caseId === "ards-volume") {
    assessNumber(tidalVolume, normalizedVolume, unit.volume, 4, 8,
      words("حجم تحویلی کمتر از ۲۴۰ میلی‌لیتر است. به دامنهٔ حفاظتی برگرد و گاز خون را بررسی کن.", "Delivered volume is below 240 mL. Return to the protective range and reassess blood gas."),
      words("حجم را کاهش بده. وزن مبنا ۶۰ کیلوگرم است؛ شروع معمول با ۶ میلی‌لیتر بر کیلوگرم حدود ۳۶۰ میلی‌لیتر می‌شود. وزن ترازو، اندازهٔ ریه را بیش‌برآورد می‌کند.", "Reduce tidal volume. At 60 kg PBW, the usual starting value of 6 mL/kg is about 360 mL. Scale weight overestimates lung size here."),
      words("حجم در دامنهٔ ۴ تا ۸ میلی‌لیتر بر کیلوگرم وزن پیش‌بینی‌شده است. راهنمای سپسیس حجم ۶ میلی‌لیتر بر کیلوگرم را برای زجر تنفسی حاد همراه سپسیس توصیه می‌کند؛ فشار و گاز خون جهت تنظیم بعدی را مشخص می‌کنند.", "Volume is within 4–8 mL/kg PBW. The sepsis guideline recommends a 6 mL/kg strategy for sepsis-associated ARDS. Use plateau and blood gas to guide further adjustments."));
    assessPlateau();
    assessNumber(acidemia, gas.ph, "", 7.25, 7.45,
      words("تهویهٔ آلوئولی برای هدف pH این بیمار کم است. در حجم محافظ ریه، تعداد تنفس را بالاتر ببر و فرصت بازدم و گاز خون را دوباره بررسی کن.", "Alveolar ventilation is too low for this case’s pH target. Increase rate at a protective volume and reassess expiration and blood gas."),
      words("تهویهٔ دقیقه‌ای برای هدف pH این تمرین زیاد است. ابتدا حجم را در محدودهٔ حفاظتی قرار بده و سپس تعداد تنفس و گاز خون را بازبینی کن.", "Minute ventilation is high for the exercise’s pH target. Correct volume first, then reassess rate and blood gas."),
      words("pH در محدودهٔ تعیین‌شده برای این بیمار فرضی است. پس از تغییر تازه، گاز خون را دوباره بررسی کن.", "The pH is in this patient’s agreed range. Recheck the blood gas after further changes."));
  }
  if (caseId === "copd-expiration") {
    assessNumber(words("تعداد تنفس تنظیم‌شده", "Set respiratory rate"), settings.rr, unit.rate, 10, 15,
      words("تعداد تنفس را به محدودهٔ ۱۰ تا ۱۵ برگردان؛ کاهش بیش‌ازحد می‌تواند دی‌اکسید کربن را بالا ببرد.", "Bring rate into the 10–15 range. Excessive slowing can raise carbon dioxide."),
      words("تعداد تنفس را به ۱۰ تا ۱۵ کاهش بده تا چرخه برای تخلیهٔ هوا طولانی‌تر شود.", "Lower rate toward 10–15 breaths/min to lengthen the cycle for emptying."),
      words("تعداد تنفس در بازهٔ پیشنهادی برای تهویهٔ کنترل‌شده در انسداد شدید است؛ حالا زمان بازدم و فشار ذاتی را بررسی کن.", "Rate is within the suggested range for controlled ventilation in severe obstruction. Inspect expiratory time and intrinsic pressure."));
    const ratio = settings.ie;
    add(words("نسبت زمان دم به بازدم", "Inspiratory-to-expiratory ratio"), Number.isFinite(ratio) ? "1:" + number.format(ratio) : "—",
      Number.isFinite(ratio) && ratio >= 3, ratio >= 3
        ? words("بازدم دست‌کم سه برابر دم طول می‌کشد؛ در حجم ثابت، کوتاه شدن دم می‌تواند فشار اوج را بالا ببرد.", "Expiration lasts at least three times as long as inspiration. Shorter inspiration at fixed volume can raise peak pressure.")
        : words("سهم بازدم را بیشتر کن. توصیهٔ ۱۴ راهنمای بریتانیا برای این وضعیت کنترل‌شده، نسبت ۱:۳ یا بازدم طولانی‌تر است.", "Lengthen the expiratory fraction. Recommendation 14 in the British guideline uses 1:3 or longer expiration during controlled ventilation."));
    const total = measuredPressure(state, "expiratory");
    const intrinsic = total !== null && Number.isFinite(settings.peep) ? Math.max(0, total - settings.peep) : null;
    assessNumber(words("فشار مثبت ذاتی انتهای بازدم", "Measured intrinsic end-expiratory pressure"), intrinsic, unit.pressure, 0, 4,
      words("فشار مثبت انتهای بازدم تنظیم‌شده را بازبینی کن.", "Recheck the applied end-expiratory pressure."),
      words("حبس هوا هنوز نزدیک مقدار اولیه یا بیشتر است. تعداد تنفس و مدت بازدم را بازبینی و مکث را تکرار کن.", "Trapping remains near or above baseline. Review rate and expiratory time, then repeat the hold."),
      words("فشار ذاتی از حدود ۴٫۱ سانتی‌متر آب اولیه کمتر شده است. فشار ذاتی برابر است با فشار کل مکث منهای فشار بازدمی تنظیم‌شده.", "Intrinsic pressure has fallen from about 4.1 cmH₂O. It equals total hold pressure minus applied end-expiratory pressure."),
      words("پس از تنظیم زمان‌بندی، از مانیتور مکث انتهای بازدم بگیر تا فشار کل اندازه‌گیری شود.", "After adjusting timing, perform an end-expiratory hold on the monitor to measure total pressure."));
    assessNumber(acidemia, gas.ph, "", 7.2, Infinity,
      words("pH پایین‌تر از حد پذیرفته‌شدهٔ این تمرین است. تهویه و فرصت بازدم را هم‌زمان بازبینی کن.", "pH is below the limit agreed for this exercise. Reassess effective ventilation and expiratory time together."),
      null, words("افت pH از حد پذیرفته‌شدهٔ این سناریو فراتر نرفته است. اکسیژناسیون نیز جداگانه با گاز خون و محدودهٔ اشباع تجویزشده برای همان بیمار بازبینی می‌شود.", "pH remains above the floor agreed for this case. Separately reassess oxygenation against this patient’s prescribed saturation range and blood gas."));
  }
  if (caseId === "sepsis-ventilation") {
    assessNumber(tidalVolume, normalizedVolume, unit.volume, 6, 8,
      words("حجم کمتر از ۳۹۰ میلی‌لیتر است. در سپسیس همراه هیپوکسمی بدون زجر تنفسی حاد، راهنمای ۲۰۲۶ دامنهٔ ۶ تا ۸ میلی‌لیتر بر کیلوگرم وزن ایده‌آل را پیشنهاد می‌کند؛ قطعیت شواهد پایین است.", "Volume is below 390 mL. For sepsis-associated hypoxemia without ARDS, the 2026 guideline conditionally suggests 6–8 mL/kg ideal weight with low certainty."),
      words("حجم بیشتر از ۵۲۰ میلی‌لیتر است. برای جبران اسیدوز، حجم را از بازهٔ این بیمار خارج نکن؛ پس از اصلاح حجم، تعداد تنفس را تنظیم کن.", "Volume exceeds 520 mL. Return to the suggested range, then use rate to support compensation."),
      words("برای وزن مبنای ۶۵ کیلوگرم در بازهٔ ۳۹۰ تا ۵۲۰ میلی‌لیتر هستی. بیمار را از نظر پیدایش زجر تنفسی حاد مجدداً ارزیابی کن.", "Delivered volume is within 390–520 mL for 65 kg. Reassess for development of ARDS."));
    assessNumber(co2Tension, gas.paco2, unit.tension, 27, 31,
      words("فشار دی‌اکسید کربن از جبران مورد انتظار کمتر است. در حجم مناسب، تعداد تنفس را کمتر کن و گاز خون را بازبینی کن.", "Carbon dioxide is below expected compensation. At an appropriate volume, lower rate and reassess blood gas."),
      words("فشار دی‌اکسید کربن بالاتر از جبران مورد انتظار است. در حجم مناسب، تعداد تنفس را بالا ببر و فرصت بازدم را بررسی کن.", "Carbon dioxide exceeds expected compensation. At an appropriate volume, raise rate and check expiratory time."),
      words("با بیکربنات ۱۴، برآورد وینتر ۲۹ با دامنهٔ ۲ میلی‌متر جیوه است. تهویه علت اسیدوز متابولیک را برطرف نمی‌کند؛ درمان علت و پیگیری گاز خون ادامه دارد.", "At bicarbonate 14, Winter’s estimate is 29 ± 2 mmHg. Ventilation supports compensation while the metabolic cause is treated and blood gas followed."));
  }
  if (caseId === "ards-oxygen") {
    const peep = settings.peep;
    add(words("فشار مثبت انتهای بازدم", "Applied positive end-expiratory pressure"), Number.isFinite(peep) ? number.format(peep) + " cmH₂O" : "—",
      Number.isFinite(peep) && peep > 5, peep > 5
        ? words("فشار از مقدار اولیه بالاتر است. سود احتمالی بازشدن آلوئول‌ها را با فشار پلاتو و گردش خون بسنج. مدل افت فشار خون ناشی از تغییر تنظیمات را پیش‌بینی نمی‌کند.", "PEEP is above baseline. Balance potential recruitment against plateau pressure and hemodynamic effects. The model does not predict blood pressure changes.")
        : words("برای آزمون خواسته‌شده در این بیمار پایدار با زجر تنفسی حاد متوسط، یک فشار بالاتر از ۵ انتخاب کن. راهنما این راهبرد را مشروط پیشنهاد می‌کند؛ عدد بهینه برای همه یکسان نیست.", "For the requested trial in stable moderate ARDS, choose a pressure above 5. Guidelines conditionally suggest a higher-PEEP strategy. The best setting varies."));
    assessNumber(words("کسر اکسیژن دمی", "Fraction of inspired oxygen"), settings.fio2, "%", 21, 50,
      words("درصد اکسیژن را بازبینی کن.", "Recheck the oxygen fraction."),
      words("اکسیژن دمی هنوز بالاتر از سقف آموزشی ۵۰٪ است. پاسخ اکسیژناسیون را پس از کاهش اکسیژن و تغییر فشار دوباره بررسی کن.", "Inspired oxygen is above the exercise ceiling of 50%. Reassess oxygenation after lowering oxygen and adjusting pressure."),
      words("اکسیژن به هدف این تمرین کاهش یافته است؛ فشار شریانی را هم بررسی کن.", "Inspired oxygen has been reduced to the exercise target. Check arterial oxygen as well."));
    assessNumber(words("فشار اکسیژن شریانی", "Arterial oxygen tension"), gas.pao2, unit.tension, 60, 80,
      words("اکسیژناسیون کمتر از هدف است. کسر اکسیژن دمی و پاسخ به فشار انتهای بازدم را با هم بازبینی کن.", "Oxygenation is below target. Reassess the oxygen fraction and the response to PEEP together."),
      words("فشار شریانی بالاتر از هدف تعیین‌شده است؛ اکسیژن دمی را کاهش بده و ضرورت فشار انتخابی را بازبینی کن.", "Arterial oxygen is above the ordered range. Reduce inspired oxygen and reassess the need for the selected pressure."),
      words("فشار شریانی در هدف اختصاصی این بیمار فرضی است. این بازه و سقف ۵۰٪ نسخهٔ عمومی راهنما نیستند.", "Arterial oxygen is in this patient’s ordered range. This range and 50% ceiling are exercise targets."));
    assessPlateau();
  }
  if (caseId === "airway-secretions") {
    const clear = settings.airway === "clear";
    add(words("باز بودن مسیر لوله", "Tube patency"), clear ? words("باز", "Clear")[lang] : words("باز بودن تأیید نشده", "Patency unconfirmed")[lang], clear,
      clear ? words("پس از ساکشن موفق، مدل را به وضعیت لولهٔ باز بردی. با رفع مقاومت، فشار لازم برای رساندن همان حجم کمتر می‌شود.", "Restored patency represents successful suction. With resistance reduced, less peak pressure is needed for the same volume.")
        : words("ترشحات قابل مشاهده و صداهای خشن ارزیابی راه هوایی را ایجاب می‌کنند. پس از ساکشنِ موفقِ توصیف‌شده، در زبانهٔ لوله، مسیر باز را انتخاب کن.", "Visible secretions and coarse sounds prompt airway assessment. To represent the successful suction described here, select a clear tube in the airway tab."));
    const pressure = measuredPressure(state, "inspiratory");
    const gap = pressure !== null && Number.isFinite(metrics.peak) ? metrics.peak - pressure : null;
    assessNumber(words("اختلاف فشار اوج و پلاتو", "Peak-to-plateau difference"), gap, unit.pressure, 0, 5,
      words("مکث را پس از تغییرات تکرار کن.", "Repeat the hold with the final settings."),
      words("اختلاف هنوز بالاست؛ در جریان و حجم ثابت این الگو با مقاومت بالاتر سازگار است. علت را در مدار، لوله و راه‌های هوایی بجوی.", "The gap remains high. At fixed flow and volume this supports increased resistance. Reassess the circuit, tube and lower airways."),
      words("اختلاف در این مدل به حدود ۳ سانتی‌متر آب بازگشته است. افت بیشتر فشار اوج نسبت به پلاتو، کاهش بار مقاومتی را نشان می‌دهد.", "The gap is back near 3 cmH₂O in this case. A larger fall in peak than plateau reflects reduced resistive load."),
      words("با لولهٔ باز و تنظیمات ثابت در مانیتور مکث انتهای دم بگیر تا بتوان فشار اوج و پلاتوی اندازه‌گیری‌شده را مقایسه کرد.", "After clearance, perform an end-inspiratory hold at unchanged settings to compare peak with measured plateau."));
  }
  if (caseId === "ohs-bilevel") {
    assessNumber(acidemia, gas.ph, "", 7.35, 7.45,
      words("اسیدمی باقی مانده است. در این بیمار با نشت کنترل‌شده، حمایت دمی را اندکی افزایش بده. افزایش اختلاف فشار دمی و بازدمی، حجم جاری و دفع دی‌اکسید کربن را بیشتر می‌کند. گاز خون، هوشیاری و کار تنفس را بازبینی کن. وخامت بالینی نیاز به ارزیابی فوری برای تشدید حمایت دارد.",
        "Acidemia persists. With leak controlled, increase inspiratory support in small steps. Widening the inspiratory-to-expiratory pressure difference increases tidal volume and carbon dioxide clearance. Reassess gases, alertness and work of breathing. Deterioration calls for urgent review for escalation."),
      words("pH از هدف بالاتر است. با بیکربنات مزمنِ بالا، تلاش برای طبیعی‌کردن سریع دی‌اکسید کربن می‌تواند آلکالمی بدهد. حمایت دمی را کم کن و گاز خون را دوباره بخوان.",
        "pH is above this case’s target. With chronically elevated bicarbonate, rapidly normalizing carbon dioxide can produce alkalemia. Reduce inspiratory support and reassess the blood gas."),
      words("اسیدمی در این مدل اصلاح شده است. فشار مثبت دمی مطلق (Inspiratory Positive Airway Pressure) برابر فشار بازدمی به‌علاوهٔ حمایت دمی انتخاب‌شده است. پس از هر تغییر، پاسخ بالینی و گاز خون را دوباره بسنج.",
        "Acidemia has resolved in the model. Absolute inspiratory positive airway pressure equals expiratory pressure plus the selected support. Reassess clinical response and blood gases after each change."));
    const roomAir = settings.fio2 === 21;
    assessNumber(words("اشباع اکسیژن (SpO₂) و اکسیژن کمکی", "Oxygen saturation (SpO₂) and supplemental oxygen"),
      gas.spo2, "%", 88, roomAir ? 100 : 92,
      words("اشباع کمتر از هدف است. تهویه و اکسیژن‌رسانی را بررسی و اکسیژن کمکی را به‌تدریج تنظیم کن.",
        "Saturation is below target. Reassess ventilation and oxygen delivery and titrate supplemental oxygen."),
      words("با اکسیژن کمکی، اشباع بالاتر از هدف است. اکسیژن دمی را به‌تدریج کم کن. تنظیم اکسیژن جای تنظیم حمایت برای دفع دی‌اکسید کربن را نمی‌گیرد.",
        "Saturation exceeds target on supplemental oxygen. Titrate inspired oxygen down. Carbon dioxide clearance requires adequate ventilatory support."),
      roomAir ? words("اشباع روی هوای اتاق کافی است. برای پایین آوردن عدد اشباع، تهویهٔ مؤثر را کم نکن.", "Saturation is adequate on room air. Preserve effective ventilation even if saturation exceeds 92% on room air.")
        : words("اشباع در محدودهٔ هدف اکسیژن کمکی برای نارسایی هیپرکاپنیک است.", "Saturation is within the controlled-oxygen target for acute hypercapnic respiratory failure."));
  }
  return rows;
}
