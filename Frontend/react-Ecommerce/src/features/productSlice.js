import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { adminApi } from '../app/adminApi';
import { apiError } from '../app/apiError';

const initialState = {
  productList: [],
  status: 'idle',
  error: null
};

// Base URL for the backend API
const API_BASE_URL = 'http://localhost:8080/api/products';

// In your fetchProducts thunk
export const fetchProducts = createAsyncThunk(
  'products/fetchProducts',
  async (force, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const lastFetch = state.products.lastFetch;

      // Skip fetch if within 5 seconds
      if (!force && lastFetch && Date.now() - lastFetch < 5000) {
        return state.products.productList; // Return current products
      }
      const response = await axios.get(`${API_BASE_URL}/all`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch products');
    }
  }
);

// The three below are for the admin only
const withId = (product) => ({ ...product, _id: String(product.id) });

export const saveProduct = createAsyncThunk('products/save', async ({ id, ...product }, { rejectWithValue }) => {
  try {
    const { data } = await (id ? adminApi.put(`/products/update/${id}`, product) : adminApi.post('/products/add', product));
    return withId(data);
  } catch (error) {
    return rejectWithValue(apiError(error, 'The product was not saved. Try again.'));
  }
});

export const deleteProduct = createAsyncThunk('products/delete', async (id, { rejectWithValue }) => {
  try {
    await adminApi.delete(`/products/delete/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(apiError(error, 'The product was not deleted. Try again.'));
  }
});

const productSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    // The server has moved this many pieces into a cart (or back, when negative)
    stockMoved(state, action) {
      const { productId, quantity } = action.payload;
      const product = state.productList.find((item) => Number(item.id) === Number(productId));
      if (product) product.stockQuantity = Math.max(0, product.stockQuantity - quantity);
    }
  },
  extraReducers: (builder) => {
    // Handle fetchProducts
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.status = 'loading';
      })
      // Update the fulfilled case
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.lastFetch = Date.now(); // Update timestamp
        
        // Only update if data changed
        const newProducts = action.payload.map(product => ({ 
          ...product, 
          _id: product.id ? product.id.toString() : product._id 
        }));
        
        state.productList = newProducts;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(saveProduct.fulfilled, (state, action) => {
        const index = state.productList.findIndex((product) => product.id === action.payload.id);
        if (index === -1) state.productList.push(action.payload);
        else state.productList[index] = action.payload;
      })
      .addCase(deleteProduct.fulfilled, (state, action) => {
        state.productList = state.productList.filter((product) => product.id !== action.payload);
      });
  }
});

export const { stockMoved } = productSlice.actions;

export const selectAllProducts = state => state.products.productList;
export const selectProductStatus = state => state.products.status;
export const selectProductError = state => state.products.error;

export default productSlice.reducer;
