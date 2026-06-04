// ═══════════════════════════════════════════════════════════════════
// NeoGuard AI — Clinical Interface Logic
// ═══════════════════════════════════════════════════════════════════

'use strict';

// ─── Global State ────────────────────────────────────────────────────
let currentStep = 1;
const totalSteps = 4;
let patientData = {};

// ─── DOM Ready ────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {

    // Pre-fill today's date and current time
    const birthDateInput = document.getElementById('birth-date');
    if (birthDateInput) {
        birthDateInput.value = new Date().toISOString().split('T')[0];
    }
    const birthTimeInput = document.getElementById('birth-time');
    if (birthTimeInput) {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        birthTimeInput.value = `${hh}:${mm}`;
    }

    // Wire up Page 2 form
    const demoForm = document.getElementById('demographic-form');
    if (demoForm) {
        demoForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (validateDemographics()) {
                calculateAgeAndProceed();
            }
        });
    }

    // Wire up Page 3 form
    const vitalsForm = document.getElementById('vitals-form');
    if (vitalsForm) {
        vitalsForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (validateVitals()) {
                submitAssessment();
            }
        });
    }

    // Clear field error on user input (live feedback)
    document.querySelectorAll('input, select').forEach(el => {
        el.addEventListener('input', () => clearFieldError(el.id));
        el.addEventListener('change', () => clearFieldError(el.id));
    });
});

