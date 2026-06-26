// store.js - Unified State Management for Train with Logic MVP

export function getTodayDateString() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

const DEFAULT_MOCK_KEYS = {
    COACH_PHONE: '+1234567890',
    CLIENT_PHONE: '+1987654321',
};

// Fitness Food Database: macro metrics normalized per 100g
export const FOOD_DATABASE = {
    "oats": { name: "Oats", calories: 389, protein: 16.9, carbs: 66.3, fat: 6.9, fibre: 10.6, sugar: 0 },
    "rice": { name: "White Rice", calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fibre: 0.4, sugar: 0 },
    "white rice": { name: "White Rice", calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fibre: 0.4, sugar: 0 },
    "brown rice": { name: "Brown Rice", calories: 111, protein: 2.6, carbs: 23, fat: 0.9, fibre: 1.8, sugar: 0.2 },
    "red rice": { name: "Red Rice", calories: 110, protein: 2.5, carbs: 22, fat: 0.8, fibre: 2.0, sugar: 0.1 },
    "rice flour": { name: "Rice Flour", calories: 366, protein: 6, carbs: 80, fat: 1.4, fibre: 2.4, sugar: 0.1 },
    "ragi": { name: "Ragi (Finger Millet)", calories: 328, protein: 7.3, carbs: 72, fat: 1.3, fibre: 11.5, sugar: 0.6 },
    "rajma": { name: "Rajma (Red Kidney Beans)", calories: 333, protein: 24, carbs: 60, fat: 0.8, fibre: 15.2, sugar: 2.1 },
    "chicken breast": { name: "Chicken Breast", calories: 165, protein: 31, carbs: 0, fat: 3.6, fibre: 0, sugar: 0 },
    "chicken curry": { name: "Chicken Curry", calories: 190, protein: 18, carbs: 4.5, fat: 11, fibre: 1.2, sugar: 1.5 },
    "chicken thigh": { name: "Chicken Thigh", calories: 209, protein: 26, carbs: 0, fat: 10.9, fibre: 0, sugar: 0 },
    "broccoli": { name: "Broccoli", calories: 34, protein: 2.8, carbs: 7, fat: 0.3, fibre: 2.6, sugar: 1.7 },
    "banana": { name: "Banana", calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3, fibre: 2.6, sugar: 12.2 },
    "peanut butter": { name: "Peanut Butter", calories: 588, protein: 25, carbs: 20, fat: 50, fibre: 6, sugar: 9 },
    "whey protein": { name: "Whey Protein Powder", calories: 380, protein: 80, carbs: 6, fat: 3, fibre: 0, sugar: 2 },
    "egg": { name: "Whole Egg", calories: 143, protein: 12.6, carbs: 0.7, fat: 9.5, fibre: 0, sugar: 0.4 },
    "eggs": { name: "Whole Eggs", calories: 143, protein: 12.6, carbs: 0.7, fat: 9.5, fibre: 0, sugar: 0.4 },
    "whole wheat bread": { name: "Whole Wheat Bread", calories: 247, protein: 13, carbs: 41, fat: 3.4, fibre: 7, sugar: 6 },
    "toast": { name: "Whole Wheat Toast", calories: 247, protein: 13, carbs: 41, fat: 3.4, fibre: 7, sugar: 6 },
    "mixed salad": { name: "Mixed Salad", calories: 15, protein: 0.9, carbs: 2.9, fat: 0.1, fibre: 1.2, sugar: 1.1 },
    "salad": { name: "Mixed Salad", calories: 15, protein: 0.9, carbs: 2.9, fat: 0.1, fibre: 1.2, sugar: 1.1 },
    "salmon": { name: "Salmon", calories: 208, protein: 20, carbs: 0, fat: 13, fibre: 0, sugar: 0 },
    "sweet potato": { name: "Sweet Potato", calories: 86, protein: 1.6, carbs: 20, fat: 0.1, fibre: 3, sugar: 4.2 },
    "spinach": { name: "Spinach", calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fibre: 2.2, sugar: 0.4 },
    "almonds": { name: "Almonds", calories: 579, protein: 21, carbs: 22, fat: 49, fibre: 12, sugar: 4.3 }
};

