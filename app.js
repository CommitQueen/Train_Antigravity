import { store, getTodayDateString, parseMealText, FOOD_DATABASE } from './store.js';
import { isFirebaseConfigured } from './firebase-config.js';

// DOM Selectors
const views = {
    login: document.getElementById('login-view'),
    coachDash: document.getElementById('coach-dashboard-view'),
    clientDash: document.getElementById('client-dashboard-view'),
    planEditor: document.getElementById('plan-editor-view'),
    chat: document.getElementById('chat-view')
};

// Login Steps
const loginSteps = {
    phone: document.getElementById('login-step-phone'),
    otp: document.getElementById('login-step-otp'),
    register: document.getElementById('login-step-register')
};

// State Variables for Navigation
let activeView = 'login';
let currentEditingClientPhone = null;
let currentChatPartnerPhone = null;
let tempLoginPhone = '';
let selectedRegisterRole = 'client';
let unsubscribeStore = null;
let unsubscribeChat = null;

// ==================== ROUTING & VIEW CONTROLLER ====================
function navigateTo(viewName, data = null) {
    // Hide all views
    Object.keys(views).forEach(key => {
        views[key].classList.remove('active');
    });

    // Activate target view
    if (views[viewName]) {
        views[viewName].classList.add('active');
        activeView = viewName;
    }

    // View specific page initializations
    if (viewName === 'coachDash') {
        renderCoachDashboard();
    } else if (viewName === 'clientDash') {
        renderClientDashboard();
        // Reset nav bar active states
        document.getElementById('nav-client-home').classList.add('active');
        document.getElementById('nav-client-chat').classList.remove('active');
    } else if (viewName === 'planEditor' && data) {
        setupPlanEditor(data.clientPhone);
    } else if (viewName === 'chat' && data) {
        setupChat(data.partnerPhone);
    }
}

// ==================== INITIALIZATION & BINDINGS ====================
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    setupAuthListeners();
    setupDashboardListeners();
    setupPlanEditorListeners();
    setupChatListeners();
    setupSettingsListeners();
    setupOtpInputHandler();

    // Check if user is already logged in
    const user = store.getCurrentUser();
    if (user) {
        if (user.role === 'coach') {
            navigateTo('coachDash');
        } else {
            navigateTo('clientDash');
        }
    } else {
        navigateTo('login');
    }

    // Subscribe to store updates to keep UI synchronized globally
    store.subscribe(() => {
        if (activeView === 'coachDash') {
            renderCoachDashboard();
        } else if (activeView === 'clientDash') {
            renderClientDashboard();
        }
    });
}

// ==================== AUTH FLOW LOGIC ====================
function setupAuthListeners() {
    const btnSendOtp = document.getElementById('btn-send-otp');
    const btnVerifyOtp = document.getElementById('btn-verify-otp');
    const btnBackPhone = document.getElementById('btn-back-phone');
    const btnCompleteRegister = document.getElementById('btn-complete-register');
    const inputPhone = document.getElementById('login-phone');
    const inputName = document.getElementById('register-name');
    
    // Role selection highlight toggle
    const roleOptions = document.querySelectorAll('.role-option');
    roleOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            roleOptions.forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            selectedRegisterRole = opt.getAttribute('data-role');
        });
    });

    // Send OTP
    btnSendOtp.addEventListener('click', async () => {
        const phone = inputPhone.value.trim();
        if (!phone) {
            alert("Please enter a valid phone number.");
            return;
        }
        tempLoginPhone = phone;
        
        // Visual switch
        loginSteps.phone.style.display = 'none';
        loginSteps.otp.style.display = 'block';
        
        // Focus first OTP input
        const firstOtp = document.querySelector('.otp-input[data-index="0"]');
        if (firstOtp) firstOtp.focus();
    });

    // Back to Phone
    btnBackPhone.addEventListener('click', () => {
        loginSteps.otp.style.display = 'none';
        loginSteps.phone.style.display = 'block';
        clearOtpInputs();
    });

    // Verify OTP
    btnVerifyOtp.addEventListener('click', handleVerifyOtp);

    // Complete Registration
    btnCompleteRegister.addEventListener('click', async () => {
        const name = inputName.value.trim();
        if (!name) {
            alert("Please enter your name.");
            return;
        }

        try {
            const user = await store.registerUser(tempLoginPhone, name, selectedRegisterRole);
            loginSteps.register.style.display = 'none';
            loginSteps.phone.style.display = 'block'; // Reset login state internally
            clearOtpInputs();

            if (user.role === 'coach') {
                navigateTo('coachDash');
            } else {
                navigateTo('clientDash');
            }
        } catch (e) {
            alert(e.message);
        }
    });

    // Universal Logouts
    document.querySelectorAll('.btn-logout').forEach(btn => {
        btn.addEventListener('click', () => {
            if (confirm("Are you sure you want to log out?")) {
                store.logout();
                navigateTo('login');
                // Reset views visibility
                loginSteps.phone.style.display = 'block';
                loginSteps.otp.style.display = 'none';
                loginSteps.register.style.display = 'none';
                inputPhone.value = '';
                inputName.value = '';
                clearOtpInputs();
            }
        });
    });
}