// ─── Page Navigation ─────────────────────────────────────────────────
function goToPage(pageNum) {
    if (pageNum < 1 || pageNum > totalSteps) return;

    document.querySelectorAll('.page-section').forEach(sec => {
        sec.classList.remove('active');
    });

    const target = document.getElementById(`page-${pageNum}`);
    if (target) target.classList.add('active');

    currentStep = pageNum;
    updateProgressTracker();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── Progress Tracker ─────────────────────────────────────────────────
function updateProgressTracker() {
    for (let i = 1; i <= totalSteps; i++) {
        const dot  = document.getElementById(`step-dot-${i}`);
        const line = document.getElementById(`step-line-${i}`);
        if (dot) {
            dot.classList.remove('active', 'completed');
            if (i === currentStep) dot.classList.add('active');
            else if (i < currentStep) dot.classList.add('completed');
        }
        if (line) {
            line.classList.toggle('completed', i < currentStep);
        }
    }
}

// ═══════════════════════════════════════════════════════════════════
// VALIDATION HELPERS
// ═══════════════════════════════════════════════════════════════════

/** Mark a field as invalid and show an inline error message */
function showFieldError(fieldId, message) {
    const el = document.getElementById(fieldId);
    if (!el) return;
    el.closest('.input-group').classList.add('invalid');

    // Inject or update error span
    let errSpan = el.closest('.input-group').querySelector('.field-error');
    if (!errSpan) {
        errSpan = document.createElement('span');
        errSpan.className = 'field-error';
        el.closest('.input-group').appendChild(errSpan);
    }
    errSpan.textContent = message;
    errSpan.style.display = 'block';
}

/** Clear a single field's error state */
function clearFieldError(fieldId) {
    const el = document.getElementById(fieldId);
    if (!el) return;
    el.closest('.input-group').classList.remove('invalid');
    const errSpan = el.closest('.input-group').querySelector('.field-error');
    if (errSpan) {
        errSpan.textContent = '';
        errSpan.style.display = 'none';
    }
}

/** Clear ALL field errors on a form */
function clearAllErrors(formId) {
    const form = document.getElementById(formId);
    if (!form) return;
    form.querySelectorAll('.input-group').forEach(g => {
        g.classList.remove('invalid');
        const s = g.querySelector('.field-error');
        if (s) { s.textContent = ''; s.style.display = 'none'; }
    });
    // Also hide generic banners
    const banner = document.getElementById('error-banner');
    if (banner) banner.classList.add('hidden');
    const banner2 = document.getElementById('demo-error-banner');
    if (banner2) banner2.classList.add('hidden');
}

/** Show form-level error banner (Page 2) */
function showDemoBanner(message) {
    const banner = document.getElementById('demo-error-banner');
    const msg    = document.getElementById('demo-error-message');
    if (banner && msg) {
        msg.textContent = message;
        banner.classList.remove('hidden');
    }
}

/** Show form-level error banner (Page 3) */
function showVitalsBanner(message) {
    const banner = document.getElementById('error-banner');
    const msg    = document.getElementById('error-message');
    if (banner && msg) {
        msg.textContent = message;
        banner.classList.remove('hidden');
    }
}

// ═══════════════════════════════════════════════════════════════════
// PAGE 2 — DEMOGRAPHIC VALIDATION
// ═══════════════════════════════════════════════════════════════════

function validateDemographics() {
    clearAllErrors('demographic-form');
    let valid = true;
    let firstInvalid = null;

    // ── Baby Name: required, non-empty ──────────────────────────────
    const babyName = document.getElementById('baby-name').value.trim();
    if (!babyName) {
        showFieldError('baby-name', 'Baby\'s name is required. Enter a name or a medical placeholder (e.g. Baby Boy Doe).');
        if (!firstInvalid) firstInvalid = 'baby-name';
        valid = false;
    } else if (babyName.length < 2) {
        showFieldError('baby-name', 'Name must be at least 2 characters.');
        if (!firstInvalid) firstInvalid = 'baby-name';
        valid = false;
    }

    // ── Date of Birth: required ─────────────────────────────────────
    const birthDate = document.getElementById('birth-date').value;
    if (!birthDate) {
        showFieldError('birth-date', 'Date of birth is required.');
        if (!firstInvalid) firstInvalid = 'birth-date';
        valid = false;
    } else {
        // Must not be in the future (beyond today)
        const dob = new Date(birthDate);
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        if (dob > today) {
            showFieldError('birth-date', 'Date of birth cannot be in the future.');
            if (!firstInvalid) firstInvalid = 'birth-date';
            valid = false;
        }
    }

    // ── Time of Birth: required ─────────────────────────────────────
    const birthTime = document.getElementById('birth-time').value;
    if (!birthTime) {
        showFieldError('birth-time', 'Exact time of birth is required.');
        if (!firstInvalid) firstInvalid = 'birth-time';
        valid = false;
    }


    // ── Gestational Age: required, 20–45 ────────────────────────────
    const gestAge = parseFloat(document.getElementById('GestationalAge_wks').value);
    if (isNaN(gestAge) || document.getElementById('GestationalAge_wks').value === '') {
        showFieldError('GestationalAge_wks', 'Gestational age is required.');
        if (!firstInvalid) firstInvalid = 'GestationalAge_wks';
        valid = false;
    } else if (gestAge < 20 || gestAge > 45) {
        showFieldError('GestationalAge_wks', `Must be between 20 and 45 weeks. Entered: ${gestAge}.`);
        if (!firstInvalid) firstInvalid = 'GestationalAge_wks';
        valid = false;
    }

    // ── Birth Weight: required, 0.3–6.0 ─────────────────────────────
    const bw = parseFloat(document.getElementById('BirthWeight_kg').value);
    if (isNaN(bw) || document.getElementById('BirthWeight_kg').value === '') {
        showFieldError('BirthWeight_kg', 'Birth weight is required.');
        if (!firstInvalid) firstInvalid = 'BirthWeight_kg';
        valid = false;
    } else if (bw < 0.3 || bw > 6.0) {
        showFieldError('BirthWeight_kg', `Must be between 0.3 and 6.0 kg. Entered: ${bw}.`);
        if (!firstInvalid) firstInvalid = 'BirthWeight_kg';
        valid = false;
    }

    // ── Show summary banner if any errors ───────────────────────────
    if (!valid) {
        showDemoBanner('Please complete all required fields correctly before continuing.');
        if (firstInvalid) {
            const el = document.getElementById(firstInvalid);
            if (el) el.focus();
        }
    }

    return valid;
}

// ═══════════════════════════════════════════════════════════════════
// PAGE 3 — VITALS VALIDATION
// ═══════════════════════════════════════════════════════════════════

const CLINICAL_RULES = {
    Temp_C:         { min: 30,  max: 45,   label: 'Temperature (°C)',              step: 0.01 },
    RespRate:       { min: 10,  max: 150,  label: 'Respiratory Rate (breaths/min)',step: 1    },
    O2Sat:          { min: 50,  max: 100,  label: 'SpO₂ – Oxygen Saturation (%)',  step: 0.1  },
    HR:             { min: 50,  max: 250,  label: 'Heart Rate (bpm)',               step: 1    },
    Glucose_mmol:   { min: 0.5, max: 20,   label: 'Glucose (mmol/L)',               step: 0.01 },
    CRP_mgL:        { min: 0.1, max: 300,  label: 'C-Reactive Protein (mg/L)',      step: 0.1  },
    WBC_k_uL:       { min: 1.0, max: 100,  label: 'WBC Count (×10³/µL)',            step: 0.1  },
    Platelets_k_uL: { min: 10,  max: 1000, label: 'Platelet Count (×10³/µL)',       step: 1    },
};

function validateVitals() {
    clearAllErrors('vitals-form');
    let valid = true;
    let firstInvalid = null;

    for (const [id, rule] of Object.entries(CLINICAL_RULES)) {
        const el = document.getElementById(id);
        if (!el) continue;

        // Empty check
        if (el.value === '' || el.value === null) {
            showFieldError(id, `${rule.label} is required.`);
            if (!firstInvalid) firstInvalid = id;
            valid = false;
            continue;
        }

        // Range check
        const val = parseFloat(el.value);
        if (isNaN(val)) {
            showFieldError(id, `${rule.label} must be a valid number.`);
            if (!firstInvalid) firstInvalid = id;
            valid = false;
        } else if (val < rule.min || val > rule.max) {
            showFieldError(id, `${rule.label}: value ${val} is outside the allowed range (${rule.min} – ${rule.max}).`);
            if (!firstInvalid) firstInvalid = id;
            valid = false;
        }
    }

    if (!valid) {
        showVitalsBanner('One or more fields have invalid or missing values. Please review the highlighted fields.');
        if (firstInvalid) document.getElementById(firstInvalid).focus();
    }

    return valid;
}

// ═══════════════════════════════════════════════════════════════════
// AGE CALCULATION + FORM NAVIGATION
// ═══════════════════════════════════════════════════════════════════

function calculateAgeAndProceed() {
    const dateVal = document.getElementById('birth-date').value;
    const timeVal = document.getElementById('birth-time').value;

    if (dateVal && timeVal) {
        const birthDT = new Date(`${dateVal}T${timeVal}`);
        const nowDT   = new Date();
        let diffHrs   = Math.floor((nowDT - birthDT) / (1000 * 60 * 60));
        if (diffHrs < 1) diffHrs = 1;
        document.getElementById('Age_hrs').value = diffHrs;
    } else {
        document.getElementById('Age_hrs').value = 24;
    }

    goToPage(3);
}

// ═══════════════════════════════════════════════════════════════════
// SUBMIT ASSESSMENT TO BACKEND
// ═══════════════════════════════════════════════════════════════════

async function submitAssessment() {
    const btn = document.getElementById('btn-submit');
    btn.disabled = true;
    btn.innerHTML = 'Analysing… <span class="pulse-dot"></span>';

    patientData = {
        GestationalAge_wks: parseFloat(document.getElementById('GestationalAge_wks').value),
        BirthWeight_kg:     parseFloat(document.getElementById('BirthWeight_kg').value),
        Age_hrs:            parseFloat(document.getElementById('Age_hrs').value),
        HR:                 parseInt(document.getElementById('HR').value),
        RespRate:           parseInt(document.getElementById('RespRate').value),
        Temp_C:             parseFloat(document.getElementById('Temp_C').value),
        O2Sat:              parseFloat(document.getElementById('O2Sat').value),
        Glucose_mmol:       parseFloat(document.getElementById('Glucose_mmol').value),
        CRP_mgL:            parseFloat(document.getElementById('CRP_mgL').value),
        WBC_k_uL:           parseFloat(document.getElementById('WBC_k_uL').value),
        Platelets_k_uL:     parseInt(document.getElementById('Platelets_k_uL').value),
        Gender:             parseInt(document.getElementById('Gender').value),
        DeliveryMode:       parseInt(document.getElementById('DeliveryMode').value),
        MaternalFever:      parseInt(document.getElementById('MaternalFever').value),
        PROM_18hrs:         parseInt(document.getElementById('PROM_18hrs').value),
    };



    try {
        const response = await fetch('/predict', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify(patientData),
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.message || `Server error (HTTP ${response.status})`);
        }

        const result = await response.json();

        if (result.status === 'success') {
            displayResults(result);
        } else {
            throw new Error(result.message || 'Unknown prediction error.');
        }

    } catch (err) {
        console.error('[NeoGuard] Prediction error:', err);
        showVitalsBanner(err.message || 'Could not reach the prediction engine. Ensure the server is running.');
    } finally {
        btn.disabled = false;
        btn.innerHTML = 'Run Sepsis Risk Assessment <span class="btn-arrow">→</span>';
    }
}