// Portion conversions for natural text parsing (default weights in grams)
export const DEFAULT_PORTIONS = {
    "chicken breast": 150,
    "chicken curry": 200,
    "chicken thigh": 150,
    "white rice": 200,
    "rice": 200,
    "brown rice": 200,
    "red rice": 200,
    "rice flour": 50,
    "broccoli": 100,
    "banana": 120,
    "egg": 100,
    "eggs": 150,
    "toast": 50,
    "whole wheat bread": 50,
    "mixed salad": 100,
    "salad": 100,
    "salmon": 150,
    "sweet potato": 150,
    "spinach": 100,
    "almonds": 30,
    "peanut butter": 16, // approx 1 tbsp
    "whey protein": 30,   // approx 1 scoop
    "ragi": 50,
    "rajma": 100,
    "oats": 50
};

// AI Natural Language Parser: parses statements like "150g chicken breast and 200g white rice"
export function parseMealText(text) {
    if (!text || typeof text !== 'string') return [];

    const parts = text.split(/,|\n|and|with|\+/i).map(p => p.trim()).filter(p => p.length > 0);
    const addedFoods = [];

    parts.forEach(part => {
        // Extract number and possible unit
        const numMatch = part.match(/(\d+(?:\.\d+)?)\s*(g|ml|grams|gram|scoop|scoops|tbsp|tsp|cups|cup|slices|slice|pcs|pc)?/i);
        let quantity = null;
        let unit = 'g';
        let cleanPart = part;

        if (numMatch) {
            quantity = parseFloat(numMatch[1]);
            if (numMatch[2]) {
                unit = numMatch[2].toLowerCase();
            }
            cleanPart = part.replace(numMatch[0], '').trim();
        }

        // Clean query terms
        const query = cleanPart.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
        if (!query) return;

        // Substring matching on database keys
        let bestMatchKey = null;
        let bestMatch = null;

        for (const key in FOOD_DATABASE) {
            if (query === key || key.includes(query) || query.includes(key)) {
                bestMatchKey = key;
                bestMatch = FOOD_DATABASE[key];
                break;
            }
        }

        if (bestMatch) {
            let grams = 100;
            if (quantity !== null) {
                if (unit.startsWith('scoop')) {
                    grams = quantity * 30;
                } else if (unit.startsWith('tbsp')) {
                    grams = quantity * 16;
                } else if (unit.startsWith('slice')) {
                    grams = quantity * 25;
                } else if (unit === 'cups' || unit === 'cup') {
                    grams = quantity * 200;
                } else {
                    grams = quantity;
                }
            } else {
                grams = DEFAULT_PORTIONS[bestMatchKey] || 100;
            }

            const scale = grams / 100;
            addedFoods.push({
                foodId: bestMatchKey,
                name: bestMatch.name,
                quantity: Math.round(grams),
                unit: 'g',
                calories: Math.round(bestMatch.calories * scale),
                protein: parseFloat((bestMatch.protein * scale).toFixed(1)),
                carbs: parseFloat((bestMatch.carbs * scale).toFixed(1)),
                fat: parseFloat((bestMatch.fat * scale).toFixed(1)),
                fibre: parseFloat((bestMatch.fibre * scale).toFixed(1)),
                sugar: parseFloat((bestMatch.sugar * scale).toFixed(1))
            });
        } else {
            // Unknown food -> Custom entry
            addedFoods.push({
                foodId: "custom_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
                name: cleanPart.charAt(0).toUpperCase() + cleanPart.slice(1),
                quantity: quantity !== null ? Math.round(quantity) : 100,
                unit: 'g',
                calories: 0,
                protein: 0,
                carbs: 0,
                fat: 0,
                fibre: 0,
                sugar: 0
            });
        }
    });

    return addedFoods;
}

class DataStore {
    constructor() {
        this.listeners = [];
        this.chatListeners = [];
        this.loadState();

        if (this.isNewStore) {
            this.seedDemoData();
        }

        // Migrate text columns to structured columns for upgraded DB schema compatibility
        this.migrateLegacyPlans();
    }

