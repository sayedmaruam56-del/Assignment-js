export interface MealSummary {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
  strCategory?: string;
  strArea?: string;
}

export interface Meal extends MealSummary {
  strInstructions?: string;
  strYoutube?: string;
  [key: string]: unknown;
}

export interface AreaItem { strArea: string; }
export interface CategoryItem { strCategory: string; }

export interface Nutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  saturatedFat: number;
  cholesterol: number;
  sodium: number;
}

export interface Product {
  code: string;
  product_name: string;
  brands?: string;
  image_front_url?: string;
  image_url?: string;
  quantity?: string;
  nutriscore_grade?: string;
  nova_group?: string | number;
  nutriments?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface FoodLogItem {
  id: string;
  type: 'meal' | 'product';
  sourceId: string;
  name: string;
  image: string;
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string;
  dateLabel: string;
}

export interface AppState {
  currentPage: 'meals' | 'products' | 'foodlog';
  meals: MealSummary[];
  categories: CategoryItem[];
  areas: AreaItem[];
  currentMeal: Meal | null;
  products: Product[];
  allProducts: Product[];
  activeProductGrade: string;
  foodLog: FoodLogItem[];
  mealView: 'grid' | 'list';
  activeArea: string;
}
