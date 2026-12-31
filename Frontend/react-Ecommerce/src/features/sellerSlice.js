import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { adminApi } from '../app/adminApi';
import { apiError } from '../app/apiError';

const API_URL = 'http://localhost:8080/api/sellers';

export const fetchSellers = createAsyncThunk('sellerList/fetchSellers', async () => (await axios.get(API_URL)).data);

// For the admin only
export const saveSeller = createAsyncThunk('sellerList/save', async ({ id, ...seller }, { rejectWithValue }) => {
  try {
    return (await (id ? adminApi.put(`/sellers/${id}`, seller) : adminApi.post('/sellers', seller))).data;
  } catch (error) {
    return rejectWithValue(apiError(error, 'The seller was not saved. Try again.'));
  }
});

const sellerSlice = createSlice({
  name: 'sellerList',
  initialState: {
    sellerList: [],
    status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSellers.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchSellers.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.sellerList = action.payload;
      })
      .addCase(fetchSellers.rejected, (state) => {
        state.status = 'failed';
      })
      .addCase(saveSeller.fulfilled, (state, action) => {
        const index = state.sellerList.findIndex((seller) => seller.id === action.payload.id);
        if (index === -1) state.sellerList.push(action.payload);
        else state.sellerList[index] = action.payload;
      });
  },
});

export default sellerSlice.reducer;
