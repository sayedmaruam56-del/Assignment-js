const BASE_URL = 'https://www.themealdb.com/api/json/v1/1';
async function request(endpoint) {
    const response = await fetch(`${BASE_URL}${endpoint}`);
    if (!response.ok)
        throw new Error(`Request failed: ${response.status}`);
    return response.json();
}
export class MealAPI {
    async getCategories() {
        const data = await request('/categories.php');
        return data.categories || [];
    }
    async getAreas() {
        const data = await request('/list.php?a=list');
        return data.meals || [];
    }
    async searchMeals(query) {
        const data = await request(`/search.php?s=${encodeURIComponent(query)}`);
        return data.meals || [];
    }
    async getMealsByCategory(category) {
        const data = await request(`/filter.php?c=${encodeURIComponent(category)}`);
        return data.meals || [];
    }
    async getMealsByArea(area) {
        const data = await request(`/filter.php?a=${encodeURIComponent(area)}`);
        return data.meals || [];
    }
    async getMealById(id) {
        const data = await request(`/lookup.php?i=${encodeURIComponent(id)}`);
        return data.meals?.[0] || null;
    }
}
export const mealAPI = new MealAPI();