// ═══════════════════════════════════════════════════════════════════
// DISPLAY RESULTS
// ═══════════════════════════════════════════════════════════════════

function displayResults(result) {
    const riskPct  = result.risk_percentage;
    const babyName = document.getElementById('baby-name').value.trim() || 'Baby Doe';

    document.getElementById('res-baby-name').textContent      = babyName;
    document.getElementById('res-risk-percentage').textContent = `${riskPct}%`;

    document.body.className = '';
    let level = 'low';
    if (riskPct <= 30)       { document.body.classList.add('state-low');      level = 'low';      }
    else if (riskPct <= 60)  { document.body.classList.add('state-moderate'); level = 'moderate'; }
    else                      { document.body.classList.add('state-critical'); level = 'critical'; }

    setRecommendations(level);
    renderSparkline(level);

    // Animate gauge (force reflow so transition fires on re-assessment)
    const circle    = document.getElementById('gauge-fill');
    const perimeter = 502;
    const offset    = perimeter - (perimeter * riskPct / 100);
    circle.style.transition       = 'none';
    circle.style.strokeDashoffset = perimeter;
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            circle.style.transition       = '';
            circle.style.strokeDashoffset = offset;
        });
    });

    // Spectrum indicator
    const indicator = document.getElementById('spectrum-indicator');
    if (indicator) indicator.style.left = `${Math.min(Math.max(riskPct, 1), 99)}%`;

    // Metric pills
    document.getElementById('pill-temp').textContent  = `${patientData.Temp_C} °C`;
    document.getElementById('pill-hr').textContent    = `${patientData.HR} bpm`;
    document.getElementById('pill-spo2').textContent  = `${patientData.O2Sat}%`;
    document.getElementById('pill-resp').textContent  = `${patientData.RespRate} br/min`;
    document.getElementById('pill-crp').textContent   = `${patientData.CRP_mgL} mg/L`;
    document.getElementById('pill-wbc').textContent   = `${patientData.WBC_k_uL} k/µL`;

    goToPage(4);
}

