// Logster Application Core Logic

// 1. App State
let state = {
  currentUser: null,    // Currently logged-in username
  profile: null,        // User profile configuration
  selectedDate: "",     // Current active date string YYYY-MM-DD
  loggedItems: [],      // Food entries logged for active date
  waterIntake: 0,       // Water ml logged for active date
  takenMedicines: [],   // Medicines taken for active date (list of medicine IDs)
  customTrackers: [],   // Definitions of custom lifestyle/habit trackers
  customLogs: {},       // Logged values/checked status for custom trackers on active date
  availableDays: []     // List of all days tracked in history
};

// 2. Constants & targets definitions
const NUTRIENT_METADATA = {
  calories: { name: "Calories", unit: "kcal", weight: 0.5, icon: "flame" },
  protein: { name: "Protein", unit: "g", weight: 3.0, icon: "egg" },
  carbs: { name: "Carbs", unit: "g", weight: 1.0, icon: "wheat" },
  fat: { name: "Fat", unit: "g", weight: 1.0, icon: "shield-alert" },
  fibre: { name: "Fibre", unit: "g", weight: 2.0, icon: "leaf" },
  water: { name: "Water Intake", unit: "ml", weight: 2.5, icon: "droplet" },
  iron: { name: "Iron", unit: "mg", weight: 2.0, icon: "anvil" },
  vitaminD: { name: "Vitamin D", unit: "mcg", weight: 2.0, icon: "sun" },
  calcium: { name: "Calcium", unit: "mg", weight: 1.5, icon: "bone" },
  zinc: { name: "Zinc", unit: "mg", weight: 1.5, icon: "activity" },
  magnesium: { name: "Magnesium", unit: "mg", weight: 1.5, icon: "zap" },
  b12: { name: "Vitamin B12", unit: "mcg", weight: 2.0, icon: "sparkles" },
  vitaminC: { name: "Vitamin C", unit: "mg", weight: 1.5, icon: "citrus" }
};

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", () => {
  initApp();
  lucide.createIcons();
});

// --- DYNAMIC STORAGE KEY HELPERS ---
function getUserKey(baseKey) {
  const username = state.currentUser || "guest";
  return `logster_user_${username}_${baseKey}`;
}

function initApp() {
  // Setup Event Listeners at the start so that forms, overlays, and controls are active
  setupEventListeners();

  // Check for active session
  const currentSession = localStorage.getItem("logster_current_session");
  if (currentSession) {
    state.currentUser = currentSession;
  }

  // Backwards-compatible Legacy Guest Auto-Migration
  const hasLegacyData = localStorage.getItem("logster_profile") || localStorage.getItem("ritualcraft_profile") || localStorage.getItem("yumlog_profile");
  if (!state.currentUser && hasLegacyData) {
    const usersList = JSON.parse(localStorage.getItem("logster_users_list") || "[]");
    if (!usersList.includes("guest")) {
      usersList.push("guest");
      localStorage.setItem("logster_users_list", JSON.stringify(usersList));
      localStorage.setItem("logster_user_info_guest", JSON.stringify({
        username: "guest",
        password: btoa("password") // default base64 password
      }));

      // Migrate legacy profile
      const legacyProfile = localStorage.getItem("logster_profile") || localStorage.getItem("ritualcraft_profile") || localStorage.getItem("yumlog_profile");
      if (legacyProfile) {
        localStorage.setItem("logster_user_guest_profile", legacyProfile);
      }

      // Migrate legacy days index
      const legacyDays = localStorage.getItem("logster_days_index") || localStorage.getItem("ritualcraft_days_index") || localStorage.getItem("yumlog_days_index");
      if (legacyDays) {
        localStorage.setItem("logster_user_guest_days_index", legacyDays);
        try {
          const days = JSON.parse(legacyDays);
          days.forEach(d => {
            const log = localStorage.getItem(`logster_log_${d}`) || localStorage.getItem(`ritualcraft_log_${d}`) || localStorage.getItem(`yumlog_log_${d}`);
            if (log) localStorage.setItem(`logster_user_guest_log_${d}`, log);

            const water = localStorage.getItem(`logster_water_${d}`) || localStorage.getItem(`ritualcraft_water_${d}`) || localStorage.getItem(`yumlog_water_${d}`);
            if (water) localStorage.setItem(`logster_user_guest_water_${d}`, water);

            const meds = localStorage.getItem(`logster_medicines_${d}`) || localStorage.getItem(`ritualcraft_medicines_${d}`) || localStorage.getItem(`yumlog_medicines_${d}`);
            if (meds) localStorage.setItem(`logster_user_guest_medicines_${d}`, meds);
          });
        } catch (e) {
          console.error("Error migrating legacy history:", e);
        }
      }
    }

    // Auto-login legacy guest account
    state.currentUser = "guest";
    localStorage.setItem("logster_current_session", "guest");
  }

  // Authentication Gate
  if (!state.currentUser) {
    showAuthModal();
    return;
  }

  // Load username into UI header if applicable
  renderUserSessionHeader();

  // Load user profile
  const savedProfile = localStorage.getItem(getUserKey("profile"));
  if (savedProfile) {
    state.profile = JSON.parse(savedProfile);
  } else {
    // Show profile onboarding modal (not allow cancel since profile is fresh)
    showOnboardingModal(false);
  }

  // Setup Date tracking and auto-midnight reset check
  const todayStr = getLocalDateString(new Date());
  state.selectedDate = todayStr;
  
  // Track active date for auto-reset detection
  const lastActiveDate = localStorage.getItem(getUserKey("last_active_date"));
  if (lastActiveDate && lastActiveDate !== todayStr) {
    showToast(`Welcome back, ${state.currentUser}! Starting fresh for today, ${todayStr}.`);
  }
  localStorage.setItem(getUserKey("last_active_date"), todayStr);

  // Initialize day index list
  let daysIndex = localStorage.getItem(getUserKey("days_index"));
  if (daysIndex) {
    state.availableDays = JSON.parse(daysIndex);
  } else {
    state.availableDays = [todayStr];
    localStorage.setItem(getUserKey("days_index"), JSON.stringify(state.availableDays));
  }

  if (!state.availableDays.includes(todayStr)) {
    state.availableDays.unshift(todayStr); // Add today to front of list
    localStorage.setItem(getUserKey("days_index"), JSON.stringify(state.availableDays));
  }

  // Load trackers definitions
  const savedTrackers = localStorage.getItem(getUserKey("trackers"));
  state.customTrackers = savedTrackers ? JSON.parse(savedTrackers) : [];

  // Load state logs for active date
  loadDayData(state.selectedDate);

  // Event listeners bound at the start of initApp

  // Sync date picker
  syncDatePicker();

  // Render everything
  renderAll();
}