function setupOtpInputHandler() {
    const otpInputs = document.querySelectorAll('.otp-input');
    otpInputs.forEach((input, index) => {
        // Automatic box movement for ease of typing
        input.addEventListener('keyup', (e) => {
            if (e.key >= 0 && e.key <= 9) {
                if (index < 5) {
                    otpInputs[index + 1].focus();
                }
            } else if (e.key === 'Backspace') {
                if (index > 0) {
                    otpInputs[index - 1].focus();
                }
            }
        });

        // Trigger verify if all boxes filled and Enter clicked
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                handleVerifyOtp();
            }
        });
    });
}

function clearOtpInputs() {
    document.querySelectorAll('.otp-input').forEach(input => input.value = '');
}

async function handleVerifyOtp() {
    const otpInputs = document.querySelectorAll('.otp-input');
    let otpCode = '';
    otpInputs.forEach(input => otpCode += input.value);

    if (otpCode.length < 6) {
        alert("Please enter all 6 digits of the OTP.");
        return;
    }

    try {
        const result = await store.login(tempLoginPhone, otpCode);
        if (result.isNewUser) {
            loginSteps.otp.style.display = 'none';
            loginSteps.register.style.display = 'block';
        } else {
            loginSteps.otp.style.display = 'none';
            loginSteps.phone.style.display = 'block'; // Reset login panel state
            clearOtpInputs();
            
            if (result.user.role === 'coach') {
                navigateTo('coachDash');
            } else {
                navigateTo('clientDash');
            }
        }
    } catch (e) {
        alert(e.message);
    }
}

// ==================== COACH DASHBOARD LOGIC ====================
function renderCoachDashboard() {
    const coach = store.getCurrentUser();
    if (!coach) return;

    document.getElementById('coach-welcome-title').textContent = coach.name;

    const clients = store.getClientsForCoach(coach.phone);
    const clientListContainer = document.getElementById('coach-client-list');
    clientListContainer.innerHTML = '';

    if (clients.length === 0) {
        clientListContainer.innerHTML = `
            <div style="text-align: center; padding: 40px 20px; color: var(--text-muted);">
                <p style="font-size: 1.5rem; margin-bottom: 8px;">🏃‍♂️ No Clients Yet</p>
                <p style="font-size: 0.85rem;">Click the floating + button below to add your first client.</p>
            </div>
        `;
        return;
    }

    const todayStr = getTodayDateString();

    clients.forEach(client => {
        const progress = store.getClientProgressForDate(client.phone, todayStr);
        const card = document.createElement('div');
        card.className = 'client-card';

        // Custom initials avatar
        const initials = client.name ? client.name.split(' ').map(n=>n[0]).join('').toUpperCase().substring(0, 2) : 'C';

        card.innerHTML = `
            <div class="client-info-header">
                <div class="client-meta">
                    <div class="avatar">${initials}</div>
                    <div class="client-details">
                        <h4>${client.name}</h4>
                        <span>Today's Plan Assigned: ${progress.hasPlan ? '✅ Yes' : '❌ No'}</span>
                    </div>
                </div>
                <div class="compliance-badge">
                    Overall ${progress.overall}%
                </div>
            </div>
            
            <div class="compliance-grid">
                <div class="compliance-stat">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span class="compliance-stat-label">Diet Adherence</span>
                        <span class="compliance-value">${progress.diet}%</span>
                    </div>
                    <div class="compliance-bar-container">
                        <div class="compliance-bar diet" style="width: ${progress.diet}%"></div>
                    </div>
                </div>
                <div class="compliance-stat">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span class="compliance-stat-label">Workout Completed</span>
                        <span class="compliance-value">${progress.workout}%</span>
                    </div>
                    <div class="compliance-bar-container">
                        <div class="compliance-bar workout" style="width: ${progress.workout}%"></div>
                    </div>
                </div>
            </div>

            <div class="client-actions">
                <button class="action-pill btn-chat-client" data-phone="${client.phone}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    Chat
                </button>
                <button class="action-pill primary btn-edit-client-plan" data-phone="${client.phone}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    Assign Plan
                </button>
            </div>
        `;

        clientListContainer.appendChild(card);
    });

    // Add list action bindings
    document.querySelectorAll('.btn-edit-client-plan').forEach(btn => {
        btn.addEventListener('click', () => {
            const phone = btn.getAttribute('data-phone');
            navigateTo('planEditor', { clientPhone: phone });
        });
    });

    document.querySelectorAll('.btn-chat-client').forEach(btn => {
        btn.addEventListener('click', () => {
            const phone = btn.getAttribute('data-phone');
            navigateTo('chat', { partnerPhone: phone });
        });
    });
}

