import type { CategoryItem, FoodLogItem, MealSummary, Product } from '../types.js';

function escapeHTML(value: unknown = ''): string {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function createMealCard(meal: MealSummary): string {
  return `
    <div class="recipe-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group" data-meal-id="${escapeHTML(meal.idMeal)}">
      <div class="relative h-48 overflow-hidden recipe-card-image-wrap">
        <img src="${escapeHTML(meal.strMealThumb)}" alt="${escapeHTML(meal.strMeal)}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300 recipe-card-image" loading="lazy" />
        <div class="absolute bottom-3 left-3 flex gap-2 recipe-card-badges">
          <span class="px-2 py-1 bg-white/90 backdrop-blur-sm text-xs font-semibold rounded-full text-gray-700">${escapeHTML(meal.strCategory || 'Meal')}</span>
          <span class="px-2 py-1 bg-emerald-500 text-xs font-semibold rounded-full text-white">${escapeHTML(meal.strArea || 'Unknown')}</span>
        </div>
      </div>
      <div class="p-4 recipe-card-body">
        <h3 class="text-base font-bold text-gray-900 mb-1 group-hover:text-emerald-600 transition-colors line-clamp-1">${escapeHTML(meal.strMeal)}</h3>
        <p class="text-xs text-gray-600 mb-3 line-clamp-2 recipe-card-description">Delicious recipe to try!</p>
        <div class="flex items-center justify-between text-xs recipe-card-meta">
          <span class="font-semibold text-gray-900"><i class="fa-solid fa-utensils text-emerald-600 mr-1"></i>${escapeHTML(meal.strCategory || 'Unknown')}</span>
          <span class="font-semibold text-gray-500"><i class="fa-solid fa-globe text-blue-500 mr-1"></i>${escapeHTML(meal.strArea || 'Unknown')}</span>
        </div>
      </div>
    </div>
  `;
}

export function createCategoryCard(category: CategoryItem): string {
  const styles: Record<string, { bg:string; border:string; hover:string; icon:string; iconName:string }> = {
    Beef: { bg:'from-red-50 to-rose-50', border:'border-red-200', hover:'hover:border-red-400', icon:'from-red-500 to-pink-500', iconName:'fa-drumstick-bite' },
    Chicken: { bg:'from-amber-50 to-yellow-50', border:'border-amber-200', hover:'hover:border-amber-400', icon:'from-amber-400 to-yellow-500', iconName:'fa-drumstick-bite' },
    Dessert: { bg:'from-pink-50 to-fuchsia-50', border:'border-pink-200', hover:'hover:border-pink-400', icon:'from-pink-400 to-fuchsia-500', iconName:'fa-cake-candles' },
    Lamb: { bg:'from-orange-50 to-amber-50', border:'border-orange-200', hover:'hover:border-orange-400', icon:'from-orange-400 to-amber-500', iconName:'fa-bone' },
    Miscellaneous: { bg:'from-blue-50 to-sky-50', border:'border-blue-200', hover:'hover:border-blue-400', icon:'from-blue-400 to-sky-500', iconName:'fa-bowl-food' },
    Pasta: { bg:'from-yellow-50 to-amber-50', border:'border-yellow-200', hover:'hover:border-yellow-400', icon:'from-yellow-400 to-amber-500', iconName:'fa-bowl-food' },
    Pork: { bg:'from-red-50 to-pink-50', border:'border-red-200', hover:'hover:border-red-400', icon:'from-red-400 to-pink-500', iconName:'fa-bacon' },
    Seafood: { bg:'from-cyan-50 to-sky-50', border:'border-cyan-200', hover:'hover:border-cyan-400', icon:'from-cyan-400 to-sky-500', iconName:'fa-fish' },
    Side: { bg:'from-emerald-50 to-teal-50', border:'border-emerald-200', hover:'hover:border-emerald-400', icon:'from-emerald-400 to-teal-500', iconName:'fa-bowl-food' },
    Starter: { bg:'from-cyan-50 to-blue-50', border:'border-cyan-200', hover:'hover:border-cyan-400', icon:'from-cyan-400 to-blue-500', iconName:'fa-utensils' },
    Vegan: { bg:'from-emerald-50 to-green-50', border:'border-emerald-200', hover:'hover:border-emerald-400', icon:'from-emerald-400 to-green-500', iconName:'fa-leaf' },
    Vegetarian: { bg:'from-lime-50 to-green-50', border:'border-lime-200', hover:'hover:border-lime-400', icon:'from-lime-400 to-green-500', iconName:'fa-carrot' }
  };
  const style = styles[category.strCategory];
  if (!style) return '';
  return `
    <div class="category-card bg-gradient-to-br ${style.bg} rounded-xl p-3 border ${style.border} ${style.hover} hover:shadow-md cursor-pointer transition-all group" data-category="${escapeHTML(category.strCategory)}">
      <div class="flex items-center gap-2.5">
        <div class="w-9 h-9 bg-gradient-to-br ${style.icon} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm"><i class="fa-solid ${style.iconName} text-sm text-white"></i></div>
        <h3 class="text-sm font-bold text-gray-900">${escapeHTML(category.strCategory)}</h3>
      </div>
    </div>
  `;
}

function number(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function createProductCard(product: Product): string {
  const nutrients = product.nutriments || {};
  const image = String(product.image_front_url || product.image_url || '');
  const grade = String(product.nutriscore_grade || '').toUpperCase();
  const nova = product.nova_group || '-';
  return `
    <div class="product-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group" data-barcode="${escapeHTML(product.code || '')}">
      <div class="relative h-40 bg-gray-100 flex items-center justify-center overflow-hidden">
        ${image ? `<img class="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300" src="${escapeHTML(image)}" alt="${escapeHTML(product.product_name || 'Product')}" loading="lazy" />` : `<i class="fa-solid fa-box-open text-5xl text-gray-300"></i>`}
        ${grade ? `<div class="absolute top-2 left-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded uppercase">Nutri-Score ${escapeHTML(grade)}</div>` : ''}
        <div class="absolute top-2 right-2 bg-lime-500 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center" title="NOVA ${escapeHTML(nova)}">${escapeHTML(nova)}</div>
      </div>
      <div class="p-4">
        <p class="text-xs text-emerald-600 font-semibold mb-1 truncate">${escapeHTML(product.brands || 'Unknown brand')}</p>
        <h3 class="font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-emerald-600 transition-colors">${escapeHTML(product.product_name || 'Unknown product')}</h3>
        <div class="flex items-center gap-3 text-xs text-gray-500 mb-3"><span><i class="fa-solid fa-weight-scale mr-1"></i>${escapeHTML(product.quantity || 'N/A')}</span><span><i class="fa-solid fa-fire mr-1"></i>${number(nutrients['energy-kcal_100g']).toFixed(0)} kcal/100g</span></div>
        <div class="grid grid-cols-4 gap-1 text-center">
          <div class="bg-emerald-50 rounded p-1.5"><p class="text-xs font-bold text-emerald-700">${number(nutrients.proteins_100g).toFixed(1)}g</p><p class="text-[10px] text-gray-500">Protein</p></div>
          <div class="bg-blue-50 rounded p-1.5"><p class="text-xs font-bold text-blue-700">${number(nutrients.carbohydrates_100g).toFixed(1)}g</p><p class="text-[10px] text-gray-500">Carbs</p></div>
          <div class="bg-purple-50 rounded p-1.5"><p class="text-xs font-bold text-purple-700">${number(nutrients.fat_100g).toFixed(1)}g</p><p class="text-[10px] text-gray-500">Fat</p></div>
          <div class="bg-orange-50 rounded p-1.5"><p class="text-xs font-bold text-orange-700">${number(nutrients.sugars_100g).toFixed(1)}g</p><p class="text-[10px] text-gray-500">Sugar</p></div>
        </div>
        <button class="log-product-btn mt-3 w-full px-3 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 transition-all" data-barcode="${escapeHTML(product.code || '')}"><i class="fa-solid fa-clipboard-list mr-1"></i>Log Product</button>
      </div>
    </div>
  `;
}

export function createLoggedItem(item: FoodLogItem): string {
  const servingText = `${Number(item.servings || 1)} ${Number(item.servings || 1) === 1 ? 'serving' : 'servings'}`;
  const time = new Date(item.date).toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit' });
  return `
    <div class="np-logged-item">
      <div class="np-logged-main"><img src="${escapeHTML(item.image || '')}" alt="" class="np-logged-image" onerror="this.style.display='none'" /><div class="np-logged-info"><p class="np-logged-name">${escapeHTML(item.name)}</p><p class="np-logged-meta">${servingText} <span>•</span> <span class="np-recipe-label">${item.type === 'product' ? 'Product' : 'Recipe'}</span></p><p class="np-logged-time">${time}</p></div></div>
      <div class="np-logged-values"><b>${number(item.calories).toFixed(0)}</b><small>kcal</small><span>${number(item.protein).toFixed(0)}g P</span><span>${number(item.carbs).toFixed(0)}g C</span><span>${number(item.fat).toFixed(0)}g F</span><button class="np-delete-log" data-log-id="${escapeHTML(item.id || '')}" title="Remove"><i class="fa-solid fa-trash"></i></button></div>
    </div>
  `;
}
