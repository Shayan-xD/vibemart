// Customers and reviews for the admin panel
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { adminApi } from '../app/adminApi';
import { apiError } from '../app/apiError';

const request = (name, call, problem) => createAsyncThunk(`admin/${name}`, async (value, { rejectWithValue }) => {
  try {
    return (await call(value)).data;
  } catch (error) {
    return rejectWithValue(apiError(error, problem));
  }
});

export const fetchCustomers = request('fetchCustomers', () => adminApi.get('/admin/customers'), 'The customers did not load. Try again.');
export const fetchAdminReviews = request('fetchReviews', () => adminApi.get('/admin/reviews'), 'The reviews did not load. Try again.');
export const hideReview = request('hideReview', ({ id, hidden }) => adminApi.patch(`/admin/reviews/${id}`, null, { params: { hidden } }), 'The review was not changed. Try again.');
export const removeReview = request('removeReview', (id) => adminApi.delete(`/admin/reviews/${id}`), 'The review was not deleted. Try again.');

const adminSlice = createSlice({
  name: 'admin',
  initialState: { customers: [], customersAt: null, customersError: null, reviews: [], reviewsAt: null, reviewsError: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        state.customers = action.payload;
        state.customersAt = Date.now();
        state.customersError = null;
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        state.customersError = action.payload;
      })
      .addCase(fetchAdminReviews.fulfilled, (state, action) => {
        state.reviews = action.payload;
        state.reviewsAt = Date.now();
        state.reviewsError = null;
      })
      .addCase(fetchAdminReviews.rejected, (state, action) => {
        state.reviewsError = action.payload;
      })
      .addCase(hideReview.fulfilled, (state, action) => {
        state.reviews = state.reviews.map((review) => (review.id === action.payload.id ? action.payload : review));
      })
      .addCase(removeReview.fulfilled, (state, action) => {
        state.reviews = state.reviews.filter((review) => review.id !== action.meta.arg);
      });
  },
});

export default adminSlice.reducer;