function setupDashboardListeners() {
    const btnAddClientModal = document.getElementById('btn-add-client-modal');
    const drawerAddClient = document.getElementById('drawer-add-client');
    const btnCloseClientModal = document.getElementById('btn-close-client-modal');
    const btnSaveClient = document.getElementById('btn-save-client');
    const inputClientName = document.getElementById('add-client-name');
    const inputClientPhone = document.getElementById('add-client-phone');

    // Drawer triggers
    btnAddClientModal.addEventListener('click', () => {
        drawerAddClient.classList.add('active');
        inputClientName.focus();
    });

    btnCloseClientModal.addEventListener('click', () => {
        drawerAddClient.classList.remove('active');
        inputClientName.value = '';
        inputClientPhone.value = '';
    });

    btnSaveClient.addEventListener('click', async () => {
        const coach = store.getCurrentUser();
        const name = inputClientName.value.trim();
        const phone = inputClientPhone.value.trim();

        if (!name || !phone) {
            alert("Please input both the client's name and phone number.");
            return;
        }

        try {
            await store.addClient(coach.phone, name, phone);
            drawerAddClient.classList.remove('active');
            inputClientName.value = '';
            inputClientPhone.value = '';
            renderCoachDashboard();
        } catch (e) {
            alert(e.message);
        }
    });

    // Client Navigations
    document.getElementById('nav-client-home').addEventListener('click', () => {
        navigateTo('clientDash');
    });

    document.getElementById('nav-client-chat').addEventListener('click', () => {
        const client = store.getCurrentUser();
        if (client && client.coachPhone) {
            navigateTo('chat', { partnerPhone: client.coachPhone });
        } else {
            alert("No coach associated with your account yet.");
        }
    });
}

// ==================== State Variables for Plan Editor ====================
let activeMealPlans = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: []
};

// ==================== CLIENT DASHBOARD RENDERING ====================
function renderClientDashboard() {
    const client = store.getCurrentUser();
    if (!client) return;

    document.getElementById('client-welcome-name').textContent = `Good Morning ${client.name}`;

    const todayStr = getTodayDateString();
    const plan = store.getPlan(client.phone, todayStr);
    const progress = store.getClientProgressForDate(client.phone, todayStr);

    // Render Checklist texts (or structured ingredients lists)
    renderChecklistItem('breakfast', plan ? plan.breakfast : []);
    renderChecklistItem('lunch', plan ? plan.lunch : []);
    renderChecklistItem('dinner', plan ? plan.dinner : []);
    renderChecklistItem('snacks', plan ? plan.snacks : []);
    renderChecklistItem('workout', plan ? plan.workout : '');

    // Bind checkmark toggle events
    setupChecklistToggles(client.phone, todayStr, plan);

    // Animate progress circle widget
    updateProgressUI(progress.overall);
}