// Helper to get robust YYYY-MM-DD in local time
function getLocalDateString(date) {
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
}

// --- DATA MANAGEMENT ---
function loadDayData(dateStr) {
  // Load logs
  const savedLogs = localStorage.getItem(getUserKey(`log_${dateStr}`));
  state.loggedItems = savedLogs ? JSON.parse(savedLogs) : [];

  // Load water
  const savedWater = localStorage.getItem(getUserKey(`water_${dateStr}`));
  state.waterIntake = savedWater ? parseInt(savedWater) : 0;

  // Load taken medicines
  const savedMeds = localStorage.getItem(getUserKey(`medicines_${dateStr}`));
  state.takenMedicines = savedMeds ? JSON.parse(savedMeds) : [];

  // Load custom trackers daily values log
  const savedCustomLogs = localStorage.getItem(getUserKey(`custom_${dateStr}`));
  state.customLogs = savedCustomLogs ? JSON.parse(savedCustomLogs) : {};
}

function saveDayData() {
  localStorage.setItem(getUserKey(`log_${state.selectedDate}`), JSON.stringify(state.loggedItems));
  localStorage.setItem(getUserKey(`water_${state.selectedDate}`), state.waterIntake.toString());
  localStorage.setItem(getUserKey(`medicines_${state.selectedDate}`), JSON.stringify(state.takenMedicines));
  localStorage.setItem(getUserKey(`custom_${state.selectedDate}`), JSON.stringify(state.customLogs));
}

// --- PROFILE & TARGETS COMPUTATION ---
function computeTargets(profile) {
  if (!profile) return null;

  const age = parseFloat(profile.age);
  const weight = parseFloat(profile.weight);
  const height = parseFloat(profile.height);
  const sex = profile.sex;
  const activity = profile.activity;
  const goal = profile.goal;

  // Mifflin-St Jeor equation
  let bmr = 0;
  if (sex === "male") {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  }

  // Activity multipliers
  const multipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    extreme: 1.9
  };

  const tdee = Math.round(bmr * (multipliers[activity] || 1.55));
  
  // Calorie adjustments for goals
  let targetCalories = tdee;
  if (goal === "cut") {
    targetCalories = tdee - 400;
  } else if (goal === "bulk") {
    targetCalories = tdee + 400;
  }

  // Ensure healthy floors
  if (sex === "male" && targetCalories < 1500) targetCalories = 1500;
  if (sex === "female" && targetCalories < 1200) targetCalories = 1200;

  // Macro Splits based on fitness goals
  let proteinPct = 0.25;
  let carbsPct = 0.45;
  let fatPct = 0.30;

  if (goal === "cut") {
    proteinPct = 0.30; // higher protein for muscle retention
    carbsPct = 0.40;
    fatPct = 0.30;
  } else if (goal === "bulk") {
    proteinPct = 0.25;
    carbsPct = 0.50; // higher carbs for glycogen & training capacity
    fatPct = 0.25;
  }

  // Convert calories to grams (1g Pro = 4kcal, 1g Carb = 4kcal, 1g Fat = 9kcal)
  const targetProtein = Math.round((targetCalories * proteinPct) / 4);
  const targetCarbs = Math.round((targetCalories * carbsPct) / 4);
  const targetFat = Math.round((targetCalories * fatPct) / 9);

  return {
    calories: targetCalories,
    protein: targetProtein,
    carbs: targetCarbs,
    fat: targetFat,
    fibre: 30,         // standard daily fibre target
    water: 3000,       // 3 Litres target
    iron: 15,          // typical average
    vitaminD: 15,      // 15mcg (600 IU)
    calcium: 1000,     // 1000mg
    zinc: 10,          // 10mg
    magnesium: 350,    // 350mg
    b12: 2.4,          // 2.4mcg
    vitaminC: 80       // 80mg
  };
}

// --- SPEECH RECOGNITION (WEB SPEECH API) ---
let recognition = null;
function initSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    console.warn("Speech recognition is not supported in this browser.");
    return false;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  
  // Set language to Hinglish/Indian English or Hindi. English-India handles Hinglish speech wonderfully!
  recognition.lang = "en-IN"; 

  recognition.onstart = () => {
    const btn = document.getElementById("btn-record-voice");
    const wave = document.getElementById("voice-wave-container");
    btn.classList.add("recording");
    wave.style.display = "flex";
    wave.classList.add("pulsing");
  };

  recognition.onend = () => {
    const btn = document.getElementById("btn-record-voice");
    const wave = document.getElementById("voice-wave-container");
    btn.classList.remove("recording");
    wave.classList.remove("pulsing");
    wave.style.display = "none";
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    document.getElementById("food-input-field").value = transcript;
    showToast(`Speech recognized: "${transcript}"`);
    // Automatically log after a brief pause
    setTimeout(() => {
      handleLogSubmit(transcript);
    }, 800);
  };

  recognition.onerror = (event) => {
    console.error("Speech Recognition Error:", event.error);
    if (event.error === "not-allowed") {
      showToast("Microphone permission denied.");
    } else {
      showToast("Speech recognition error. Please try typing.");
    }
  };

  return true;
}

// --- LOGGING INPUT ACTIONS ---
function handleLogSubmit(rawText) {
  if (!rawText || !rawText.trim()) return;

  const result = parseFoodInput(rawText);
  if (result.success) {
    const foodEntry = result.data;
    
    // Check if the matched food is Water
    if (foodEntry.foodName.toLowerCase() === "water") {
      // 1 glass of water is 250ml
      const quantityGlasses = foodEntry.quantity;
      const addedWater = quantityGlasses * 250;
      state.waterIntake += addedWater;
      showToast(`Logged ${quantityGlasses} glass water (+${addedWater}ml)`);
    } else {
      // Log regular food
      state.loggedItems.unshift(foodEntry);
      showToast(`Logged: ${foodEntry.displayQty} of ${foodEntry.foodName} (${foodEntry.calories} kcal)`);
    }

    saveDayData();
    document.getElementById("food-input-field").value = "";
    renderAll();
  } else {
    // Show toast error
    showToast(result.error || "Could not parse food item. Try naming a quantity & staple.", true);
  }
}

