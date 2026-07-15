import { Injectable } from '@angular/core';
import { axiosClient } from './axios-client';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  /**
   * Fetch all products.
   * By default gets 30 items, supports limit and skip pagination params.
   */
  getProducts(limit = 30, skip = 0): Promise<any> {
    return axiosClient.get('/products', {
      params: { limit, skip }
    }).then(response => response.data);
  }

  /**
   * Fetch a single product by ID.
   */
  getProductById(id: number): Promise<any> {
    return axiosClient.get(`/products/${id}`)
      .then(response => response.data);
  }

  /**
   * Search products by query term with pagination.
   */
  searchProducts(query: string, limit = 20, skip = 0): Promise<any> {
    return axiosClient.get('/products/search', {
      params: { q: query, limit, skip }
    }).then(response => response.data);
  }

  /**
   * Fetch all product categories list details.
   */
  getCategories(): Promise<any> {
    return axiosClient.get('/products/categories')
      .then(response => response.data);
  }

  /**
   * Fetch categories as a simple string array list.
   */
  getCategoryList(): Promise<any> {
    return axiosClient.get('/products/category-list')
      .then(response => response.data);
  }

  /**
   * Fetch products belonging to a specific category.
   */
  getProductsByCategory(categoryName: string): Promise<any> {
    return axiosClient.get(`/products/category/${categoryName}`)
      .then(response => response.data);
  }

  /**
   * Add a new product (Simulated POST request).
   */
  addProduct(product: any): Promise<any> {
    return axiosClient.post('/products/add', product)
      .then(response => response.data);
  }

  /**
   * Update a product (Simulated PUT/PATCH request).
   */
  updateProduct(id: number, product: any): Promise<any> {
    return axiosClient.put(`/products/${id}`, product)
      .then(response => response.data);
  }

  /**
   * Delete a product (Simulated DELETE request).
   */
  deleteProduct(id: number): Promise<any> {
    return axiosClient.delete(`/products/${id}`)
      .then(response => response.data);
  }
}