function renderChecklistItem(taskName, descriptionItems) {
    const elementItem = document.getElementById(`client-item-${taskName}`);
    const elementDesc = document.getElementById(`client-desc-${taskName}`);

    if (taskName === 'workout') {
        const text = descriptionItems || '';
        if (text.trim().length > 0) {
            elementItem.style.pointerEvents = 'auto';
            elementItem.style.opacity = '1';
            elementDesc.textContent = text;
            elementDesc.style.fontStyle = 'normal';
            elementDesc.style.color = 'var(--text-secondary)';
        } else {
            elementItem.style.pointerEvents = 'none';
            elementItem.style.opacity = '0.4';
            elementDesc.textContent = "Relax, your coach hasn't assigned anything yet.";
            elementDesc.style.fontStyle = 'italic';
            elementDesc.style.color = 'var(--text-muted)';
        }
        return;
    }

    // For structured food meals
    const foods = descriptionItems || [];
    if (foods.length > 0) {
        elementItem.style.pointerEvents = 'auto';
        elementItem.style.opacity = '1';

        // Format breakfast/lunch details as a list of ingredients
        let kcal = 0;
        let prot = 0;
        const foodLines = foods.map(f => {
            kcal += f.calories;
            prot += f.protein;
            return `✔ ${f.name} — ${f.quantity}g`;
        });

        elementDesc.innerHTML = `
            <div style="margin-top: 4px; display: flex; flex-direction: column; gap: 4px; font-size: 0.85rem;">
                ${foodLines.map(line => `<span style="color: var(--text-secondary);">${line}</span>`).join('')}
            </div>
            <div style="margin-top: 6px; font-size: 0.75rem; color: var(--color-primary); font-weight: 700; text-transform: uppercase;">
                Total: ${kcal} kcal | Protein: ${prot}g
            </div>
        `;
        elementDesc.style.fontStyle = 'normal';
    } else {
        elementItem.style.pointerEvents = 'none';
        elementItem.style.opacity = '0.4';
        elementDesc.textContent = "Relax, your coach hasn't assigned anything yet.";
        elementDesc.style.fontStyle = 'italic';
        elementDesc.style.color = 'var(--text-muted)';
    }
}

function setupChecklistToggles(clientPhone, dateStr, plan) {
    const tasks = ['breakfast', 'lunch', 'dinner', 'snacks', 'workout'];

    tasks.forEach(task => {
        const itemNode = document.getElementById(`client-item-${task}`);

        // Remove old listeners by replacing the node
        const clone = itemNode.cloneNode(true);
        itemNode.parentNode.replaceChild(clone, itemNode);

        // Update classes based on completion state
        const isCompleted = plan && plan.completed && plan.completed[task];
        if (isCompleted) {
            clone.classList.add('checked');
        } else {
            clone.classList.remove('checked');
        }

        // Click handler to toggle adherence
        clone.addEventListener('click', async () => {
            await store.toggleTask(clientPhone, dateStr, task);
            
            // Re-render UI progress metrics
            const progress = store.getClientProgressForDate(clientPhone, dateStr);
            updateProgressUI(progress.overall);

            if (clone.classList.contains('checked')) {
                clone.classList.remove('checked');
            } else {
                clone.classList.add('checked');
            }
        });
    });
}

function updateProgressUI(overallPercentage) {
    const circle = document.getElementById('client-progress-circle');
    const text = document.getElementById('client-progress-text');
    const desc = document.getElementById('progress-adherence-desc');

    text.textContent = `${overallPercentage}%`;

    // Circle math: radius is 40, circumference is 2 * PI * r = 251.2
    const circumference = 251.2;
    const offset = circumference - (overallPercentage / 100) * circumference;
    circle.style.strokeDashoffset = offset;

    // Adherence Subtitle feedback
    if (overallPercentage === 0) {
        desc.textContent = "Let's start your day! 💪";
    } else if (overallPercentage < 50) {
        desc.textContent = "Making progress! 🏃‍♀️";
    } else if (overallPercentage < 100) {
        desc.textContent = "Almost there, finish strong! 🔥";
    } else {
        desc.textContent = "100% complete! Legendary status! 🎉";
    }
}

// ==================== PLAN EDITOR LOGIC ====================
function setupPlanEditor(clientPhone) {
    currentEditingClientPhone = clientPhone;
    const client = store.users[clientPhone];
    document.getElementById('plan-editor-client-name').textContent = `Assign Plan for ${client ? client.name : 'Client'}`;

    const todayStr = getTodayDateString();
    const existingPlan = store.getPlan(clientPhone, todayStr);

    // Populate structured active states
    activeMealPlans = {
        breakfast: existingPlan ? (existingPlan.breakfast || []) : [],
        lunch: existingPlan ? (existingPlan.lunch || []) : [],
        dinner: existingPlan ? (existingPlan.dinner || []) : [],
        snacks: existingPlan ? (existingPlan.snacks || []) : []
    };

    // Populate Workout description
    document.getElementById('plan-workout').value = existingPlan ? (existingPlan.workout || '') : '';

    // Render builders and calculations
    renderAllMealBuilders();
    calculateDailySummary();
}

function renderAllMealBuilders() {
    ['breakfast', 'lunch', 'dinner', 'snacks'].forEach(mealName => {
        renderMealFoods(mealName);
    });
}

