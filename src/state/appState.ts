import type { AppState } from '../types.js';

function readFoodLog(): AppState['foodLog'] {
  try {
    const value = JSON.parse(localStorage.getItem('nutriplan_food_log') || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export const appState: AppState = {
  currentPage: 'meals',
  meals: [],
  categories: [],
  areas: [],
  currentMeal: null,
  products: [],
  allProducts: [],
  activeProductGrade: '',
  foodLog: readFoodLog(),
  mealView: 'grid',
  activeArea: 'All'
};