// ─── Recommendation Content ───────────────────────────────────────────
function setRecommendations(level) {
    const icon  = document.getElementById('res-rec-icon');
    const title = document.getElementById('res-rec-title');
    const desc  = document.getElementById('res-rec-description');
    const badge = document.getElementById('res-risk-badge');

    const CONTENT = {
        low: {
            icon: '🛡️', badge: 'Low Risk',
            title: 'Low Risk — Routine Monitoring',
            desc:  'Immediate clinical intervention is not indicated based on current inputs. Continue routine monitoring and re-assess if symptoms change.',
        },
        moderate: {
            icon: '⚠️', badge: 'Moderate Risk',
            title: 'Moderate Risk — Clinical Review Required',
            desc:  'Clinical review required as soon as possible. Increase monitoring frequency and alert the medical team / paediatrician.',
        },
        critical: {
            icon: '🚨', badge: 'Critical Risk',
            title: 'CRITICAL: High Risk — Immediate Intervention',
            desc:  'Immediate clinical intervention required. Initiate sepsis protocols, draw blood cultures, and seek emergency medical care immediately.',
        },
    };

    const c = CONTENT[level];
    icon.textContent  = c.icon;
    title.textContent = c.title;
    desc.textContent  = c.desc;
    badge.textContent = c.badge;
}

// ─── Sparkline ───────────────────────────────────────────────────────
function renderSparkline(level) {
    const path   = document.getElementById('spark-path');
    const area   = document.getElementById('spark-area');
    const dotEnd = document.getElementById('spark-dot-end');

    const CONFIGS = {
        low:      { endY: 105, pathD: 'M0 100 Q100 90,200 95 T300 102 T400 105' },
        moderate: { endY: 65,  pathD: 'M0 100 Q100 80,200 85 T300 75 T400 65'  },
        critical: { endY: 25,  pathD: 'M0 100 Q100 90,200 70 T300 48 T400 25'  },
    };

    const cfg = CONFIGS[level];
    path.setAttribute('d', cfg.pathD);
    area.setAttribute('d', `${cfg.pathD} L400 120 L0 120 Z`);
    dotEnd.setAttribute('cx', '400');
    dotEnd.setAttribute('cy', String(cfg.endY));
}

// ─── Reset ───────────────────────────────────────────────────────────
function resetForm() {
    document.getElementById('demographic-form').reset();
    document.getElementById('vitals-form').reset();
    clearAllErrors('demographic-form');
    clearAllErrors('vitals-form');
    document.body.className = '';
    patientData = {};

    // Reset gauge
    const circle = document.getElementById('gauge-fill');
    circle.style.strokeDashoffset = 502;

    // Reset spectrum
    const indicator = document.getElementById('spectrum-indicator');
    if (indicator) indicator.style.left = '0%';

    // Reset labels
    document.getElementById('res-risk-percentage').textContent = '—';
    document.getElementById('res-risk-badge').textContent      = 'Awaiting Assessment';
    ['pill-temp','pill-hr','pill-spo2','pill-resp','pill-crp','pill-wbc'].forEach(id => {
        document.getElementById(id).textContent = '—';
    });

    goToPage(2);
}