function renderMealFoods(mealName) {
    const card = document.querySelector(`.meal-builder-card[data-meal="${mealName}"]`);
    if (!card) return;

    const listContainer = card.querySelector('.added-foods-list');
    listContainer.innerHTML = '';

    const foods = activeMealPlans[mealName] || [];
    let kcalTotal = 0;

    foods.forEach((food, index) => {
        kcalTotal += food.calories;
        const item = document.createElement('div');
        item.className = 'added-food-item';

        item.innerHTML = `
            <div class="added-food-header">
                <span class="added-food-name">${food.name}</span>
                <div class="added-food-qty-container">
                    <input type="number" class="added-food-qty-input" value="${food.quantity}" min="0">
                    <span style="font-size: 0.85rem; color: var(--text-muted);">g</span>
                    <button class="added-food-delete" title="Remove">&times;</button>
                </div>
            </div>
            <div class="added-food-macros">
                <span>Kcal: <span class="added-food-macro-val">${food.calories}</span></span>
                <span>P: <span class="added-food-macro-val">${food.protein}g</span></span>
                <span>C: <span class="added-food-macro-val">${food.carbs}g</span></span>
                <span>F: <span class="added-food-macro-val">${food.fat}g</span></span>
                <span>Fib: <span class="added-food-macro-val">${food.fibre}g</span></span>
            </div>
        `;

        // Bind instant quantity macro recalculation
        const qtyInput = item.querySelector('.added-food-qty-input');
        qtyInput.addEventListener('input', () => {
            recalculateFoodMacros(mealName, index, qtyInput.value);
        });

        // Bind delete action
        const delBtn = item.querySelector('.added-food-delete');
        delBtn.addEventListener('click', () => {
            activeMealPlans[mealName].splice(index, 1);
            renderMealFoods(mealName);
            calculateDailySummary();
        });

        listContainer.appendChild(item);
    });

    card.querySelector('.meal-kcal-badge').textContent = `${kcalTotal} kcal`;
}

function recalculateFoodMacros(mealName, index, newQty) {
    const food = activeMealPlans[mealName][index];
    if (!food) return;

    newQty = parseFloat(newQty) || 0;
    food.quantity = newQty;

    // Fetch original nutrition mappings (per 100g)
    const localCache = JSON.parse(localStorage.getItem('train_with_logic_food_cache') || '{}');
    const base = FOOD_DATABASE[food.foodId] || localCache[food.foodId] || {
        calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0, sugar: 0
    };

    const scale = newQty / 100;
    food.calories = Math.round(base.calories * scale);
    food.protein = parseFloat((base.protein * scale).toFixed(1));
    food.carbs = parseFloat((base.carbs * scale).toFixed(1));
    food.fat = parseFloat((base.fat * scale).toFixed(1));
    food.fibre = parseFloat((base.fibre * scale).toFixed(1));
    food.sugar = parseFloat((base.sugar * scale).toFixed(1));

    // Update individual macro text boxes dynamically without reloading whole list
    const card = document.querySelector(`.meal-builder-card[data-meal="${mealName}"]`);
    if (card) {
        // Recalculate meal total
        const foods = activeMealPlans[mealName] || [];
        let kcalTotal = 0;
        foods.forEach(f => kcalTotal += f.calories);
        card.querySelector('.meal-kcal-badge').textContent = `${kcalTotal} kcal`;

        const itemEl = card.querySelectorAll('.added-food-item')[index];
        if (itemEl) {
            itemEl.querySelector('.added-food-macros').innerHTML = `
                <span>Kcal: <span class="added-food-macro-val">${food.calories}</span></span>
                <span>P: <span class="added-food-macro-val">${food.protein}g</span></span>
                <span>C: <span class="added-food-macro-val">${food.carbs}g</span></span>
                <span>F: <span class="added-food-macro-val">${food.fat}g</span></span>
                <span>Fib: <span class="added-food-macro-val">${food.fibre}g</span></span>
            `;
        }
    }

    calculateDailySummary();
}

