const STORAGE_KEY = 'fitnessAppData';

function calculateResults() {
    // 1. Obtener datos
    const age = parseInt(document.getElementById('age').value);
    const gender = document.getElementById('gender').value;
    const weight = parseFloat(document.getElementById('weight').value);
    const height = parseFloat(document.getElementById('height').value);
    const activity = parseFloat(document.getElementById('activity').value);
    const goal = document.getElementById('goal').value;

    if (!age || !weight || !height) {
        alert("Por favor, completa los campos requeridos.");
        return;
    }

    // 2. Guardar datos
    const data = { age, gender, weight, height, activity, goal };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

    // 3. Cálculos Comunes
    
    // --- Calorías (BMR & TDEE) ---
    let bmr = (10 * weight) + (6.25 * height) - (5 * age);
    bmr += (gender === 'male') ? 5 : -161;
    const tdee = Math.round(bmr * activity);
    
    let targetCals = tdee;
    if (goal === 'deficit') targetCals -= 500;
    if (goal === 'surplus') targetCals += 300;

    // --- Macros (P 29%, C 46%, G 25%) ---
    const pPct = 0.29;
    const cPct = 0.46;
    const fPct = 0.25;

    const pGrams = Math.round((targetCals * pPct) / 4);
    const cGrams = Math.round((targetCals * cPct) / 4);
    const fGrams = Math.round((targetCals * fPct) / 9);

    // --- Composición (Fórmulas estimadas) ---
    const heightM = height / 100;
    const bmi = weight / (heightM * heightM);
    const sexVal = (gender === 'male') ? 1 : 0;
    
    // Grasa (Deurenberg)
    let fatPct = (1.20 * bmi) + (0.23 * age) - (10.8 * sexVal) - 5.4;
    fatPct = Math.max(3, fatPct); // Mínimo lógico
    const fatKg = weight * (fatPct / 100);
    
    // Masa Magra
    const leanKg = weight - fatKg;
    
    // Agua (Aprox 73% de la masa magra es agua)
    const waterPct = (leanKg * 0.73 / weight) * 100;
    
    // Músculo y Hueso (Estimación sobre masa magra)
    const muscleKg = leanKg * 0.90; 
    const boneKg = leanKg * 0.10;

    // 4. ACTUALIZACIÓN DE PÁGINAS (Ruteo por IDs)

    // A) MACRONUTRIENTES.HTML
    if (document.getElementById('macro-target-cals')) {
        updateMacrosPage(targetCals, pGrams, cGrams, fGrams, pPct, cPct, fPct);
    }

    // B) COMPOSICION.HTML
    if (document.getElementById('fat-val')) {
        updateCompositionPage(fatPct, waterPct, muscleKg, boneKg, fatKg, leanKg);
    }
    
    // C) INDEX.HTML (Calorías)
    if (document.getElementById('bmr-val')) {
        updateCaloriesPage(bmr, tdee, goal, targetCals, pGrams, cGrams, fGrams, fatPct, leanKg, waterPct, muscleKg);
    }

    // 5. Mostrar Panel de Resultados
    const panel = document.getElementById('results-area') || document.getElementById('tab-calorias');
    if(panel) {
        panel.style.display = 'block';
        panel.scrollIntoView({behavior: 'smooth'});
    }
}

// =========================================================
// FUNCIÓN DE ANIMACIÓN (CONTADOR DE NÚMEROS)
// =========================================================
function animateValue(id, endValue, duration, unit = "") {
    const obj = document.getElementById(id);
    if (!obj) return;

    // Si no es un número válido, mostrar texto directo y salir
    if (isNaN(endValue)) {
        obj.innerText = endValue + " " + unit;
        return;
    }

    let startValue = 0;
    // Determinamos si el número final tiene decimales
    const isFloat = endValue % 1 !== 0;
    
    // Calculamos el paso para que dure 'duration' ms aprox
    // Dividimos el valor final en tramos, ejecutando cada 20ms
    const steps = duration / 20; 
    const increment = endValue / steps;

    const timer = setInterval(function() {
        startValue += increment;
        
        // Evitar pasarse del valor final
        if (startValue >= endValue) {
            startValue = endValue;
            clearInterval(timer);
        }
        
        // Formatear y mostrar
        obj.innerText = (isFloat ? startValue.toFixed(1) : Math.floor(startValue)) + " " + unit;
    }, 20);
}

// --- FUNCIONES ESPECÍFICAS POR PÁGINA ---

function updateMacrosPage(cals, p, c, f, pPct, cPct, fPct) {
    // Usamos animateValue para los números grandes
    animateValue('macro-target-cals', Math.round(cals), 1000, 'kcal');
    
    animateValue('lbl-p-g', p, 1000, 'g');
    animateValue('lbl-c-g', c, 1000, 'g');
    animateValue('lbl-f-g', f, 1000, 'g');

    // Para porcentajes en texto
    setText('lbl-p-pct', (pPct*100).toFixed(0) + ' % cal');
    setText('lbl-c-pct', (cPct*100).toFixed(0) + ' % cal');
    setText('lbl-f-pct', (fPct*100).toFixed(0) + ' % cal');

    // Animación Barras (CSS transition se encarga de la suavidad)
    setTimeout(() => {
        document.getElementById('bar-p').style.width = (pPct*100) + '%';
        document.getElementById('bar-c').style.width = (cPct*100) + '%';
        document.getElementById('bar-f').style.width = (fPct*100) + '%';
    }, 100);

    // Recomendaciones
    setText('rec-p-val', p + ' g'); setText('rec-p-pct', (pPct*100).toFixed(0) + '%');
    setText('rec-c-val', c + ' g'); setText('rec-c-pct', (cPct*100).toFixed(0) + '%');
    setText('rec-f-val', f + ' g'); setText('rec-f-pct', (fPct*100).toFixed(0) + '%');
}

