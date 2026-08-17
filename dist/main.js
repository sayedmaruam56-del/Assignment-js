import { mealAPI } from './api/mealdb.js';
import { productAPI } from './api/productApi.js';
import { appState } from './state/appState.js';
import { createMealCard, createCategoryCard, createProductCard, createLoggedItem } from './ui/components.js';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const swal = () => window.Swal;
const elements = {
    loading: $('#app-loading-overlay'), sidebar: $('#sidebar'), overlay: $('#sidebar-overlay'), categoriesGrid: $('#categories-grid'), recipesGrid: $('#recipes-grid'), recipesCount: $('#recipes-count'), searchInput: $('#search-input'), cuisineList: $('#search-filters-section .overflow-x-auto'), mealDetails: $('#meal-details'), productsSection: $('#products-section'), foodlogSection: $('#foodlog-section'), productsGrid: $('#products-grid'), productsCount: $('#products-count'), productSearch: $('#product-search-input'), barcode: $('#barcode-input'), searchProduct: $('#search-product-btn'), lookupBarcode: $('#lookup-barcode-btn'), productCategories: $('#product-categories'), foodlogDate: $('#foodlog-date'), loggedItemsList: $('#logged-items-list'), clearFoodlog: $('#clear-foodlog'), weeklyChart: $('#weekly-chart')
};
const mealSections = [$('#search-filters-section'), $('#meal-categories-section'), $('#all-recipes-section')];
const nutritionTargets = { calories: 2000, protein: 50, carbs: 250, fat: 65 };
class FoodLogManager {
    constructor(key = 'nutriplan_food_log') {
        this.key = key;
        this.items = this.read();
    }
    read() { try {
        const data = JSON.parse(localStorage.getItem(this.key) || '[]');
        return Array.isArray(data) ? data : [];
    }
    catch {
        return [];
    } }
    save() { localStorage.setItem(this.key, JSON.stringify(this.items)); appState.foodLog = [...this.items]; }
    add(item) {
        const now = new Date();
        const entry = { ...item, id: item.id || `${item.type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, date: item.date || now.toISOString(), dateLabel: item.dateLabel || now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) };
        this.items.push(entry);
        this.save();
        return entry;
    }
    clearToday() { const today = new Date().toDateString(); this.items = this.items.filter(item => new Date(item.date).toDateString() !== today); this.save(); }
    remove(id) { this.items = this.items.filter(item => String(item.id) !== String(id)); this.save(); }
    today() { const today = new Date().toDateString(); return this.items.filter(item => new Date(item.date).toDateString() === today); }
    totals(items = this.today()) { return items.reduce((t, item) => ({ calories: t.calories + Number(item.calories || 0), protein: t.protein + Number(item.protein || 0), carbs: t.carbs + Number(item.carbs || 0), fat: t.fat + Number(item.fat || 0) }), { calories: 0, protein: 0, carbs: 0, fat: 0 }); }
}
const foodLog = new FoodLogManager();
appState.foodLog = [...foodLog.items];
function showLoading(show = true) { elements.loading?.classList.toggle('hidden', !show); }
function wait(ms = 650) { return new Promise(resolve => setTimeout(resolve, ms)); }
async function runWithLoading(task, minimum = 650) { const started = Date.now(); showLoading(true); try {
    return await task();
}
finally {
    const remaining = Math.max(0, minimum - (Date.now() - started));
    if (remaining)
        await wait(remaining);
    showLoading(false);
} }
function alertMessage(title, text = '', icon = 'info') { const S = swal(); if (S)
    return S.fire({ title, text, icon, confirmButtonColor: '#059669' }); alert(`${title}${text ? `\n${text}` : ''}`); }
function escapeHTML(value = '') { return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;'); }
function setHeader(title, subtitle) { const h = $('#header h1'), p = $('#header p'); if (h)
    h.textContent = title; if (p)
    p.textContent = subtitle; }
function setActiveNav(page) { $$('.nav-link').forEach(link => { const text = link.textContent?.trim().toLowerCase() || ''; const active = (page === 'meals' && text.includes('meals')) || (page === 'products' && text.includes('product')) || (page === 'foodlog' && text.includes('food log')); link.classList.toggle('bg-emerald-50', active); link.classList.toggle('text-emerald-700', active); link.classList.toggle('text-gray-600', !active); link.classList.toggle('font-semibold', active); link.classList.toggle('font-medium', !active); }); }
function setRoute(route, replace = false) {
    const hashRoute = `#${route}`;
    if (replace) {
        location.replace(hashRoute);
    }
    else {
        location.hash = hashRoute;
    }
}
function hideAllViews() { mealSections.forEach(s => s?.classList.add('hidden')); elements.mealDetails?.classList.add('hidden'); elements.productsSection?.classList.add('hidden'); elements.foodlogSection?.classList.add('hidden'); }
async function navigate(page, options = {}) { const { push = true, mealId = null } = options; if (push) {
    setRoute(mealId ? `/meal/${mealId}` : `/${page === 'products' ? 'products' : page === 'foodlog' ? 'foodlog' : 'home'}`);
} appState.currentPage = page; hideAllViews(); setActiveNav(page); if (page === 'meals') {
    mealSections.forEach(s => s?.classList.remove('hidden'));
    setHeader('Meals & Recipes', 'Discover delicious and nutritious recipes tailored for you');
}
else if (page === 'products') {
    elements.productsSection?.classList.remove('hidden');
    setHeader('Product Scanner', 'Search packaged food products and add them to your food log');
}
else {
    elements.foodlogSection?.classList.remove('hidden');
    setHeader('Food Log', 'Track and monitor your daily nutrition intake');
    renderFoodLog();
} }
function buildIngredients(meal) { const ingredients = []; for (let i = 1; i <= 20; i++) {
    const ingredient = String(meal[`strIngredient${i}`] || '').trim();
    const measure = String(meal[`strMeasure${i}`] || '').trim();
    if (ingredient)
        ingredients.push({ ingredient, measure });
} return ingredients; }
const DEFAULT_YOUTUBE_VIDEO = 'https://www.youtube.com/embed/4aZr5hZXP_s';
function youtubeEmbed(url) { if (!url)
    return DEFAULT_YOUTUBE_VIDEO; const match = url.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/); return match ? `https://www.youtube.com/embed/${match[1]}` : DEFAULT_YOUTUBE_VIDEO; }
const exactNutritionFallbacks = {
    'Algerian Kefta (Meatballs)': { calories: 732, protein: 30, carbs: 78, fat: 48, fiber: 36, sugar: 12, saturatedFat: 23, cholesterol: 124, sodium: 521 }
};
function estimatedNutrition(meal) {
    const text = `${meal.strMeal} ${meal.strCategory || ''} ${buildIngredients(meal).map(x => `${x.measure} ${x.ingredient}`).join(' ')}`.toLowerCase();
    let calories = 520, protein = 25, carbs = 55, fat = 22, fiber = 8, sugar = 10, saturatedFat = 8, cholesterol = 55, sodium = 420;
    if (/chicken|turkey/.test(text)) {
        protein += 15;
        calories += 100;
        cholesterol += 35;
    }
    if (/beef|lamb|pork/.test(text)) {
        protein += 12;
        fat += 10;
        calories += 130;
        cholesterol += 45;
    }
    if (/fish|salmon|tuna|seafood|shrimp|prawn/.test(text)) {
        protein += 14;
        fat += 5;
        calories += 80;
    }
    if (/pasta|rice|noodle|bread|flour|potato/.test(text)) {
        carbs += 28;
        calories += 110;
    }
    if (/dessert|cake|chocolate|sugar|honey/.test(text)) {
        carbs += 22;
        sugar += 15;
        calories += 100;
    }
    if (/vegetable|spinach|carrot|broccoli|bean|lentil/.test(text)) {
        fiber += 6;
        calories -= 40;
    }
    if (/cheese|cream|butter|milk/.test(text)) {
        fat += 12;
        saturatedFat += 7;
        calories += 100;
    }
    return { calories: Math.max(0, Math.round(calories)), protein: Math.max(0, Math.round(protein)), carbs: Math.max(0, Math.round(carbs)), fat: Math.max(0, Math.round(fat)), fiber: Math.max(0, Math.round(fiber)), sugar: Math.max(0, Math.round(sugar)), saturatedFat: Math.max(0, Math.round(saturatedFat)), cholesterol: Math.max(0, Math.round(cholesterol)), sodium: Math.max(0, Math.round(sodium)) };
}
function getMealMeta(meal) {
    if (meal.strMeal === 'Algerian Kefta (Meatballs)')
        return { duration: 30, servings: 4 };
    const category = String(meal.strCategory || '').toLowerCase();
    if (category === 'dessert')
        return { duration: 35, servings: 4 };
    if (category === 'pasta' || category === 'side')
        return { duration: 25, servings: 4 };
    return { duration: 30, servings: 4 };
}
function getMealNutrition(meal) { const n = (meal.nutrition || meal.nutrients || {}); const fallback = exactNutritionFallbacks[meal.strMeal] || estimatedNutrition(meal); return { calories: Number(n.calories ?? meal.calories ?? fallback.calories) || 0, protein: Number(n.protein ?? n.protein_g ?? meal.protein ?? fallback.protein) || 0, carbs: Number(n.carbs ?? n.carbohydrates ?? n.carbs_g ?? meal.carbs ?? fallback.carbs) || 0, fat: Number(n.fat ?? n.fat_g ?? meal.fat ?? fallback.fat) || 0, fiber: Number(n.fiber ?? n.fiber_g ?? fallback.fiber) || 0, sugar: Number(n.sugar ?? n.sugars ?? n.sugar_g ?? fallback.sugar) || 0, saturatedFat: Number(n.saturatedFat ?? n.saturated_fat ?? fallback.saturatedFat) || 0, cholesterol: Number(n.cholesterol ?? n.cholesterol_mg ?? fallback.cholesterol) || 0, sodium: Number(n.sodium ?? n.sodium_mg ?? fallback.sodium) || 0 }; }
function nutritionRow(label, value, color, percent) { return `<div class="flex items-center justify-between"><div class="flex items-center gap-2"><div class="w-3 h-3 rounded-full ${color}"></div><span class="text-gray-700">${label}</span></div><span class="font-bold text-gray-900">${value}g</span></div><div class="w-full bg-gray-100 rounded-full h-2"><div class="${color} h-2 rounded-full" style="width:${Math.min(percent, 100)}%"></div></div>`; }
function renderMealDetails(meal) {
    const ingredients = buildIngredients(meal), nutrition = getMealNutrition(meal), meta = getMealMeta(meal), video = youtubeEmbed(meal.strYoutube), instructions = (meal.strInstructions || '').split(/\n+/).map(s => s.trim()).filter(Boolean);
    elements.mealDetails.innerHTML = `
<div class="max-w-7xl mx-auto"><button id="back-to-meals-btn" class="flex items-center gap-2 text-gray-600 hover:text-emerald-600 font-medium mb-6 transition-colors"><i class="fa-solid fa-arrow-left"></i><span>Back to Recipes</span></button><div class="bg-white rounded-2xl shadow-lg overflow-hidden mb-8"><div class="relative h-80 md:h-96"><img src="${escapeHTML(meal.strMealThumb)}" alt="${escapeHTML(meal.strMeal)}" class="w-full h-full object-cover"/><div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div><div class="absolute bottom-0 left-0 right-0 p-8"><div class="flex items-center gap-3 mb-3"><span class="px-3 py-1 bg-emerald-500 text-white text-sm font-semibold rounded-full">${escapeHTML(meal.strCategory || 'Meal')}</span><span class="px-3 py-1 bg-blue-500 text-white text-sm font-semibold rounded-full">${escapeHTML(meal.strArea || 'Unknown')}</span></div><h1 class="text-3xl md:text-4xl font-bold text-white mb-2">${escapeHTML(meal.strMeal)}</h1><div class="flex items-center gap-6 text-white/90"><span class="flex items-center gap-2"><i class="fa-regular fa-clock"></i><span>${meta.duration} min</span></span><span class="flex items-center gap-2"><i class="fa-solid fa-utensils"></i><span>${meta.servings} servings</span></span><span class="flex items-center gap-2"><i class="fa-solid fa-fire"></i><span>${nutrition.calories} cal/serving</span></span></div></div></div></div><div class="flex flex-wrap gap-3 mb-8"><button id="log-meal-btn" data-meal-id="${escapeHTML(meal.idMeal)}" class="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all"><i class="fa-solid fa-clipboard-list"></i><span>Log This Meal</span></button></div><div class="grid grid-cols-1 lg:grid-cols-3 gap-8"><div class="lg:col-span-2 space-y-8"><div class="bg-white rounded-2xl shadow-lg p-6"><h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><i class="fa-solid fa-list-check text-emerald-600"></i>Ingredients <span class="text-sm font-normal text-gray-500 ml-auto">${ingredients.length} items</span></h2><div class="grid grid-cols-1 md:grid-cols-2 gap-3">${ingredients.map(({ ingredient, measure }) => `<div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-emerald-50 transition-colors"><input type="checkbox" class="ingredient-checkbox w-5 h-5 text-emerald-600 rounded border-gray-300"/><span class="text-gray-700"><span class="font-medium text-gray-900">${escapeHTML(measure || '')}</span> ${escapeHTML(ingredient)}</span></div>`).join('')}</div></div><div class="bg-white rounded-2xl shadow-lg p-6"><h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><i class="fa-solid fa-list-ol text-emerald-600"></i>Step-by-Step Instructions</h2><div class="space-y-5">${instructions.map((step, index) => `<div class="flex gap-4"><div class="w-8 h-8 shrink-0 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">${index + 1}</div><p class="text-gray-700 leading-relaxed">${escapeHTML(step)}</p></div>`).join('')}</div></div><div class="bg-white rounded-2xl shadow-lg p-6"><h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><i class="fa-solid fa-video text-red-500"></i>Video Tutorial</h2><div class="relative aspect-video rounded-xl overflow-hidden bg-gray-100">${video ? `<iframe src="${video}" class="absolute inset-0 w-full h-full" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>` : `<div class="absolute inset-0 flex items-center justify-center text-gray-400">No video available</div>`}</div></div></div><div class="space-y-6"><div class="bg-white rounded-2xl shadow-lg p-6 sticky top-24"><h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><i class="fa-solid fa-chart-pie text-emerald-600"></i>Nutrition Facts</h2><p class="text-sm text-gray-500 mb-4">Per serving</p><div class="text-center py-4 mb-4 bg-linear-to-br from-emerald-50 to-teal-50 rounded-xl"><p class="text-sm text-gray-600">Calories per serving</p><p class="text-4xl font-bold text-emerald-600">${nutrition.calories}</p></div><div class="space-y-4">${nutritionRow('Protein', nutrition.protein, 'bg-emerald-500', nutritionTargets.protein ? (nutrition.protein / nutritionTargets.protein) * 100 : 0)}${nutritionRow('Carbs', nutrition.carbs, 'bg-blue-500', nutritionTargets.carbs ? (nutrition.carbs / nutritionTargets.carbs) * 100 : 0)}${nutritionRow('Fat', nutrition.fat, 'bg-purple-500', nutritionTargets.fat ? (nutrition.fat / nutritionTargets.fat) * 100 : 0)}${nutritionRow('Fiber', nutrition.fiber, 'bg-orange-500', nutrition.fiber * 5)}${nutritionRow('Sugar', nutrition.sugar, 'bg-pink-500', nutrition.sugar * 2)}${nutritionRow('Saturated Fat', nutrition.saturatedFat, 'bg-rose-500', nutrition.saturatedFat * 5)}</div><div class="mt-6 pt-6 border-t border-gray-100"><h3 class="text-sm font-semibold text-gray-900 mb-3">Other</h3><div class="grid grid-cols-2 gap-3 text-sm"><div class="flex justify-between"><span class="text-gray-500">Cholesterol</span><span class="font-medium text-gray-700">${nutrition.cholesterol}mg</span></div><div class="flex justify-between"><span class="text-gray-500">Sodium</span><span class="font-medium text-gray-700">${nutrition.sodium}mg</span></div></div></div></div></div></div></div>`;
    $('#back-to-meals-btn')?.addEventListener('click', () => navigate('meals'));
    elements.mealDetails?.classList.remove('hidden');
}
async function openMeal(id) { try {
    showLoading(true);
    const meal = await mealAPI.getMealById(id);
    if (!meal)
        throw new Error('Meal not found');
    appState.currentMeal = meal;
    renderMealDetails(meal);
    appState.currentPage = 'meals';
    setActiveNav('meals');
    mealSections.forEach(s => s?.classList.add('hidden'));
    elements.productsSection?.classList.add('hidden');
    elements.foodlogSection?.classList.add('hidden');
    setHeader('Meal Details', 'Explore ingredients, preparation steps and nutrition');
    setRoute(`/meal/${id}`);
}
catch (error) {
    console.error(error);
    alertMessage('Could not load meal', 'Please try again.', 'error');
}
finally {
    showLoading(false);
} }
async function loadCategories() { const categories = await mealAPI.getCategories(); appState.categories = categories; elements.categoriesGrid.innerHTML = categories.map(createCategoryCard).join(''); }
async function loadAreas() { const areas = await mealAPI.getAreas(); appState.areas = areas; elements.cuisineList.innerHTML = `<button class="area-filter px-4 py-2 bg-emerald-600 text-white rounded-full font-medium text-sm whitespace-nowrap hover:bg-emerald-700 transition-all" data-area="All">All Recipes</button>${areas.map(area => `<button class="area-filter px-4 py-2 bg-gray-100 text-gray-700 rounded-full font-medium text-sm whitespace-nowrap hover:bg-gray-200 transition-all" data-area="${escapeHTML(area.strArea)}">${escapeHTML(area.strArea)}</button>`).join('')}`; }
function setActiveArea(area) { $$('.area-filter', elements.cuisineList).forEach(btn => { const active = btn.dataset.area === area; btn.classList.toggle('bg-emerald-600', active); btn.classList.toggle('text-white', active); btn.classList.toggle('bg-gray-100', !active); btn.classList.toggle('text-gray-700', !active); }); }
function displayMeals(meals, areaLabel = appState.activeArea) { const list = (meals || []).slice(0, 25); appState.meals = list; elements.recipesGrid.innerHTML = list.length ? list.map(createMealCard).join('') : `<div class="col-span-full text-center py-12 text-gray-500"><i class="fa-solid fa-search text-4xl mb-3 text-gray-300"></i><p class="text-lg">No recipes found</p><p class="text-sm mt-2">Try searching for something else</p></div>`; elements.recipesCount.textContent = areaLabel === 'All' ? `Showing ${list.length} recipes` : `Showing ${list.length} ${areaLabel} recipes`; applyMealView(); }
async function loadMeals(query = 'chicken') { const meals = await mealAPI.searchMeals(query); appState.activeArea = 'All'; setActiveArea('All'); displayMeals(meals, 'All'); }
async function filterByCategory(category) { try {
    showLoading(true);
    const meals = await mealAPI.getMealsByCategory(category);
    appState.activeArea = 'All';
    setActiveArea('All');
    displayMeals(meals, 'All');
}
catch (error) {
    console.error(error);
    alertMessage('Could not load category', 'Please try again.', 'error');
}
finally {
    showLoading(false);
} }
async function filterByArea(area) { try {
    showLoading(true);
    appState.activeArea = area;
    setActiveArea(area);
    const meals = area === 'All' ? await mealAPI.searchMeals('chicken') : await mealAPI.getMealsByArea(area);
    displayMeals(meals, area);
}
catch (error) {
    console.error(error);
    alertMessage('Could not load cuisine', 'Please try again.', 'error');
}
finally {
    showLoading(false);
} }
function applyMealView() { const grid = elements.recipesGrid; if (!grid)
    return; grid.classList.toggle('np-list-view', appState.mealView === 'list'); grid.className = appState.mealView === 'grid' ? 'grid grid-cols-4 gap-5' : 'grid grid-cols-2 gap-4 np-list-view'; $$('.recipe-card', grid).forEach(card => card.classList.toggle('np-recipe-list-card', appState.mealView === 'list')); $('#grid-view-btn')?.classList.toggle('bg-white', appState.mealView === 'grid'); $('#list-view-btn')?.classList.toggle('bg-white', appState.mealView === 'list'); }
async function logMeal(meal, servings = 1) { const nutrition = getMealNutrition(meal), quantity = Math.max(1, Number(servings) || 1), scaled = { calories: nutrition.calories * quantity, protein: nutrition.protein * quantity, carbs: nutrition.carbs * quantity, fat: nutrition.fat * quantity }; foodLog.add({ type: 'meal', sourceId: meal.idMeal, name: meal.strMeal, image: meal.strMealThumb, servings: quantity, calories: scaled.calories, protein: scaled.protein, carbs: scaled.carbs, fat: scaled.fat }); const S = swal(); if (!S)
    return; await S.fire({ html: `<div class="np-success-loader"><div class="np-success-ring"></div></div>`, showConfirmButton: false, allowOutsideClick: false, timer: 1000, timerProgressBar: false, customClass: { popup: 'np-modal np-loading-modal' } }); await S.fire({ title: 'Meal Logged!', html: `<p class="np-modal-text">${escapeHTML(meal.strMeal)} (${quantity} ${quantity === 1 ? 'serving' : 'servings'}) has been added to your daily log.</p><p class="np-calories">+${Number(scaled.calories).toFixed(0)} calories</p>`, icon: 'success', showConfirmButton: false, timer: 1800, timerProgressBar: false, customClass: { popup: 'np-modal' } }); }
async function openLogMealModal(meal) { const S = swal(); if (!S)
    return logMeal(meal, 1); const nutrition = getMealNutrition(meal); const result = await S.fire({ title: 'Log This Meal', html: `<div class="np-meal-preview"><img src="${escapeHTML(meal.strMealThumb)}" alt="${escapeHTML(meal.strMeal)}"><div><h4>${escapeHTML(meal.strMeal)}</h4></div></div><div class="np-serving-label">Number of Servings</div><div class="np-serving-control"><button type="button" id="np-minus">−</button><span id="np-serving-value">1</span><button type="button" id="np-plus">+</button></div><p class="np-estimated">Estimated nutrition per serving:</p><div class="np-nutrition-row"><div><b>${nutrition.calories}</b><span>Calories</span></div><div><b>${nutrition.protein}g</b><span>Protein</span></div><div><b>${nutrition.carbs}g</b><span>Carbs</span></div><div><b>${nutrition.fat}g</b><span>Fat</span></div></div>`, showCancelButton: true, confirmButtonText: '<i class="fa-solid fa-clipboard-list"></i> Log Meal', cancelButtonText: 'Cancel', confirmButtonColor: '#2563eb', customClass: { popup: 'np-modal np-log-modal', confirmButton: 'np-log-confirm', cancelButton: 'np-log-cancel' }, didOpen: () => { const value = $('#np-serving-value'); $('#np-minus')?.addEventListener('click', () => { if (value)
        value.textContent = String(Math.max(1, Number(value.textContent) - 1)); }); $('#np-plus')?.addEventListener('click', () => { if (value)
        value.textContent = String(Math.min(20, Number(value.textContent) + 1)); }); }, preConfirm: () => Number($('#np-serving-value')?.textContent || 1) }); if (result.isConfirmed)
    await logMeal(meal, result.value); }
function normalizeProduct(product) { return { ...product, code: String(product.code || product._id || ''), product_name: String(product.product_name || product.product_name_en || 'Unknown product'), brands: String(product.brands || 'Unknown brand') }; }
function getFilteredProducts(source) { const grade = appState.activeProductGrade.toLowerCase(); return source.filter(product => !grade || String(product.nutriscore_grade || '').toLowerCase() === grade); }
function displayProducts(products, preserveSource = true) { const source = preserveSource ? products : []; if (preserveSource)
    appState.allProducts = source; const filtered = getFilteredProducts(appState.allProducts); appState.products = filtered; elements.productsGrid.innerHTML = filtered.length ? filtered.map(createProductCard).join('') : `<div class="col-span-full np-product-empty"><div class="np-product-empty-spinner"><i class="fa-solid fa-cube"></i></div><p>No products to display</p><span>Search for a product or browse by category</span></div>`; elements.productsCount.textContent = filtered.length ? `${filtered.length} product${filtered.length === 1 ? '' : 's'} found` : 'Search for products to see results'; }
function showProductLoading() { elements.productsGrid.innerHTML = `<div class="col-span-full np-product-loading"><div class="np-spinner"></div></div>`; elements.productsCount.textContent = 'Loading products...'; }
async function searchProducts() { const query = elements.productSearch?.value.trim() || ''; if (!query)
    return alertMessage('Enter a product name', '', 'warning'); try {
    showProductLoading();
    const products = (await productAPI.searchProducts(query)).map(normalizeProduct).filter(p => p.product_name.toLowerCase().startsWith(query.toLowerCase()));
    appState.activeProductGrade = '';
    $$('.nutri-score-filter').forEach(btn => btn.classList.remove('is-selected'));
    const all = $('.nutri-score-filter[data-grade=""]');
    all?.classList.add('is-selected');
    displayProducts(products, true);
}
catch (error) {
    console.error(error);
    elements.productsGrid.innerHTML = `<div class="col-span-full np-product-empty"><div class="np-product-empty-spinner"><i class="fa-solid fa-cube"></i></div><p>No products to display</p><span>Search for a product or browse by category</span></div>`;
    alertMessage('Product search failed', 'Please try again.', 'error');
} }
async function lookupProduct() { const barcode = elements.barcode?.value.trim() || ''; if (!barcode)
    return alertMessage('Enter a barcode', '', 'warning'); try {
    showProductLoading();
    const product = await productAPI.getProductByBarcode(barcode);
    if (!product) {
        appState.allProducts = [];
        displayProducts([], true);
        alertMessage('Product not found', 'No product matched this barcode.', 'warning');
        return;
    }
    displayProducts([normalizeProduct(product)], true);
}
catch (error) {
    console.error(error);
    alertMessage('Barcode lookup failed', 'Please check the barcode and try again.', 'error');
}
finally {
    if (elements.productsGrid?.querySelector('.np-spinner')) {
        displayProducts(appState.allProducts, true);
    }
} }
function logProduct(product) { const n = product.nutriments || {}; foodLog.add({ type: 'product', sourceId: product.code, name: product.product_name || 'Unknown product', image: String(product.image_front_url || product.image_url || ''), servings: 1, calories: Number(n['energy-kcal_100g'] || 0), protein: Number(n.proteins_100g || 0), carbs: Number(n.carbohydrates_100g || 0), fat: Number(n.fat_100g || 0) }); alertMessage('Product logged', `${product.product_name || 'Product'} was added to your Food Log.`, 'success'); }
function updateProgressCard(index, label, value, target) { const cards = $$('#foodlog-today-section .grid.grid-cols-1 > div'); const card = cards[index]; if (!card)
    return; const text = $('.text-sm.text-gray-500', card); const bar = $('.h-2\\.5', card); if (text)
    text.textContent = `${value.toFixed(label === 'Calories' ? 0 : 1)} / ${target} ${label === 'Calories' ? 'kcal' : 'g'}`; if (bar)
    bar.style.width = `${Math.min((value / target) * 100, 100)}%`; }
function renderFoodLog() { const todayItems = foodLog.today(), totals = foodLog.totals(todayItems); if (elements.foodlogDate)
    elements.foodlogDate.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }); const heading = $('#foodlog-today-section h4'); if (heading)
    heading.textContent = `Logged Items (${todayItems.length})`; if (elements.clearFoodlog)
    elements.clearFoodlog.style.display = todayItems.length ? 'inline-block' : 'none'; if (elements.loggedItemsList)
    elements.loggedItemsList.innerHTML = todayItems.length ? todayItems.slice().reverse().map(createLoggedItem).join('') : `<div class="np-food-empty"><p>No food logged today</p><span>Start tracking your nutrition by logging meals or scanning products</span><div class="np-food-actions"><button class="quick-log-btn np-browse-btn"><i class="fa-solid fa-plus"></i> Browse Recipes</button><button class="quick-log-btn np-scan-btn"><i class="fa-solid fa-barcode"></i> Scan Product</button></div></div>`; updateProgressCard(0, 'Calories', totals.calories, nutritionTargets.calories); updateProgressCard(1, 'Protein', totals.protein, nutritionTargets.protein); updateProgressCard(2, 'Carbs', totals.carbs, nutritionTargets.carbs); updateProgressCard(3, 'Fat', totals.fat, nutritionTargets.fat); renderWeeklyChart(); bindFoodEmptyActions(); }
