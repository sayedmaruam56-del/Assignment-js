const BASE_URL = 'https://world.openfoodfacts.org';
async function request(url) {
    const response = await fetch(url, {
        headers: {
            'Accept': 'application/json'
        }
    });
    if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
    }
    return response.json();
}
export class ProductAPI {
    async searchProducts(query) {
        const url = `${BASE_URL}/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=100`;
        const data = await request(url);
        return data.products || [];
    }
    async getProductByBarcode(barcode) {
        const data = await request(`${BASE_URL}/api/v2/product/${encodeURIComponent(barcode)}.json`);
        return data.status === 1 && data.product
            ? data.product
            : null;
    }
}
export const productAPI = new ProductAPI();