function updateCompositionPage(fatPct, waterPct, muscleKg, boneKg, fatKg, leanKg) {
    // Animación de números principales
    animateValue('fat-val', fatPct, 1500, '%');
    animateValue('water-val', waterPct, 1500, '%');
    animateValue('muscle-val', muscleKg, 1500, 'kg');
    animateValue('bone-val', boneKg, 1500, 'kg');
    
    // Animación Barras
    setTimeout(() => {
        document.getElementById('bar-fat').style.width = fatPct + '%';
        document.getElementById('bar-lean').style.width = (100 - fatPct) + '%';
    }, 100);
    
    // Textos secundarios
    animateValue('txt-fat-kg', fatKg, 1000, 'kg');
    animateValue('txt-lean-kg', leanKg, 1000, 'kg');
    
    // Recomendaciones
    setText('rec-fat', fatPct.toFixed(1) + '%');
    setText('rec-muscle', muscleKg.toFixed(1) + ' kg');
    setText('rec-water', waterPct.toFixed(1) + '%');
}

function updateCaloriesPage(bmr, tdee, goal, target, p, c, f, fatPct, leanKg, waterPct, muscleKg) {
    // 1. Métricas Principales (Animadas)
    animateValue('bmr-val', Math.round(bmr), 1000, 'kcal');
    animateValue('tdee-val', tdee, 1000, 'kcal');
    animateValue('target-val', Math.round(target), 1500, 'kcal'); // Un poco más lento para énfasis
    
    // Tarjetas pequeñas
    animateValue('bmr-card-val', Math.round(bmr), 1000, 'kcal');
    animateValue('tdee-card-val', tdee, 1000, 'kcal');
    animateValue('target-card-val', Math.round(target), 1000, 'kcal');
    
    // Escenarios
    animateValue('cal-deficit', (tdee - 500), 1000, 'kcal');
    animateValue('cal-maintain', tdee, 1000, 'kcal');
    animateValue('cal-surplus', (tdee + 300), 1000, 'kcal');

    // Tarjetas de Macros
    animateValue('macro-p-card', p, 1000, 'g');
    animateValue('macro-c-card', c, 1000, 'g');
    animateValue('macro-f-card', f, 1000, 'g');

    // Resumen Corporal
    animateValue('muscle-summary', muscleKg, 1200, 'kg');
    animateValue('fat-summary', fatPct, 1200, '%');
    
    setText('mini-p', p + ' g');
    setText('mini-c', c + ' g');
    setText('mini-f', f + ' g');

    // 2. BARRA DE COMPOSICIÓN (INDEX)
    const barFat = document.getElementById('bar-fat-main');
    const barMuscle = document.getElementById('bar-muscle-main');
    const barWater = document.getElementById('bar-water-main');
    
    if (barFat && barMuscle && barWater) {
        setTimeout(() => {
            barFat.style.width = fatPct + '%';
            barMuscle.style.width = (100 - fatPct - 5) + '%'; 
            barWater.style.width = '5%'; 
        }, 100);
        
        setText('label-fat-pct', fatPct.toFixed(0) + ' % Grasa');
        setText('label-lean-kg', leanKg.toFixed(0) + ' kg Masa magra');
        setText('label-water-pct', waterPct.toFixed(0) + ' % Agua');
    }

    // Recomendaciones Texto
    const recList = document.getElementById('rec-list-main');
    if(recList) {
        recList.innerHTML = `
            <li>Tu objetivo calórico actual: ${Math.round(target)} kcal.</li>
            <li>Proteínas: ${p} g (≈29% kcal). Ajusta según progreso.</li>
            <li>Grasas: ${f} g (25% kcal). Carbohidratos: ${c} g (46% kcal).</li>
        `;
    }
}

// --- UTILIDADES ---

function setText(id, val) {
    const el = document.getElementById(id);
    if(el) el.innerText = val;
}

function resetForm() {
    document.getElementById('fitnessForm').reset();
    localStorage.removeItem(STORAGE_KEY);
    
    const panel = document.getElementById('results-area') || document.getElementById('tab-calorias');
    if(panel) panel.style.display = 'none';
    
    // Resetear textos visualmente
    const ids = ['bmr-val', 'tdee-val', 'target-val', 'fat-val', 'muscle-val', 'macro-target-cals'];
    ids.forEach(id => setText(id, '--'));

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function loadFromStorage() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
        const parsed = JSON.parse(data);
        const fields = ['age', 'gender', 'weight', 'height', 'activity', 'goal'];
        fields.forEach(f => {
            const el = document.getElementById(f);
            if(el) el.value = parsed[f];
        });
    }
}

// Cargar datos al iniciar
window.addEventListener('DOMContentLoaded', loadFromStorage);