function bindFoodEmptyActions() { $('.np-browse-btn')?.addEventListener('click', () => navigate('meals')); $('.np-scan-btn')?.addEventListener('click', () => navigate('products')); }
function renderWeeklyChart() { if (!elements.weeklyChart)
    return; const days = []; for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);
    days.push(date);
} const data = days.map(date => { const key = date.toDateString(); const items = foodLog.items.filter(item => new Date(item.date).toDateString() === key); return { date, calories: foodLog.totals(items).calories }; }); const weeklyAverage = Math.round(data.reduce((sum, item) => sum + item.calories, 0) / 7); const totalItems = foodLog.items.filter(item => { const d = new Date(item.date); return d >= days[0] && d < new Date(days[6].getTime() + 86400000); }).length; const daysOnGoal = data.filter(item => item.calories >= nutritionTargets.calories).length; elements.weeklyChart.className = 'np-weekly-overview'; elements.weeklyChart.innerHTML = `<div class="np-weekly-title"><i class="fa-solid fa-calendar-week"></i><span>Weekly Overview</span></div><div class="np-days">${data.map(({ date, calories }) => { const active = date.toDateString() === new Date().toDateString(); return `<div class="np-day ${active ? 'active' : ''}"><span>${date.toLocaleDateString('en-US', { weekday: 'short' })}</span><b>${date.getDate()}</b><strong>${Math.round(calories)}</strong><small>kcal</small></div>`; }).join('')}</div><div class="np-weekly-stats"><div><i class="fa-solid fa-chart-line"></i><span>Weekly Average</span><b>${weeklyAverage} kcal</b></div><div><i class="fa-solid fa-utensils"></i><span>Total Items This Week</span><b>${totalItems} item${totalItems === 1 ? '' : 's'}</b></div><div><i class="fa-solid fa-bullseye"></i><span>Days On Goal</span><b>${daysOnGoal} / 7</b></div></div>`; }
function setupNavigation() { $$('.nav-link').forEach(link => link.addEventListener('click', event => { event.preventDefault(); const text = link.textContent?.trim().toLowerCase() || ''; if (text.includes('meals'))
    navigate('meals');
else if (text.includes('product'))
    navigate('products');
else if (text.includes('food log'))
    navigate('foodlog'); })); $('#header-menu-btn')?.addEventListener('click', () => { elements.sidebar?.classList.add('open'); elements.overlay?.classList.add('active'); }); $('#sidebar-close-btn')?.addEventListener('click', () => { elements.sidebar?.classList.remove('open'); elements.overlay?.classList.remove('active'); }); elements.overlay?.addEventListener('click', () => { elements.sidebar?.classList.remove('open'); elements.overlay?.classList.remove('active'); }); window.addEventListener('hashchange', handleRoute); }
