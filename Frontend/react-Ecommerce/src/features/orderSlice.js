import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { apiError } from "../app/apiError";
import { adminApi } from "../app/adminApi";
import { auth } from "../app/session";
import { addOrderNotification } from "./notificationSlice";

const API = "http://localhost:8080/api";

const initialState = {
  orders: [], // the shopper's own orders
  ordersOf: null, // whose orders these are, once they have loaded
  ordersError: null,
  allOrders: [], // every order, for the admin panel
  allOrdersAt: null, // when they last loaded
  allOrdersError: null,
  loading: false,
  error: null,
};

// The server takes names, prices and the total from the shop. The total sent here is only compared with it.
export const placeOrder = createAsyncThunk(
  "orders/placeOrder",
  async ({ items, address, total }, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await axios.post(`${API}/orders`, {
        items: items.map(({ productId, quantity }) => ({ productId, quantity })),
        totalAmount: total,
        currency: "USD",
        shippingAddress: address,
      }, auth());
      dispatch(addOrderNotification({ userEmail: data.userEmail, orderId: data.orderId, totalAmount: data.totalAmount, status: data.status }));
      return data;
    } catch (error) {
      return rejectWithValue(apiError(error, "Your order was not placed. Try again."));
    }
  }
);

// Gives Stripe's client secret for an unpaid order, or none when Stripe says it is already paid
export const startPayment = createAsyncThunk("orders/startPayment", async (orderId, { rejectWithValue }) => {
  try {
    return (await axios.post(`${API}/payments/create-intent`, { orderId }, auth())).data;
  } catch (error) {
    return rejectWithValue(apiError(error, "The payment did not start. Try again."));
  }
});

export const fetchOrdersByUser = createAsyncThunk("orders/fetchOrdersByUser", async (userEmail, { rejectWithValue }) => {
  try {
    return (await axios.get(`${API}/orders/user/${encodeURIComponent(userEmail)}`, auth())).data;
  } catch (error) {
    return rejectWithValue(apiError(error, "Your orders did not load. Try again."));
  }
});

export const fetchOrder = createAsyncThunk("orders/fetchOrder", async (orderId, { rejectWithValue }) => {
  try {
    return (await axios.get(`${API}/orders/${encodeURIComponent(orderId)}`, auth())).data;
  } catch (error) {
    return rejectWithValue({ missing: error.response?.status === 404, message: apiError(error, "This order did not load. Try again.") });
  }
});

// The result can still be "confirmed": then Stripe had already taken the payment
export const cancelOrder = createAsyncThunk("orders/cancelOrder", async (orderId, { dispatch, rejectWithValue }) => {
  try {
    const { data } = await axios.delete(`${API}/orders/${encodeURIComponent(orderId)}`, auth());
    if (data.status === "cancelled") {
      dispatch(addOrderNotification({ userEmail: data.userEmail, orderId, totalAmount: data.totalAmount, status: data.status }));
    }
    return data;
  } catch (error) {
    return rejectWithValue(apiError(error, "The order was not cancelled. Try again."));
  }
});

// The two below are for the admin only. The server also tells the shopper about the new status.
export const fetchAllOrders = createAsyncThunk("orders/fetchAllOrders", async (_, { rejectWithValue }) => {
  try {
    return (await adminApi.get("/orders/getAllOrders")).data;
  } catch (error) {
    return rejectWithValue(apiError(error, "The orders did not load. Try again."));
  }
});

export const updateOrderStatus = createAsyncThunk("orders/updateOrderStatus", async ({ orderId, status }, { rejectWithValue }) => {
  try {
    return (await adminApi.patch(`/orders/${encodeURIComponent(orderId)}/status`, null, { params: { status } })).data;
  } catch (error) {
    return rejectWithValue(apiError(error, "The status was not changed. Try again."));
  }
});

const saveOrder = (state, action) => {
  const index = state.orders.findIndex((order) => order.orderId === action.payload.orderId);
  if (index === -1) state.orders.unshift(action.payload);
  else state.orders[index] = action.payload;
};

const orderSlice = createSlice({
  name: "orders",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(placeOrder.fulfilled, saveOrder)
      .addCase(fetchOrder.fulfilled, saveOrder)
      .addCase(cancelOrder.fulfilled, saveOrder)
      .addCase(fetchOrdersByUser.pending, (state) => {
        state.ordersError = null;
      })
      .addCase(fetchOrdersByUser.fulfilled, (state, action) => {
        state.orders = action.payload;
        state.ordersOf = action.meta.arg;
      })
      .addCase(fetchOrdersByUser.rejected, (state, action) => {
        state.ordersError = action.payload || "Your orders did not load. Try again.";
      })
      .addCase(updateOrderStatus.fulfilled, (state, action) => {
        state.allOrders = state.allOrders.map((order) => (order.orderId === action.payload.orderId ? action.payload : order));
      })
      .addCase(fetchAllOrders.fulfilled, (state, action) => {
        state.allOrders = action.payload;
        state.allOrdersAt = Date.now();
        state.allOrdersError = null;
      })
      .addCase(fetchAllOrders.rejected, (state, action) => {
        state.allOrdersError = action.payload;
      });
  },
});

export default orderSlice.reducer;