function calculateDailySummary() {
    const meals = ['breakfast', 'lunch', 'dinner', 'snacks'];
    const summary = {
        breakfast: { kcal: 0, prot: 0, carb: 0, fat: 0, fib: 0 },
        lunch: { kcal: 0, prot: 0, carb: 0, fat: 0, fib: 0 },
        dinner: { kcal: 0, prot: 0, carb: 0, fat: 0, fib: 0 },
        snacks: { kcal: 0, prot: 0, carb: 0, fat: 0, fib: 0 }
    };

    let totalKcal = 0;
    let totalProt = 0;
    let totalCarb = 0;
    let totalFat = 0;
    let totalFib = 0;

    meals.forEach(meal => {
        const foods = activeMealPlans[meal] || [];
        foods.forEach(food => {
            summary[meal].kcal += food.calories;
            summary[meal].prot += food.protein;
            summary[meal].carb += food.carbs;
            summary[meal].fat += food.fat;
            summary[meal].fib += food.fibre;
        });

        // Parse formatting decimals
        summary[meal].prot = parseFloat(summary[meal].prot.toFixed(1));
        summary[meal].carb = parseFloat(summary[meal].carb.toFixed(1));
        summary[meal].fat = parseFloat(summary[meal].fat.toFixed(1));
        summary[meal].fib = parseFloat(summary[meal].fib.toFixed(1));

        totalKcal += summary[meal].kcal;
        totalProt += summary[meal].prot;
        totalCarb += summary[meal].carb;
        totalFat += summary[meal].fat;
        totalFib += summary[meal].fib;

        const prefix = meal === 'breakfast' ? 'b' : meal === 'lunch' ? 'l' : meal === 'dinner' ? 'd' : 's';
        document.getElementById(`sum-${prefix}-kcal`).textContent = summary[meal].kcal;
        document.getElementById(`sum-${prefix}-prot`).textContent = `${summary[meal].prot}g`;
        document.getElementById(`sum-${prefix}-carb`).textContent = `${summary[meal].carb}g`;
        document.getElementById(`sum-${prefix}-fat`).textContent = `${summary[meal].fat}g`;
        document.getElementById(`sum-${prefix}-fib`).textContent = `${summary[meal].fib}g`;
    });

    document.getElementById('sum-total-kcal').textContent = totalKTotal(totalKcal);
    document.getElementById('sum-total-prot').textContent = `${totalProt.toFixed(1)}g`;
    document.getElementById('sum-total-carb').textContent = `${totalCarb.toFixed(1)}g`;
    document.getElementById('sum-total-fat').textContent = `${totalFat.toFixed(1)}g`;
    document.getElementById('sum-total-fib').textContent = `${totalFib.toFixed(1)}g`;

    function totalKTotal(val) { return val; } // Helper
}

