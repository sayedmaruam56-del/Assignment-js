import type { AreaItem, CategoryItem, Meal, MealSummary } from '../types.js';

const BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

async function request<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${BASE_URL}${endpoint}`);
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json() as Promise<T>;
}

interface CategoriesResponse { categories?: CategoryItem[] }
interface AreasResponse { meals?: AreaItem[] }
interface MealsResponse { meals?: MealSummary[] }
interface MealDetailsResponse { meals?: Meal[] }

export class MealAPI {
  async getCategories(): Promise<CategoryItem[]> {
    const data = await request<CategoriesResponse>('/categories.php');
    return data.categories || [];
  }

  async getAreas(): Promise<AreaItem[]> {
    const data = await request<AreasResponse>('/list.php?a=list');
    return data.meals || [];
  }

  async searchMeals(query: string): Promise<MealSummary[]> {
    const data = await request<MealsResponse>(`/search.php?s=${encodeURIComponent(query)}`);
    return data.meals || [];
  }

  async getMealsByCategory(category: string): Promise<MealSummary[]> {
    const data = await request<MealsResponse>(`/filter.php?c=${encodeURIComponent(category)}`);
    return data.meals || [];
  }

  async getMealsByArea(area: string): Promise<MealSummary[]> {
    const data = await request<MealsResponse>(`/filter.php?a=${encodeURIComponent(area)}`);
    return data.meals || [];
  }

  async getMealById(id: string): Promise<Meal | null> {
    const data = await request<MealDetailsResponse>(`/lookup.php?i=${encodeURIComponent(id)}`);
    return data.meals?.[0] || null;
  }
}

export const mealAPI = new MealAPI();
