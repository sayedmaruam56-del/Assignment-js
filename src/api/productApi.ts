import type { Product } from '../types.js';

const BASE_URL = 'https://world.openfoodfacts.org';

async function request<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

interface SearchResponse {
  products?: Product[];
}

interface BarcodeResponse {
  status?: number;
  product?: Product;
}

export class ProductAPI {

  async searchProducts(query: string): Promise<Product[]> {

   const url = `${BASE_URL}/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=100`;

    const data = await request<SearchResponse>(url);

    return data.products || [];
  }

  async getProductByBarcode(barcode: string): Promise<Product | null> {

    const data = await request<BarcodeResponse>(
      `${BASE_URL}/api/v2/product/${encodeURIComponent(barcode)}.json`
    );

    return data.status === 1 && data.product
      ? data.product
      : null;
  }
}

export const productAPI = new ProductAPI();