function setupPlanEditorListeners() {
    document.getElementById('btn-back-coach-dash').addEventListener('click', () => {
        navigateTo('coachDash');
    });

    document.getElementById('btn-save-plan').addEventListener('click', async () => {
        if (!currentEditingClientPhone) return;

        const todayStr = getTodayDateString();
        const planData = {
            breakfast: activeMealPlans.breakfast,
            lunch: activeMealPlans.lunch,
            dinner: activeMealPlans.dinner,
            snacks: activeMealPlans.snacks,
            workout: document.getElementById('plan-workout').value
        };

        await store.savePlan(currentEditingClientPhone, todayStr, planData);
        alert("Daily plan saved and sent to client dashboard.");
        navigateTo('coachDash');
    });

    // AI Natural Language Parser action binding
    document.getElementById('btn-ai-parse').addEventListener('click', () => {
        const text = document.getElementById('ai-parse-input').value.trim();
        const mealSelect = document.getElementById('ai-parse-meal-select').value;
        if (!text) {
            alert("Please type a meal description first.");
            return;
        }

        const parsedFoods = parseMealText(text);
        if (parsedFoods.length > 0) {
            activeMealPlans[mealSelect] = activeMealPlans[mealSelect].concat(parsedFoods);
            document.getElementById('ai-parse-input').value = '';
            renderMealFoods(mealSelect);
            calculateDailySummary();
        } else {
            alert("Could not parse any foods. Try typing like '150g chicken breast'.");
        }
    });

    // Autocomplete events binding
    const mealCards = document.querySelectorAll('.meal-builder-card');
    mealCards.forEach(card => {
        const mealName = card.getAttribute('data-meal');
        const searchInput = card.querySelector('.food-search-input');
        const dropdown = card.querySelector('.autocomplete-dropdown');
        let activeIndex = -1;
        let currentSuggestions = [];

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!card.contains(e.target)) {
                dropdown.style.display = 'none';
            }
        });

        searchInput.addEventListener('focus', () => {
            if (searchInput.value.trim().length > 0) {
                showSuggestions();
            }
        });

        searchInput.addEventListener('input', () => {
            showSuggestions();
        });

        // Keyboard bindings
        searchInput.addEventListener('keydown', (e) => {
            const items = dropdown.querySelectorAll('.autocomplete-item');
            if (dropdown.style.display === 'none' || items.length === 0) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                activeIndex = (activeIndex + 1) % items.length;
                highlightItem(items);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                activeIndex = (activeIndex - 1 + items.length) % items.length;
                highlightItem(items);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (activeIndex >= 0 && activeIndex < items.length) {
                    selectFoodItem(currentSuggestions[activeIndex]);
                } else if (items.length > 0) {
                    selectFoodItem(currentSuggestions[0]);
                }
            } else if (e.key === 'Escape') {
                dropdown.style.display = 'none';
                searchInput.blur();
            }
        });

        function showSuggestions() {
            const query = searchInput.value;
            currentSuggestions = store.searchFoods(query);
            activeIndex = -1;

            if (currentSuggestions.length > 0) {
                dropdown.innerHTML = currentSuggestions.map((food, idx) => `
                    <div class="autocomplete-item" data-id="${food.foodId}">
                        <span class="autocomplete-item-name">${food.name}</span>
                        <span class="autocomplete-item-meta">${food.calories} kcal (100g) | P: ${food.protein}g</span>
                    </div>
                `).join('');
                dropdown.style.display = 'block';

                dropdown.querySelectorAll('.autocomplete-item').forEach((item, idx) => {
                    item.addEventListener('click', (e) => {
                        e.stopPropagation();
                        selectFoodItem(currentSuggestions[idx]);
                    });
                });
            } else {
                dropdown.style.display = 'none';
            }
        }

        function highlightItem(items) {
            items.forEach((item, idx) => {
                if (idx === activeIndex) {
                    item.classList.add('active');
                    item.scrollIntoView({ block: 'nearest' });
                } else {
                    item.classList.remove('active');
                }
            });
        }

        function selectFoodItem(food) {
            const foodItem = {
                foodId: food.foodId,
                name: food.name,
                quantity: 100,
                unit: 'g',
                calories: food.calories,
                protein: food.protein,
                carbs: food.carbs,
                fat: food.fat,
                fibre: food.fibre,
                sugar: food.sugar
            };

            activeMealPlans[mealName].push(foodItem);
            searchInput.value = '';
            dropdown.style.display = 'none';
            renderMealFoods(mealName);
            calculateDailySummary();
        }
    });
}

// ==================== CHAT LOGIC ====================
function setupChat(partnerPhone) {
    currentChatPartnerPhone = partnerPhone;
    const partner = store.users[partnerPhone];
    const currentUser = store.getCurrentUser();
    
    document.getElementById('chat-partner-name').textContent = partner ? partner.name : 'Chat';
    
    // Status text (Client sees if Coach is online, and Coach sees client)
    const statusTextNode = document.getElementById('chat-partner-status');
    statusTextNode.style.color = 'var(--color-success)';
    statusTextNode.innerHTML = '<span style="width: 6px; height: 6px; border-radius: 50%; background-color: currentColor;"></span>Online';

    renderChatMessages();

    // Listen for live incoming messages in this specific thread
    if (unsubscribeChat) unsubscribeChat();
    unsubscribeChat = store.subscribeToChat((msg) => {
        if ((msg.senderPhone === currentUser.phone && msg.receiverPhone === partnerPhone) ||
            (msg.senderPhone === partnerPhone && msg.receiverPhone === currentUser.phone)) {
            appendSingleMessageBubble(msg);
            scrollChatToBottom();
        }
    });
}

function renderChatMessages() {
    const currentUser = store.getCurrentUser();
    const messageLog = document.getElementById('chat-message-log');
    messageLog.innerHTML = '';

    const messages = store.getChatMessages(currentUser.phone, currentChatPartnerPhone);
    
    if (messages.length === 0) {
        messageLog.innerHTML = `
            <div style="text-align: center; margin: auto; padding: 20px; color: var(--text-muted);">
                <p style="font-size: 1.8rem; margin-bottom: 6px;">💬</p>
                <p style="font-size: 0.85rem;">Start the conversation with text or emojis.</p>
            </div>
        `;
        return;
    }

    messages.forEach(msg => {
        appendSingleMessageBubble(msg);
    });

    scrollChatToBottom();
}