// Quick trigger for examples
window.triggerPillLog = function(pillText) {
  document.getElementById("food-input-field").value = pillText;
  handleLogSubmit(pillText);
};

// Add quick recommended food to active log
window.quickAddRecommended = function(foodName, quantity, unit) {
  const rawInput = `${quantity} ${unit} ${foodName}`;
  handleLogSubmit(rawInput);
};

// Delete logged food entry
window.deleteHistoryItem = function(id) {
  state.loggedItems = state.loggedItems.filter(item => item.id !== id);
  saveDayData();
  showToast("Item removed.");
  renderAll();
};

// --- CALCULATE DEFICITS AND RENDER DYNAMIC VIEWS ---
function calculateTotals() {
  const totals = {
    calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0,
    water: state.waterIntake,
    iron: 0, vitaminD: 0, calcium: 0, zinc: 0, magnesium: 0, b12: 0, vitaminC: 0
  };

  state.loggedItems.forEach(item => {
    totals.calories += item.calories || 0;
    totals.protein += item.protein || 0;
    totals.carbs += item.carbs || 0;
    totals.fat += item.fat || 0;
    totals.fibre += item.fibre || 0;
    totals.iron += item.iron || 0;
    totals.vitaminD += item.vitaminD || 0;
    totals.calcium += item.calcium || 0;
    totals.zinc += item.zinc || 0;
    totals.magnesium += item.magnesium || 0;
    totals.b12 += item.b12 || 0;
    totals.vitaminC += item.vitaminC || 0;
  });

  // Round values
  for (const k in totals) {
    if (k !== 'water') {
      totals[k] = parseFloat(totals[k].toFixed(1));
    }
  }

  return totals;
}

// --- RECOMMENDATION ALGORITHM ("EAT NEXT") ---
function generateMealSuggestions(totals, targets) {
  if (!targets) return [];

  // 1. Calculate relative deficits percentage for prioritizing
  const deficits = {};
  let totalDeficitScore = 0;

  for (const key in targets) {
    const diff = targets[key] - (totals[key] || 0);
    if (diff > 0) {
      deficits[key] = diff / targets[key]; // deficit ratio (0 to 1)
      totalDeficitScore += deficits[key] * (NUTRIENT_METADATA[key]?.weight || 1);
    } else {
      deficits[key] = 0;
    }
  }

  if (totalDeficitScore === 0) {
    // Perfect state - all targets hit! Return healthy high fiber protein snacks
    return [
      { name: "Almonds", why: "Balanced Healthy Fats", serving: "10 pieces", calories: 60, protein: 2.1, carbs: 2.2, fat: 5 },
      { name: "Apple", why: "Nutrient Rich Fiber", serving: "1 piece", calories: 80, protein: 0.4, carbs: 21, fat: 0.2 }
    ];
  }

  // 2. Score each food in database based on how well it covers current active deficits
  const ratedFoods = [];

  FOOD_DATABASE.forEach(food => {
    // Skip water
    if (food.name.toLowerCase() === "water") return;

    let foodScore = 0;
    const contributingNutrients = [];

    for (const key in targets) {
      if (deficits[key] <= 0) continue; // no deficit in this, don't reward

      // Get nutrient concentration per serving size of this food
      const nutrientVal = food[key] || 0;
      if (nutrientVal > 0) {
        const concentration = nutrientVal / targets[key];
        const importanceWeight = NUTRIENT_METADATA[key]?.weight || 1;
        const deficitUrgency = deficits[key]; // higher urgency if we are far from target

        const scoreDelta = concentration * deficitUrgency * importanceWeight;
        foodScore += scoreDelta;

        // Track if this is a key contributor (adds > 5% of target)
        if (concentration >= 0.08) {
          contributingNutrients.push(NUTRIENT_METADATA[key].name);
        }
      }
    }

    if (foodScore > 0) {
      // Pick top 2 contributing nutrient names for the "why" label
      let whyLabel = "Nutrient Boost";
      if (contributingNutrients.length > 0) {
        whyLabel = `Rich in ${contributingNutrients.slice(0, 2).join(" & ")}`;
      }

      ratedFoods.push({
        name: food.name,
        why: whyLabel,
        serving: `${food.servingSize}${food.servingUnit === 'piece' ? ' piece' : food.servingUnit}`,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        score: foodScore
      });
    }
  });

  // Sort by score descending
  ratedFoods.sort((a, b) => b.score - a.score);

  // Return top 4 recommendations
  return ratedFoods.slice(0, 4);
}

// --- RENDER FUNCTIONALITY ---
function renderAll() {
  const targets = computeTargets(state.profile);
  const totals = calculateTotals();

  // A. Render Profile details
  renderProfileSummary();

  // Sync date picker value
  syncDatePicker();

  if (!targets) return;

  // B. Render Calorie Donut Ring
  const calRemaining = targets.calories - totals.calories;
  const calPercent = Math.min((totals.calories / targets.calories) * 100, 100);
  
  const ring = document.getElementById("calorie-progress-ring");
  const radius = 75;
  const circumference = 2 * Math.PI * radius; // 471.2
  const offset = circumference - (calPercent / 100) * circumference;
  ring.style.strokeDashoffset = offset;

  const valueEl = document.getElementById("ring-cal-value");
  const labelEl = document.getElementById("ring-cal-label");

  if (calRemaining >= 0) {
    valueEl.textContent = Math.abs(calRemaining);
    labelEl.textContent = "kcal left";
  } else {
    valueEl.textContent = Math.abs(calRemaining);
    labelEl.textContent = "kcal surplus";
  }

  // C. Render Macros Row
  renderMacroCard("protein", totals.protein, targets.protein);
  renderMacroCard("carbs", totals.carbs, targets.carbs);
  renderMacroCard("fat", totals.fat, targets.fat);
  renderMacroCard("fibre", totals.fibre, targets.fibre);

  // D. Render 13-Dimension Checklist
  renderChecklistGrid(totals, targets);

  // E. Render Custom Trackers Checklist
  renderCustomTrackers();

  // F. Render Medicine Checklist
  renderMedicineChecklist();

  // G. Render Water Card
  const waterGlasses = Math.round(state.waterIntake / 250);
  document.getElementById("water-display").textContent = `${state.waterIntake} ml`;
  document.getElementById("water-glasses").textContent = `${waterGlasses} of 12 glasses`;

  // H. Render Smart Suggestions
  renderSuggestions(totals, targets);

  // I. Render Food History Log
  renderHistoryLog();
}