function handleRoute() {
    const path = window.location.hash.replace(/^#/, '').replace(/\/$/, '') || '/home';
    if (path.startsWith('/meal/')) {
        void openMeal(path.split('/').pop() || '');
    }
    else if (path === '/foodlog') {
        void navigate('foodlog', { push: false });
    }
    else if (path === '/products' || path === '/scanner') {
        void navigate('products', { push: false });
    }
    else {
        void navigate('meals', { push: false });
    }
}
function setupMealInteractions() { document.addEventListener('click', event => { const target = event.target; const logBtn = target.closest('#log-meal-btn'); if (logBtn && appState.currentMeal)
    void openLogMealModal(appState.currentMeal); const card = target.closest('.recipe-card'); if (card && elements.recipesGrid?.contains(card))
    void openMeal(card.dataset.mealId || ''); const cat = target.closest('.category-card'); if (cat && elements.categoriesGrid?.contains(cat))
    void filterByCategory(cat.dataset.category || ''); const area = target.closest('[data-area]'); if (area && elements.cuisineList?.contains(area))
    void filterByArea(area.dataset.area || ''); }); elements.searchInput?.addEventListener('input', async () => { const query = elements.searchInput.value.trim(); if (!query)
    return void loadMeals('chicken'); try {
    const meals = await mealAPI.searchMeals(query);
    displayMeals(meals, 'All');
}
catch (e) {
    console.error(e);
} }); $('#grid-view-btn')?.addEventListener('click', () => { appState.mealView = 'grid'; applyMealView(); }); $('#list-view-btn')?.addEventListener('click', () => { appState.mealView = 'list'; applyMealView(); }); $('#all-recipes-section button:not(#grid-view-btn):not(#list-view-btn)')?.addEventListener('click', () => void loadMeals('chicken')); }
function setupProductInteractions() { elements.searchProduct?.addEventListener('click', () => void searchProducts()); elements.lookupBarcode?.addEventListener('click', () => void lookupProduct()); elements.productSearch?.addEventListener('keydown', event => { if (event.key === 'Enter')
    void searchProducts(); }); elements.barcode?.addEventListener('keydown', event => { if (event.key === 'Enter')
    void lookupProduct(); }); elements.productsGrid?.addEventListener('click', event => { const target = event.target; const button = target.closest('.log-product-btn'); if (!button)
    return; event.stopPropagation(); const product = appState.products.find(item => String(item.code) === String(button.dataset.barcode)); if (product)
    logProduct(product); }); $$('.nutri-score-filter').forEach(button => button.addEventListener('click', () => { appState.activeProductGrade = button.dataset.grade || ''; $$('.nutri-score-filter').forEach(item => item.classList.remove('is-selected')); button.classList.add('is-selected'); displayProducts(appState.allProducts, true); })); elements.productCategories?.addEventListener('click', async (event) => { const target = event.target; const button = target.closest('.product-category-btn'); if (!button)
    return; showProductLoading(); await wait(900); displayProducts([], true); }); }
async function setupFoodLogInteractions() { elements.clearFoodlog?.addEventListener('click', async () => { const S = swal(); if (!S) {
    if (confirm("This will remove all logged food items for today.")) {
        foodLog.clearToday();
        renderFoodLog();
    }
    return;
} const result = await S.fire({ title: "Clear Today's Log?", text: 'This will remove all logged food items for today.', icon: 'warning', showCancelButton: true, confirmButtonText: 'Yes, clear it!', cancelButtonText: 'Cancel', confirmButtonColor: '#ec6a8d', cancelButtonColor: '#7ea0d6', customClass: { popup: 'np-modal np-clear-modal', confirmButton: 'np-clear-confirm', cancelButton: 'np-clear-cancel' } }); if (!result.isConfirmed)
    return; foodLog.clearToday(); renderFoodLog(); await S.fire({ html: `<div class="np-success-loader"><div class="np-success-ring"></div></div>`, showConfirmButton: false, allowOutsideClick: false, timer: 1000, timerProgressBar: false, customClass: { popup: 'np-modal np-loading-modal' } }); await S.fire({ title: 'Cleared!', text: 'Your food log has been cleared.', icon: 'success', showConfirmButton: false, timer: 1500, customClass: { popup: 'np-modal np-cleared-modal' } }); }); elements.loggedItemsList?.addEventListener('click', event => { const target = event.target; const button = target.closest('.np-delete-log'); if (!button)
    return; foodLog.remove(button.dataset.logId || ''); renderFoodLog(); }); }
async function initApp() { try {
    showLoading(true);
    setupNavigation();
    setupMealInteractions();
    setupProductInteractions();
    await setupFoodLogInteractions();
    await Promise.all([loadCategories(), loadAreas(), loadMeals('chicken')]);
    handleRoute();
    await wait(650);
}
catch (error) {
    console.error(error);
    alertMessage('NutriPlan could not start', 'Please refresh and try again.', 'error');
}
finally {
    showLoading(false);
} }
void initApp();