function appendSingleMessageBubble(msg) {
    const currentUser = store.getCurrentUser();
    const messageLog = document.getElementById('chat-message-log');
    
    // Remove empty placeholder if it exists
    if (messageLog.querySelector('[style*="margin: auto"]')) {
        messageLog.innerHTML = '';
    }

    const isSentByMe = msg.senderPhone === currentUser.phone;
    const wrapper = document.createElement('div');
    wrapper.className = `chat-bubble-wrapper ${isSentByMe ? 'sent' : 'received'}`;

    // Format short time
    const timeStr = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    wrapper.innerHTML = `
        <div class="chat-bubble">
            ${msg.content}
        </div>
        <div class="chat-time">${timeStr}</div>
    `;

    messageLog.appendChild(wrapper);
}

function scrollChatToBottom() {
    const messageLog = document.getElementById('chat-message-log');
    setTimeout(() => {
        messageLog.scrollTop = messageLog.scrollHeight;
    }, 50);
}

function setupChatListeners() {
    const inputMsg = document.getElementById('chat-input');
    const btnSend = document.getElementById('btn-send-message');
    const btnEmoji = document.getElementById('btn-emoji-trigger');
    const emojiPopover = document.getElementById('emoji-popover');
    
    // Back navigation based on role
    document.getElementById('btn-back-chat').addEventListener('click', () => {
        const user = store.getCurrentUser();
        if (user.role === 'coach') {
            navigateTo('coachDash');
        } else {
            navigateTo('clientDash');
        }
        
        // Clean subscription
        if (unsubscribeChat) {
            unsubscribeChat();
            unsubscribeChat = null;
        }
    });

    // Send click
    btnSend.addEventListener('click', handleSendChatMsg);

    // Send enter key
    inputMsg.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSendChatMsg();
        }
    });

    // Toggle Emoji Grid popover
    btnEmoji.addEventListener('click', (e) => {
        e.stopPropagation();
        emojiPopover.classList.toggle('active');
    });

    // Insert Emoji into input on click
    document.querySelectorAll('.emoji-item').forEach(item => {
        item.addEventListener('click', () => {
            inputMsg.value += item.textContent;
            inputMsg.focus();
            emojiPopover.classList.remove('active');
        });
    });

    // Close emoji panel clicking outside
    document.addEventListener('click', () => {
        emojiPopover.classList.remove('active');
    });
    emojiPopover.addEventListener('click', (e) => e.stopPropagation());
}

async function handleSendChatMsg() {
    const inputMsg = document.getElementById('chat-input');
    const text = inputMsg.value;
    if (!text.trim() || !currentChatPartnerPhone) return;

    const currentUser = store.getCurrentUser();
    await store.sendMessage(currentUser.phone, currentChatPartnerPhone, text);
    inputMsg.value = '';
    inputMsg.focus();
}

// ==================== CONFIG SETTINGS (FIREBASE) LOGIC ====================
function setupSettingsListeners() {
    const drawerSettings = document.getElementById('drawer-settings');
    const btnSaveSettings = document.getElementById('btn-save-settings');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    
    const configApiKey = document.getElementById('config-api-key');
    const configProjectId = document.getElementById('config-project-id');
    const badge = document.getElementById('settings-mode-badge');

    const openDrawer = () => {
        // Pre-populate configs if any
        configApiKey.value = store.firebaseConfig ? store.firebaseConfig.apiKey : '';
        configProjectId.value = store.firebaseConfig ? store.firebaseConfig.projectId : '';
        
        const isLive = isFirebaseConfigured(store.firebaseConfig);
        badge.className = `mode-badge ${isLive ? 'firebase' : 'mock'}`;
        badge.textContent = isLive ? 'Live Firebase' : 'Mock Demo Mode';

        drawerSettings.classList.add('active');
    };

    const closeDrawer = () => {
        drawerSettings.classList.remove('active');
    };

    // Bind settings gear buttons
    document.getElementById('btn-coach-settings').addEventListener('click', openDrawer);
    document.getElementById('btn-client-settings').addEventListener('click', openDrawer);
    
    btnCloseSettings.addEventListener('click', closeDrawer);

    btnSaveSettings.addEventListener('click', async () => {
        const key = configApiKey.value.trim();
        const proj = configProjectId.value.trim();

        if (key && proj) {
            const config = {
                apiKey: key,
                projectId: proj
            };
            await store.updateFirebaseConfig(config);
            alert("Firebase config saved successfully! App running in Live Firebase mode.");
        } else {
            await store.updateFirebaseConfig(null);
            alert("Config cleared! Reverting back to local Demo Mock Mode.");
        }

        closeDrawer();
        
        // Refresh active dashboard
        if (activeView === 'coachDash') {
            renderCoachDashboard();
        } else if (activeView === 'clientDash') {
            renderClientDashboard();
        }
    });
}