function renderProfileSummary() {
  const badge = document.getElementById("header-goal-badge");
  const p = state.profile;
  if (!p) {
    if (badge) badge.textContent = "Your Intelligent Lifestyle & Habit Checklist";
    return;
  }

  const targets = computeTargets(p);
  if (badge) {
    const goalText = p.goal.toUpperCase();
    const kcalVal = targets ? targets.calories : 0;
    badge.innerHTML = `Goal: <strong style="color: var(--primary); font-weight: 700;">${goalText}</strong> (${kcalVal} kcal target) • ${p.weight}kg • ${p.height}cm`;
  }
}

function renderMacroCard(key, total, target) {
  document.getElementById(`macro-${key}-display`).textContent = `${total}g`;
  document.getElementById(`macro-${key}-target`).textContent = `of ${target}g`;
  
  const pct = Math.min((total / target) * 100, 100);
  document.getElementById(`pb-${key}`).style.width = `${pct}%`;
}

function renderChecklistGrid(totals, targets) {
  const container = document.getElementById("nutrient-checklist-grid");
  container.innerHTML = "";

  let metCount = 0;
  let totalKeys = Object.keys(targets).length;

  for (const key in targets) {
    const target = targets[key];
    const total = totals[key] || 0;
    const isMet = total >= target;
    const meta = NUTRIENT_METADATA[key];
    
    if (isMet) metCount++;

    const pct = Math.min((total / target) * 100, 100);

    // Build badge
    let badgeClass = "deficit";
    let badgeText = "Deficit";
    const delta = target - total;

    if (isMet) {
      badgeClass = "ok";
      badgeText = "✓ OK";
    } else {
      badgeText = `-${Math.abs(delta.toFixed(1))}${meta.unit}`;
    }

    // Specially handle Calories surplus/deficit formatting
    if (key === "calories") {
      if (total === 0) {
        badgeClass = "deficit";
        badgeText = "Empty";
      } else if (total <= target) {
        badgeClass = "ok";
        badgeText = "Within Limit";
      } else {
        badgeClass = "surplus";
        badgeText = `+${Math.round(total - target)}kcal`;
      }
    }

    const card = document.createElement("div");
    card.className = `checklist-card ${isMet ? 'completed' : ''}`;
    card.innerHTML = `
      <div class="checklist-card-header">
        <span class="checklist-card-title">
          <i data-lucide="${meta.icon}" style="width: 16px; color: ${isMet ? 'var(--primary)' : 'var(--text-muted)'};"></i>
          <span>${meta.name}</span>
        </span>
        <span class="checklist-badge ${badgeClass}">${badgeText}</span>
      </div>
      <div class="checklist-progress-text">
        <span>${total}</span>
        <span class="checklist-target">/ ${target} ${meta.unit}</span>
      </div>
      <div class="progress-bar-bg" style="height: 4px; margin: 0;">
        <div class="progress-bar-fill" style="width: ${pct}%; background: ${isMet ? 'var(--primary)' : 'rgba(255,255,255,0.2)'};"></div>
      </div>
    `;
    container.appendChild(card);
  }

  document.getElementById("checklist-completion-ratio").textContent = `${metCount} of ${totalKeys} Met`;
  lucide.createIcons();
}

