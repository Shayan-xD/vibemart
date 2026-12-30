import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { apiError } from "../app/apiError";
import { getToken } from "../app/session";
import { addOrderNotification } from "./notificationSlice";

const API = "http://localhost:8080/api";
const auth = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

const initialState = {
  orders: [], // the shopper's own orders
  ordersOf: null, // whose orders these are, once they have loaded
  ordersError: null,
  allOrders: [], // every order, for the admin screen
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

// Async thunk for fetching all orders
export const fetchAllOrders = createAsyncThunk(
  "orders/fetchAllOrders",
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch("http://localhost:8080/api/orders/getAllOrders", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      let result;
      try {
        result = await response.json();
      } catch {
        const text = await response.text();
        return rejectWithValue(text || "Failed to fetch all orders");
      }

      if (!response.ok) {
        return rejectWithValue(result?.message || "Failed to fetch all orders");
      }

      return result;
    } catch (error) {
      return rejectWithValue(error.message || "Failed to fetch all orders");
    }
  }
);

// Async thunk for updating order status
export const updateOrderStatusWithNotification = createAsyncThunk(
  "orders/updateOrderStatusWithNotification",
  async ({ orderId, status }, { dispatch, getState, rejectWithValue }) => {
    try {
      const state = getState();
      const order = state.orders.allOrders.find((o) => o.orderId === orderId) || 
                   state.orders.orders.find((o) => o.orderId === orderId);

      if (!order) {
        throw new Error("Order not found");
      }

      const response = await fetch(`http://localhost:8080/api/orders/${orderId}/status?status=${status}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });

      let result;
      try {
        result = await response.json();
      } catch {
        const text = await response.text();
        return rejectWithValue(text || "Failed to update order status");
      }

      if (!response.ok) {
        return rejectWithValue(result?.message || "Failed to update order status");
      }

      // Add notification
      dispatch(
        addOrderNotification({
          userEmail: order.userEmail,
          orderId,
          totalAmount: order.totalAmount,
          status,
        })
      );

      return result;
    } catch (error) {
      return rejectWithValue(error.message || "Failed to update order status");
    }
  }
);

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
      .addCase(updateOrderStatusWithNotification.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateOrderStatusWithNotification.fulfilled, (state, action) => {
        const updatedOrder = action.payload;
        
        // Update in orders array (user-specific)
        const orderIndex = state.orders.findIndex((o) => o.orderId === updatedOrder.orderId);
        if (orderIndex !== -1) {
          state.orders[orderIndex] = { ...state.orders[orderIndex], ...updatedOrder };
        }
        
        // Update in allOrders array (admin view)
        const allOrderIndex = state.allOrders.findIndex((o) => o.orderId === updatedOrder.orderId);
        if (allOrderIndex !== -1) {
          state.allOrders[allOrderIndex] = { ...state.allOrders[allOrderIndex], ...updatedOrder };
        }
        
        state.loading = false;
      })
      .addCase(updateOrderStatusWithNotification.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to update order status";
      })
      .addCase(fetchAllOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllOrders.fulfilled, (state, action) => {
        state.allOrders = action.payload;
        state.loading = false;
      })
      .addCase(fetchAllOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch all orders";
      });
  },
});

export default orderSlice.reducer;