    loadState() {
        const saved = localStorage.getItem('train_with_logic_state');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                this.users = parsed.users || {};
                this.plans = parsed.plans || {};
                this.chats = parsed.chats || [];
                this.firebaseConfig = parsed.firebaseConfig || null;
                this.useFirebase = parsed.useFirebase || false;
                this.currentUser = parsed.currentUser || null;
                this.isNewStore = false;
            } catch (e) {
                console.error("Error parsing local storage state, rebuilding...", e);
                this.resetToDefaults();
            }
        } else {
            this.resetToDefaults();
        }
    }

    resetToDefaults() {
        this.users = {};
        this.plans = {};
        this.chats = [];
        this.firebaseConfig = null;
        this.useFirebase = false;
        this.currentUser = null;
        this.isNewStore = true;
    }

    saveState() {
        const stateToSave = {
            users: this.users,
            plans: this.plans,
            chats: this.chats,
            firebaseConfig: this.firebaseConfig,
            useFirebase: this.useFirebase,
            currentUser: this.currentUser
        };
        localStorage.setItem('train_with_logic_state', JSON.stringify(stateToSave));
        this.notifyListeners();
    }

    seedDemoData() {
        const todayStr = getTodayDateString();

        // 1. Create Coach Logan
        this.users[DEFAULT_MOCK_KEYS.COACH_PHONE] = {
            phone: DEFAULT_MOCK_KEYS.COACH_PHONE,
            name: "Coach Logan",
            role: "coach",
            joinedAt: Date.now()
        };

        // 2. Create Client Alisha
        this.users[DEFAULT_MOCK_KEYS.CLIENT_PHONE] = {
            phone: DEFAULT_MOCK_KEYS.CLIENT_PHONE,
            name: "Alisha",
            role: "client",
            coachPhone: DEFAULT_MOCK_KEYS.COACH_PHONE,
            joinedAt: Date.now()
        };

        // 3. Create Alisha's Diet and Workout Plan for today (preloaded structured list)
        this.plans[`${DEFAULT_MOCK_KEYS.CLIENT_PHONE}_${todayStr}`] = {
            clientPhone: DEFAULT_MOCK_KEYS.CLIENT_PHONE,
            date: todayStr,
            breakfast: [
                { foodId: "oats", name: "Oats", quantity: 100, unit: "g", calories: 389, protein: 16.9, carbs: 66.3, fat: 6.9, fibre: 10.6, sugar: 0 },
                { foodId: "banana", name: "Banana", quantity: 120, unit: "g", calories: 107, protein: 1.3, carbs: 27.4, fat: 0.4, fibre: 3.1, sugar: 14.6 }
            ],
            lunch: [
                { foodId: "chicken breast", name: "Chicken Breast", quantity: 150, unit: "g", calories: 248, protein: 46.5, carbs: 0, fat: 5.4, fibre: 0, sugar: 0 },
                { foodId: "rice", name: "White Rice", quantity: 200, unit: "g", calories: 260, protein: 5.4, carbs: 56, fat: 0.6, fibre: 0.8, sugar: 0 }
            ],
            dinner: [
                { foodId: "salmon", name: "Salmon", quantity: 150, unit: "g", calories: 312, protein: 30, carbs: 0, fat: 19.5, fibre: 0, sugar: 0 },
                { foodId: "mixed salad", name: "Mixed Salad", quantity: 100, unit: "g", calories: 15, protein: 0.9, carbs: 2.9, fat: 0.1, fibre: 1.2, sugar: 1.1 }
            ],
            snacks: [],
            workout: "Leg Day: Squats 4x8, Romanian Deadlifts 3x10, Lying Leg Curls 3x12, Calf Raises 4x15",
            completed: {
                breakfast: true,
                lunch: true,
                dinner: true,
                workout: false // 3 out of 4 meals/workouts checked = 75% progress
            }
        };

        // 4. Create some chat history between Coach Logan and Alisha
        const coachPhone = DEFAULT_MOCK_KEYS.COACH_PHONE;
        const clientPhone = DEFAULT_MOCK_KEYS.CLIENT_PHONE;
        const baseTime = Date.now() - (60 * 60 * 1000); // 1 hour ago

        this.chats.push({
            senderPhone: coachPhone,
            receiverPhone: clientPhone,
            content: "Hey Alisha! How did leg day feel today?",
            timestamp: baseTime
        });

        this.chats.push({
            senderPhone: clientPhone,
            receiverPhone: coachPhone,
            content: "Tiring! But got all my reps done. Checklist is updated.",
            timestamp: baseTime + (5 * 60 * 1000)
        });

        this.chats.push({
            senderPhone: coachPhone,
            receiverPhone: clientPhone,
            content: "Awesome, keep it up! 👍 Today's diet adherence is looking solid too.",
            timestamp: baseTime + (10 * 60 * 1000)
        });

        this.saveState();
    }

    migrateLegacyPlans() {
        let updated = false;
        for (const planKey in this.plans) {
            const plan = this.plans[planKey];
            if (!plan) continue;

            ['breakfast', 'lunch', 'dinner', 'snacks'].forEach(mealName => {
                if (plan[mealName] && typeof plan[mealName] === 'string') {
                    // Convert old plaintext strings into structured lists
                    plan[mealName] = parseMealText(plan[mealName]);
                    updated = true;
                } else if (!plan[mealName]) {
                    plan[mealName] = [];
                    updated = true;
                }
            });
        }
        if (updated) {
            this.saveState();
        }
    }

    // FOOD ENGINE Autocomplete Search
    searchFoods(query) {
        const q = query.toLowerCase().trim();
        if (!q) return [];
        
        const matches = [];
        const localCache = JSON.parse(localStorage.getItem('train_with_logic_food_cache') || '{}');
        
        // Merge default catalog and fetch cache
        const allFoods = { ...FOOD_DATABASE, ...localCache };

        for (const key in allFoods) {
            if (key.includes(q) || allFoods[key].name.toLowerCase().includes(q)) {
                matches.push({ foodId: key, ...allFoods[key] });
            }
        }

        // Sort results: prefix match gets priority rank
        matches.sort((a, b) => {
            const aName = a.name.toLowerCase();
            const bName = b.name.toLowerCase();
            const aIndex = aName.indexOf(q);
            const bIndex = bName.indexOf(q);
            if (aIndex !== bIndex) {
                return aIndex - bIndex; 
            }
            return aName.localeCompare(bName);
        });

        return matches.slice(0, 8); // top 8 selections
    }

    // Open Food Facts API fetch with local cache backup
    async fetchExternalFood(foodName) {
        const key = foodName.toLowerCase().trim();
        if (!key) return null;

        const localCache = JSON.parse(localStorage.getItem('train_with_logic_food_cache') || '{}');
        if (localCache[key]) {
            return { foodId: key, ...localCache[key] };
        }

        try {
            // Open Food Facts Search API query
            const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(foodName)}&search_simple=1&action=process&json=1&page_size=3`;
            const res = await fetch(url);
            const data = await res.json();
            
            if (data.products && data.products.length > 0) {
                const prod = data.products[0];
                const nuts = prod.nutriments || {};
                
                // Parse and normalize metrics to 100g serving weights
                const foodData = {
                    name: prod.product_name || foodName,
                    calories: Math.round(nuts['energy-kcal_100g'] || (nuts['energy_100g'] ? nuts['energy_100g'] / 4.184 : 0)),
                    protein: parseFloat((nuts['proteins_100g'] || 0).toFixed(1)),
                    carbs: parseFloat((nuts['carbohydrates_100g'] || 0).toFixed(1)),
                    fat: parseFloat((nuts['fat_100g'] || 0).toFixed(1)),
                    fibre: parseFloat((nuts['fiber_100g'] || 0).toFixed(1)),
                    sugar: parseFloat((nuts['sugars_100g'] || 0).toFixed(1))
                };

                // Cache in localStorage
                localCache[key] = foodData;
                localStorage.setItem('train_with_logic_food_cache', JSON.stringify(localCache));
                return { foodId: key, ...foodData };
            }
        } catch (e) {
            console.error("Open Food Facts fetch failed", e);
        }

        return null;
    }

    // AUTH API
    async login(phone, otp) {
        if (!/^\d{6}$/.test(otp)) {
            throw new Error("Invalid OTP format. Must be 6 digits.");
        }

        let user = this.users[phone];
        if (user) {
            this.currentUser = user;
            this.saveState();
            return { user, isNewUser: false };
        } else {
            return { phone, isNewUser: true };
        }
    }

    async registerUser(phone, name, role) {
        if (!name || name.trim().length === 0) {
            throw new Error("Name is required");
        }
        if (role !== 'coach' && role !== 'client') {
            throw new Error("Invalid role");
        }

        const newUser = {
            phone,
            name: name.trim(),
            role,
            joinedAt: Date.now()
        };

        if (role === 'client') {
            newUser.coachPhone = DEFAULT_MOCK_KEYS.COACH_PHONE;
        }

        this.users[phone] = newUser;
        this.currentUser = newUser;
        this.saveState();
        return newUser;
    }

    logout() {
        this.currentUser = null;
        this.saveState();
    }

    getCurrentUser() {
        return this.currentUser;
    }

    // CLIENT LIST & COMPLIANCE MATH
    getClientsForCoach(coachPhone) {
        return Object.values(this.users).filter(u => u.role === 'client' && u.coachPhone === coachPhone);
    }

    getClientProgressForDate(clientPhone, dateStr) {
        const planKey = `${clientPhone}_${dateStr}`;
        const plan = this.plans[planKey];

        if (!plan) {
            return { diet: 0, workout: 0, overall: 0, hasPlan: false };
        }

        const completed = plan.completed || {};

        // Diet totals check: Breakfast, Lunch, Dinner, Snacks.
        // If a meal is empty, we don't count it towards adherence calculations to keep checkoffs fair.
        const mealsToCheck = [];
        ['breakfast', 'lunch', 'dinner', 'snacks'].forEach(meal => {
            if (plan[meal] && plan[meal].length > 0) {
                mealsToCheck.push(meal);
            }
        });

        let dietPercentage = 0;
        if (mealsToCheck.length > 0) {
            const completedDiet = mealsToCheck.filter(meal => completed[meal]).length;
            dietPercentage = Math.round((completedDiet / mealsToCheck.length) * 100);
        } else {
            // If no diet plan is assigned yet, completion is 0
            dietPercentage = 0;
        }

        // Workout check
        const workoutPercentage = (plan.workout && plan.workout.trim().length > 0) ? (completed.workout ? 100 : 0) : null;

        // Overall progress computation
        let totalItems = mealsToCheck.length;
        let checkedItems = mealsToCheck.filter(meal => completed[meal]).length;

        if (workoutPercentage !== null) {
            totalItems += 1;
            if (completed.workout) checkedItems += 1;
        }

        const overallPercentage = totalItems > 0 ? Math.round((checkedItems / totalItems) * 100) : 0;

        return {
            diet: dietPercentage,
            workout: workoutPercentage !== null ? workoutPercentage : 0,
            overall: overallPercentage,
            hasPlan: (mealsToCheck.length > 0 || (plan.workout && plan.workout.trim().length > 0))
        };
    }

    // PLAN CREATION API
    async savePlan(clientPhone, dateStr, planData) {
        const planKey = `${clientPhone}_${dateStr}`;

        const existingPlan = this.plans[planKey];
        const completed = existingPlan ? existingPlan.completed : {
            breakfast: false,
            lunch: false,
            dinner: false,
            snacks: false,
            workout: false
        };

        this.plans[planKey] = {
            clientPhone,
            date: dateStr,
            breakfast: planData.breakfast || [],
            lunch: planData.lunch || [],
            dinner: planData.dinner || [],
            snacks: planData.snacks || [],
            workout: planData.workout || "",
            completed
        };

        this.saveState();
    }

    getPlan(clientPhone, dateStr) {
        const planKey = `${clientPhone}_${dateStr}`;
        return this.plans[planKey] || null;
    }

    // CHECKLIST TOGGLE API
    async toggleTask(clientPhone, dateStr, taskName) {
        const planKey = `${clientPhone}_${dateStr}`;
        const plan = this.plans[planKey];
        if (!plan) return;

        if (!plan.completed) {
            plan.completed = {
                breakfast: false,
                lunch: false,
                dinner: false,
                snacks: false,
                workout: false
            };
        }

        plan.completed[taskName] = !plan.completed[taskName];
        this.saveState();
    }

    // CHAT API
    getChatMessages(userPhoneA, userPhoneB) {
        return this.chats.filter(msg =>
            (msg.senderPhone === userPhoneA && msg.receiverPhone === userPhoneB) ||
            (msg.senderPhone === userPhoneB && msg.receiverPhone === userPhoneA)
        ).sort((a, b) => a.timestamp - b.timestamp);
    }

    async sendMessage(senderPhone, receiverPhone, content) {
        if (!content || content.trim().length === 0) return;

        const newMsg = {
            senderPhone,
            receiverPhone,
            content: content.trim(),
            timestamp: Date.now()
        };

        this.chats.push(newMsg);
        this.saveState();

        this.chatListeners.forEach(listener => listener(newMsg));
    }

    // ADD CLIENT BY COACH
    async addClient(coachPhone, name, phone) {
        if (!name || name.trim().length === 0) throw new Error("Client name required");
        if (!phone || phone.trim().length === 0) throw new Error("Client phone required");

        if (this.users[phone]) {
            this.users[phone].coachPhone = coachPhone;
        } else {
            this.users[phone] = {
                phone,
                name: name.trim(),
                role: 'client',
                coachPhone,
                joinedAt: Date.now()
            };
        }

        this.saveState();
    }

    // FIREBASE ADAPTER STUBS
    async updateFirebaseConfig(config) {
        this.firebaseConfig = config;
        this.useFirebase = !!config;
        this.saveState();
    }

    // Subscription patterns
    subscribe(callback) {
        this.listeners.push(callback);
        return () => {
            this.listeners = this.listeners.filter(l => l !== callback);
        };
    }

    subscribeToChat(callback) {
        this.chatListeners.push(callback);
        return () => {
            this.chatListeners = this.chatListeners.filter(l => l !== callback);
        };
    }

    notifyListeners() {
        this.listeners.forEach(listener => listener());
    }
}

export const store = new DataStore();
window.store = store;