function renderMedicineChecklist() {
  const container = document.getElementById("medicine-checklist-container");
  const ratioEl = document.getElementById("medicine-completion-ratio");
  
  if (!container) return;
  container.innerHTML = "";

  const medicines = (state.profile && state.profile.medicines) ? state.profile.medicines : [];

  if (medicines.length === 0) {
    if (ratioEl) ratioEl.textContent = "0 of 0 Taken";
    container.innerHTML = `
      <div class="empty-state" style="padding: 1.5rem 1rem;">
        <i data-lucide="pill" class="empty-state-icon" style="width: 32px; height: 32px; margin-bottom: 0.5rem; color: var(--text-muted); opacity: 0.5;"></i>
        <p style="font-size: 0.9rem; margin-bottom: 0.5rem;">No daily medicines configured in your profile.</p>
        <span class="med-empty-link" onclick="openProfileModal()">Add medicines in Profile Settings</span>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  let takenCount = 0;
  medicines.forEach(med => {
    const isTaken = state.takenMedicines.includes(med.id);
    if (isTaken) takenCount++;

    const medEl = document.createElement("div");
    medEl.className = `medicine-item ${isTaken ? 'taken' : ''}`;
    medEl.innerHTML = `
      <div class="medicine-item-left">
        <div class="medicine-checkbox">
          <i data-lucide="check" style="width: 14px; height: 14px;"></i>
        </div>
        <div class="medicine-item-info">
          <span class="medicine-name">${med.name}</span>
          <span class="medicine-dosage">${med.dosage}</span>
        </div>
      </div>
    `;
    
    // Bind dynamic click listener
    medEl.addEventListener("click", () => {
      toggleMedicineTaken(med.id, med.name);
    });

    container.appendChild(medEl);
  });

  if (ratioEl) {
    if (takenCount === medicines.length) {
      ratioEl.innerHTML = `<span style="color: var(--primary);">All Taken! 🎉</span>`;
    } else {
      ratioEl.textContent = `${takenCount} of ${medicines.length} Taken`;
    }
  }

  lucide.createIcons();
}

function toggleMedicineTaken(id, name) {
  const index = state.takenMedicines.indexOf(id);
  if (index > -1) {
    state.takenMedicines.splice(index, 1);
    showToast(`Unchecked: ${name}`);
  } else {
    state.takenMedicines.push(id);
    showToast(`Checked: ${name}`);
  }
  saveDayData();
  renderAll();
}

window.openProfileModal = function() {
  const btn = document.getElementById("btn-edit-profile");
  if (btn) btn.click();
};

function renderSuggestions(totals, targets) {
  const container = document.getElementById("suggestions-container");
  container.innerHTML = "";

  const recommendations = generateMealSuggestions(totals, targets);
  if (recommendations.length === 0) {
    container.innerHTML = `<div class="empty-state">Looking perfect! No major nutrient deficits.</div>`;
    return;
  }

  recommendations.forEach(rec => {
    const card = document.createElement("div");
    card.className = "suggestion-card";
    card.innerHTML = `
      <div>
        <div class="suggestion-header">
          <div>
            <h4 class="suggestion-title">${rec.name}</h4>
            <span class="suggestion-subtitle">Standard Serving: ${rec.serving}</span>
          </div>
          <span class="suggestion-why">${rec.why}</span>
        </div>
        <div class="suggestion-macros">
          <span class="suggestion-macro-item">Cals: <strong>${rec.calories}</strong></span>
          <span class="suggestion-macro-item">P: <strong>${rec.protein}g</strong></span>
          <span class="suggestion-macro-item">C: <strong>${rec.carbs}g</strong></span>
          <span class="suggestion-macro-item">F: <strong>${rec.fat}g</strong></span>
        </div>
      </div>
      <button class="suggestion-add-btn" onclick="quickAddRecommended('${rec.name.replace("'", "\\'")}', 1, 'serving')">
        Quick Log 1 Serving
      </button>
    `;
    container.appendChild(card);
  });
}

function renderHistoryLog() {
  const container = document.getElementById("history-items-container");
  container.innerHTML = "";

  if (state.loggedItems.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="clipboard-list" class="empty-state-icon"></i>
        <p>No food items logged for this day yet.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  state.loggedItems.forEach(item => {
    const dateObj = new Date(item.timestamp);
    const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const el = document.createElement("div");
    el.className = "history-item";
    el.innerHTML = `
      <div class="history-item-left">
        <span class="history-item-name">${item.foodName}</span>
        <span class="history-item-meta">${item.displayQty} • ${item.category} • ${timeStr}</span>
      </div>
      <div class="history-item-right">
        <span class="history-item-kcal">${item.calories} kcal</span>
        <button class="history-item-delete" onclick="deleteHistoryItem('${item.id}')" title="Delete entry">
          <i data-lucide="x"></i>
        </button>
      </div>
    `;
    container.appendChild(el);
  });
  
  lucide.createIcons();
}

function syncDatePicker() {
  const picker = document.getElementById("date-picker");
  if (picker) {
    picker.value = state.selectedDate;
    picker.max = getLocalDateString(new Date());
  }
}

// --- ONBOARDING MODAL LOGIC ---
function showOnboardingModal(allowCancel = true) {
  const modal = document.getElementById("onboarding-modal");
  const cancelBtn = document.getElementById("btn-close-onboarding");
  
  if (allowCancel) {
    cancelBtn.style.display = "block";
  } else {
    cancelBtn.style.display = "none";
  }

  // Pre-fill if profile exists
  if (state.profile) {
    document.getElementById("profile-name").value = state.profile.name || "";
    document.getElementById("profile-age").value = state.profile.age || "";
    document.getElementById("profile-sex").value = state.profile.sex || "male";
    document.getElementById("profile-weight").value = state.profile.weight || "";
    document.getElementById("profile-height").value = state.profile.height || "";
    document.getElementById("profile-activity").value = state.profile.activity || "moderate";
    document.getElementById("profile-goal").value = state.profile.goal || "maintain";
  }

  window.tempMedicines = (state.profile && state.profile.medicines) ? [...state.profile.medicines] : [];
  renderTempMedicines();

  window.tempTrackers = (state.customTrackers) ? [...state.customTrackers] : [];
  renderTempTrackers();

  modal.classList.add("active");
}

function hideOnboardingModal() {
  document.getElementById("onboarding-modal").classList.remove("active");
}

function renderTempMedicines() {
  const container = document.getElementById("modal-medicines-list");
  if (!container) return;
  container.innerHTML = "";

  const meds = window.tempMedicines || [];

  if (meds.length === 0) {
    container.innerHTML = `
      <div style="font-size: 0.85rem; color: var(--text-muted); text-align: center; padding: 1rem 0;">
        No medicines added yet.
      </div>
    `;
    return;
  }

  meds.forEach(med => {
    const medEl = document.createElement("div");
    medEl.className = "modal-med-item";
    medEl.innerHTML = `
      <div class="modal-med-item-info">
        <strong style="color: var(--text-light);">${med.name}</strong>
        <span style="font-size: 0.75rem; color: var(--text-muted);">${med.dosage}</span>
      </div>
      <button type="button" class="modal-med-delete" title="Remove Medicine">
        <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
      </button>
    `;

    // Add remove event listener
    medEl.querySelector(".modal-med-delete").addEventListener("click", () => {
      window.tempMedicines = window.tempMedicines.filter(m => m.id !== med.id);
      renderTempMedicines();
    });

    container.appendChild(medEl);
  });

  lucide.createIcons();
}

// --- EVENT LISTENERS ---
function setupEventListeners() {
  // Save profile onboarding form
  document.getElementById("onboarding-form").addEventListener("submit", (e) => {
    e.preventDefault();

    const name = document.getElementById("profile-name").value;
    const age = parseInt(document.getElementById("profile-age").value);
    const sex = document.getElementById("profile-sex").value;
    const weight = parseFloat(document.getElementById("profile-weight").value);
    const height = parseInt(document.getElementById("profile-height").value);
    const activity = document.getElementById("profile-activity").value;
    const goal = document.getElementById("profile-goal").value;
    const medicines = window.tempMedicines || [];
    
    // Save custom trackers from the manager
    const trackers = window.tempTrackers || [];
    state.customTrackers = trackers;
    localStorage.setItem(getUserKey("trackers"), JSON.stringify(state.customTrackers));

    state.profile = { name, age, sex, weight, height, activity, goal, medicines };
    localStorage.setItem(getUserKey("profile"), JSON.stringify(state.profile));

    hideOnboardingModal();
    showToast("Profile settings and custom trackers updated successfully!");
    renderAll();
  });

  // Add Medicine in Profile Modal
  const btnAddMed = document.getElementById("btn-add-medicine");
  if (btnAddMed) {
    btnAddMed.addEventListener("click", () => {
      const nameInput = document.getElementById("medicine-name-input");
      const dosageInput = document.getElementById("medicine-dosage-input");
      
      const nameVal = nameInput.value.trim();
      const dosageVal = dosageInput.value.trim() || "Daily";
      
      if (!nameVal) {
        showToast("Please enter a medicine name.", true);
        return;
      }
      
      if (!window.tempMedicines) {
        window.tempMedicines = [];
      }
      
      window.tempMedicines.push({
        id: Date.now() + Math.random().toString(36).substr(2, 5),
        name: nameVal,
        dosage: dosageVal
      });
      
      nameInput.value = "";
      dosageInput.value = "";
      renderTempMedicines();
      showToast(`Added: ${nameVal}`);
    });
  }

  // Edit profile config trigger
  document.getElementById("btn-edit-profile").addEventListener("click", () => {
    showOnboardingModal(true);
  });

  // Close modal cancel button
  document.getElementById("btn-close-onboarding").addEventListener("click", () => {
    hideOnboardingModal();
  });

  // Keyboard Enter Log food
  document.getElementById("food-input-field").addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      handleLogSubmit(e.target.value);
    }
  });

  // Speech Microphone click listener
  const micBtn = document.getElementById("btn-record-voice");
  const speechSupported = initSpeechRecognition();

  if (speechSupported) {
    micBtn.addEventListener("click", () => {
      if (recognition) {
        try {
          recognition.start();
        } catch (e) {
          recognition.stop();
        }
      }
    });
  } else {
    // Speech not supported in current browser - style micro muted
    micBtn.style.opacity = "0.5";
    micBtn.style.cursor = "not-allowed";
    micBtn.title = "Voice recognition not supported in this browser.";
  }

  // Clear day logs
  document.getElementById("btn-clear-day").addEventListener("click", () => {
    if (confirm("Are you sure you want to clear all logged food items and medicines checked for today?")) {
      state.loggedItems = [];
      state.waterIntake = 0;
      state.takenMedicines = [];
      saveDayData();
      showToast("Journal cleared.");
      renderAll();
    }
  });

  // Quick Water Buttons
  document.getElementById("btn-water-add").addEventListener("click", () => {
    state.waterIntake += 250; // 1 glass = 250ml
    saveDayData();
    showToast("Logged 1 glass water (+250ml)");
    renderAll();
  });

  document.getElementById("btn-water-sub").addEventListener("click", () => {
    if (state.waterIntake >= 250) {
      state.waterIntake -= 250;
      saveDayData();
      showToast("Removed 1 glass water (-250ml)");
      renderAll();
    }
  });

  document.getElementById("btn-water-reset").addEventListener("click", () => {
    if (confirm("Are you sure you want to reset today's water intake back to 0 ml?")) {
      state.waterIntake = 0;
      saveDayData();
      showToast("Water intake reset to 0 ml.");
      renderAll();
    }
  });

  // History Date Picker change listener
  const datePicker = document.getElementById("date-picker");
  if (datePicker) {
    datePicker.addEventListener("change", (e) => {
      state.selectedDate = e.target.value;
      
      // Keep track of day in index
      if (!state.availableDays.includes(state.selectedDate)) {
        state.availableDays.unshift(state.selectedDate);
        localStorage.setItem(getUserKey("days_index"), JSON.stringify(state.availableDays));
      }
      
      loadDayData(state.selectedDate);
      renderAll();
      showToast(`Loaded journal logs for: ${state.selectedDate}`);
    });
  }

  // Calendar Icon click trigger
  const calendarIcon = document.getElementById("calendar-icon-trigger");
  if (calendarIcon && datePicker) {
    calendarIcon.addEventListener("click", () => {
      try {
        datePicker.showPicker();
      } catch (e) {
        datePicker.focus();
      }
    });
  }

  // Logout Button
  const btnLogout = document.getElementById("btn-logout");
  if (btnLogout) {
    btnLogout.addEventListener("click", () => {
      logOutUser();
    });
  }

  // Toggle Auth Mode click
  const toggleAuthLink = document.getElementById("link-toggle-auth");
  if (toggleAuthLink) {
    toggleAuthLink.addEventListener("click", () => {
      if (authMode === "login") {
        setAuthMode("signup");
      } else {
        setAuthMode("login");
      }
    });
  }

  // Authentication Form Submit
  const authForm = document.getElementById("auth-form");
  if (authForm) {
    authForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const userVal = document.getElementById("auth-username").value;
      const passVal = document.getElementById("auth-password").value;
      handleAuthSubmit(userVal, passVal);
    });
  }

  // Custom Trackers Manager: Toggle Unit & Target disabled state based on selected type
  const typeSelect = document.getElementById("tracker-type-select");
  if (typeSelect) {
    typeSelect.addEventListener("change", (e) => {
      const unitInput = document.getElementById("tracker-unit-input");
      const targetInput = document.getElementById("tracker-target-input");
      if (e.target.value === "counter") {
        unitInput.disabled = false;
        targetInput.disabled = false;
        unitInput.required = true;
        targetInput.required = true;
      } else {
        unitInput.disabled = true;
        targetInput.disabled = true;
        unitInput.required = false;
        targetInput.required = false;
        unitInput.value = "";
        targetInput.value = "";
      }
    });
  }

  // Custom Trackers Manager: Add Custom Tracker Button click
  const btnAddTracker = document.getElementById("btn-add-tracker");
  if (btnAddTracker) {
    btnAddTracker.addEventListener("click", () => {
      const nameInput = document.getElementById("tracker-name-input");
      const typeSelect = document.getElementById("tracker-type-select");
      const unitInput = document.getElementById("tracker-unit-input");
      const targetInput = document.getElementById("tracker-target-input");

      const nameVal = nameInput.value.trim();
      const typeVal = typeSelect.value;
      const unitVal = unitInput.value.trim();
      const targetVal = parseInt(targetInput.value);

      if (!nameVal) {
        showToast("Please enter a tracker label.", true);
        return;
      }

      if (typeVal === "counter") {
        if (!unitVal) {
          showToast("Please enter a logging unit (e.g. steps, mins).", true);
          return;
        }
        if (isNaN(targetVal) || targetVal <= 0) {
          showToast("Please enter a valid target needs number.", true);
          return;
        }
      }

      if (!window.tempTrackers) {
        window.tempTrackers = [];
      }

      window.tempTrackers.push({
        id: "tr_" + Date.now() + Math.random().toString(36).substr(2, 5),
        name: nameVal,
        type: typeVal,
        unit: typeVal === "counter" ? unitVal : "",
        target: typeVal === "counter" ? targetVal : 0,
        active: true
      });

      // Clear input fields
      nameInput.value = "";
      unitInput.value = "";
      targetInput.value = "";
      
      // Keep unit and target disabled by default for checkbox selection
      typeSelect.value = "checkbox";
      unitInput.disabled = true;
      targetInput.disabled = true;

      renderTempTrackers();
      showToast(`Added tracker: ${nameVal}`);
    });
  }
}

// --- UTILITY: TOAST NOTIFICATIONS ---
function showToast(message, isError = false) {
  const banner = document.getElementById("toast-banner");
  const text = document.getElementById("toast-text");
  
  text.textContent = message;
  
  if (isError) {
    banner.style.borderColor = "var(--danger)";
    banner.style.boxShadow = "0 0 15px rgba(255, 74, 90, 0.25)";
  } else {
    banner.style.borderColor = "var(--primary)";
    banner.style.boxShadow = "var(--shadow-neon)";
  }

  banner.classList.add("active");

  setTimeout(() => {
    banner.classList.remove("active");
  }, 3500);
}

// --- MULTI-USER AUTHENTICATION CONTROLLER ---
function showAuthModal() {
  const modal = document.getElementById("auth-modal");
  if (modal) {
    modal.classList.add("active");
    // Default form to Log In mode
    setAuthMode("login");
  }
}

function hideAuthModal() {
  const modal = document.getElementById("auth-modal");
  if (modal) modal.classList.remove("active");
}

let authMode = "login"; // "login" or "signup"
function setAuthMode(mode) {
  authMode = mode;
  const title = document.getElementById("auth-title");
  const subtitle = document.getElementById("auth-subtitle");
  const submitBtn = document.getElementById("btn-auth-submit");
  const toggleText = document.getElementById("auth-toggle-text");
  const toggleLink = document.getElementById("link-toggle-auth");

  if (mode === "login") {
    if (title) title.textContent = "Log in to Logster";
    if (subtitle) subtitle.textContent = "Your personal health, lifestyle, and habit checklist.";
    if (submitBtn) submitBtn.textContent = "Log In";
    if (toggleText) toggleText.textContent = "Don't have an account?";
    if (toggleLink) toggleLink.textContent = "Sign Up";
  } else {
    if (title) title.textContent = "Create Logster Account";
    if (subtitle) subtitle.textContent = "Establish secure credentials to start tracking your lifestyle.";
    if (submitBtn) submitBtn.textContent = "Create Account";
    if (toggleText) toggleText.textContent = "Already have an account?";
    if (toggleLink) toggleLink.textContent = "Log In";
  }
  
  // Clear inputs
  document.getElementById("auth-username").value = "";
  document.getElementById("auth-password").value = "";
}

function handleAuthSubmit(username, password) {
  const cleanUsername = username.trim().toLowerCase();
  if (!cleanUsername || !password) return;

  if (authMode === "signup") {
    // Sign Up Logic
    const usersList = JSON.parse(localStorage.getItem("logster_users_list") || "[]");
    if (usersList.includes(cleanUsername)) {
      showToast("Username already exists. Please pick another.", true);
      return;
    }

    usersList.push(cleanUsername);
    localStorage.setItem("logster_users_list", JSON.stringify(usersList));
    localStorage.setItem(`logster_user_info_${cleanUsername}`, JSON.stringify({
      username: cleanUsername,
      password: btoa(password) // client obfuscation
    }));

    // Auto-login
    state.currentUser = cleanUsername;
    localStorage.setItem("logster_current_session", cleanUsername);
    
    hideAuthModal();
    showToast(`Account created successfully! Welcome, ${cleanUsername}.`);
    
    // Trigger dynamic boot with Fresh Profile Onboarding!
    renderUserSessionHeader();
    state.profile = null;
    state.customTrackers = [];
    state.customLogs = {};
    saveDayData();
    showOnboardingModal(false); // Make onboarding open, no cancel allowed!
    
  } else {
    // Log In Logic
    const userInfoRaw = localStorage.getItem(`logster_user_info_${cleanUsername}`);
    if (!userInfoRaw) {
      showToast("User not found. Try signing up!", true);
      return;
    }

    const userInfo = JSON.parse(userInfoRaw);
    if (atob(userInfo.password) !== password) {
      showToast("Incorrect password. Please try again.", true);
      return;
    }

    // Login Success
    state.currentUser = cleanUsername;
    localStorage.setItem("logster_current_session", cleanUsername);

    hideAuthModal();
    showToast(`Logged in successfully! Welcome back, ${cleanUsername}.`);

    // Reload entire app index based on user space
    initApp();
  }
}

function logOutUser() {
  if (confirm("Are you sure you want to log out? Any unsaved edits will be finalized.")) {
    localStorage.removeItem("logster_current_session");
    state.currentUser = null;
    state.profile = null;
    state.customTrackers = [];
    state.customLogs = {};
    
    // Clear user display in header
    const profileBtn = document.getElementById("btn-edit-profile");
    if (profileBtn) {
      const label = profileBtn.querySelector("span");
      if (label) label.textContent = "Profile";
    }
    
    showToast("Logged out successfully.");
    showAuthModal();
  }
}

function renderUserSessionHeader() {
  const profileBtn = document.getElementById("btn-edit-profile");
  if (profileBtn && state.currentUser) {
    const label = profileBtn.querySelector("span");
    // Display capitalized username in Profile button label
    const displayName = state.currentUser.charAt(0).toUpperCase() + state.currentUser.slice(1);
    if (label) label.textContent = displayName;
  }
}


// --- PERSONAL CUSTOM LOGGING TRACKERS CONTROLLER ---

function renderCustomTrackers() {
  const container = document.getElementById("custom-trackers-container");
  const countEl = document.getElementById("custom-trackers-ratio");
  
  if (!container) return;
  container.innerHTML = "";

  const activeTrackers = state.customTrackers ? state.customTrackers.filter(t => t.active !== false) : [];

  if (activeTrackers.length === 0) {
    if (countEl) countEl.textContent = "0 Trackers Active";
    container.innerHTML = `
      <div class="empty-state" style="padding: 1.5rem 1rem; grid-column: 1 / -1;">
        <i data-lucide="sparkles" class="empty-state-icon" style="width: 32px; height: 32px; margin-bottom: 0.5rem; color: var(--text-muted); opacity: 0.5;"></i>
        <p style="font-size: 0.9rem; margin-bottom: 0.5rem;">No lifestyle trackers active today.</p>
        <span class="med-empty-link" onclick="openProfileModal()">Add or toggle custom trackers in Settings</span>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  if (countEl) {
    countEl.textContent = `${activeTrackers.length} Tracker${activeTrackers.length === 1 ? '' : 's'} Active`;
  }

  activeTrackers.forEach(tracker => {
    // Load daily value
    const dailyVal = state.customLogs[tracker.id] || (tracker.type === 'checkbox' ? false : 0);

    const card = document.createElement("div");
    
    if (tracker.type === "checkbox") {
      // Checkbox Tracker Card
      card.className = `tracker-checkbox-card ${dailyVal ? 'checked' : ''}`;
      card.innerHTML = `
        <div class="tracker-checkbox-card-left">
          <div class="tracker-custom-checkbox">
            <i data-lucide="check" style="width: 14px; height: 14px;"></i>
          </div>
          <span class="tracker-checkbox-name">${tracker.name}</span>
        </div>
      `;

      card.addEventListener("click", () => {
        toggleCustomCheckboxTracker(tracker.id, tracker.name);
      });
      
    } else {
      // Numeric Counter Tracker Card
      card.className = "tracker-counter-card";
      
      // Calculate progress percentage
      const pct = Math.min((dailyVal / tracker.target) * 100, 100);
      let progressColor = "var(--info)";
      if (pct >= 100) progressColor = "var(--primary)";

      card.innerHTML = `
        <div class="tracker-counter-header">
          <span class="tracker-counter-title">
            <i data-lucide="activity" style="width: 16px; color: ${progressColor};"></i>
            <span>${tracker.name}</span>
          </span>
          <span class="checklist-badge ${pct >= 100 ? 'ok' : 'deficit'}">${pct >= 100 ? '✓ MET' : tracker.unit}</span>
        </div>
        
        <div class="tracker-counter-body">
          <div class="tracker-counter-val-container">
            <span class="tracker-counter-val" style="cursor: pointer;" onclick="promptCustomTrackerValue('${tracker.id}', '${tracker.name}', ${dailyVal})" title="Click to edit value directly">${dailyVal}</span>
            <span class="tracker-counter-target">/ ${tracker.target} ${tracker.unit}</span>
          </div>
          
          <div class="tracker-counter-actions">
            <button class="btn-tracker-counter btn-tracker-counter-minus" onclick="adjustCustomTrackerValue('${tracker.id}', -1)">-</button>
            <button class="btn-tracker-counter" style="background: var(--info);" onclick="adjustCustomTrackerValue('${tracker.id}', 1)">+</button>
          </div>
        </div>

        <div class="progress-bar-bg" style="height: 5px; margin: 0.25rem 0 0 0;">
          <div class="progress-bar-fill" style="width: ${pct}%; background: ${progressColor};"></div>
        </div>
      `;
    }

    container.appendChild(card);
  });

  lucide.createIcons();
}

function toggleCustomCheckboxTracker(id, name) {
  const currentVal = state.customLogs[id] || false;
  state.customLogs[id] = !currentVal;
  
  if (state.customLogs[id]) {
    showToast(`Completed habit: ${name}`);
  } else {
    showToast(`Unchecked habit: ${name}`);
  }
  
  saveDayData();
  renderCustomTrackers();
}

window.adjustCustomTrackerValue = function(id, adjustAmount) {
  const currentVal = parseInt(state.customLogs[id] || 0);
  const newVal = Math.max(0, currentVal + adjustAmount);
  
  state.customLogs[id] = newVal;
  saveDayData();
  renderCustomTrackers();
};

window.promptCustomTrackerValue = function(id, name, currentVal) {
  const input = prompt(`Enter value for tracker "${name}" (Current: ${currentVal}):`, currentVal);
  if (input !== null) {
    const val = parseInt(input);
    if (!isNaN(val) && val >= 0) {
      state.customLogs[id] = val;
      saveDayData();
      renderCustomTrackers();
      showToast(`Updated "${name}" to ${val}`);
    } else {
      showToast("Please enter a valid positive number.", true);
    }
  }
};


// --- PROFILE MODAL CUSTOM TRACKERS MANAGER RENDERING ---

function renderTempTrackers() {
  const container = document.getElementById("modal-trackers-list");
  if (!container) return;
  container.innerHTML = "";

  const trackers = window.tempTrackers || [];

  if (trackers.length === 0) {
    container.innerHTML = `
      <div style="font-size: 0.85rem; color: var(--text-muted); text-align: center; padding: 1rem 0;">
        No custom lifestyle trackers added yet.
      </div>
    `;
    return;
  }

  trackers.forEach(tracker => {
    const isAct = tracker.active !== false;

    const item = document.createElement("div");
    item.className = "modal-tracker-item";
    
    let infoText = tracker.type === "checkbox" ? "Checkbox Habit" : `${tracker.target} ${tracker.unit} Target`;
    
    item.innerHTML = `
      <div class="modal-tracker-item-left">
        <i data-lucide="${tracker.type === 'checkbox' ? 'check-square' : 'hash'}" style="width: 15px; color: ${isAct ? 'var(--primary)' : 'var(--text-muted)'};"></i>
        <div class="modal-tracker-item-info">
          <strong style="color: ${isAct ? 'var(--text-light)' : 'var(--text-muted)'};">${tracker.name}</strong>
          <span style="font-size: 0.75rem; color: var(--text-muted);">${infoText}</span>
        </div>
      </div>
      
      <div class="modal-tracker-item-actions">
        <!-- Enable / Disable Toggle -->
        <span class="modal-tracker-toggle-active" title="${isAct ? 'Disable Tracker' : 'Enable Tracker'}" style="color: ${isAct ? 'var(--primary)' : 'var(--text-muted)'};">
          <i data-lucide="${isAct ? 'eye' : 'eye-off'}"></i>
        </span>
        
        <!-- Delete Button -->
        <button type="button" class="modal-tracker-delete" title="Delete Tracker">
          <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
        </button>
      </div>
    `;

    // Toggle active listener
    item.querySelector(".modal-tracker-toggle-active").addEventListener("click", () => {
      tracker.active = !isAct;
      renderTempTrackers();
    });

    // Delete tracker listener
    item.querySelector(".modal-tracker-delete").addEventListener("click", () => {
      window.tempTrackers = window.tempTrackers.filter(t => t.id !== tracker.id);
      renderTempTrackers();
    });

    container.appendChild(item);
  });

  lucide.createIcons();
}
