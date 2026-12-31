import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { apiError } from '../app/apiError';
import { auth } from '../app/session';
import { LogOut } from './userSlice';

const API_BASE_URL = 'http://localhost:8080/api/notifications';

const forUser = (email) => `${API_BASE_URL}/user/${encodeURIComponent(email)}`;

export const fetchUserNotifications = createAsyncThunk(
  'notifications/fetchUserNotifications',
  async (userEmail, { rejectWithValue }) => {
    try {
      return (await axios.get(forUser(userEmail), auth())).data;
    } catch (error) {
      return rejectWithValue(apiError(error, 'Could not load your notifications'));
    }
  }
);

export const addNotification = createAsyncThunk(
  'notifications/addNotification',
  async ({ type, title, message, userEmail, data }, { rejectWithValue }) => {
    try {
      // The API stores "data" as text
      const payload = { type, title, message, userEmail, data: JSON.stringify(data || {}) };
      return (await axios.post(API_BASE_URL, payload, auth())).data;
    } catch (error) {
      return rejectWithValue(apiError(error, 'Could not save the notification'));
    }
  }
);

export const markAsRead = createAsyncThunk(
  'notifications/markAsRead',
  async (id, { rejectWithValue }) => {
    try {
      await axios.patch(`${API_BASE_URL}/${id}/read`, null, auth());
      return id;
    } catch (error) {
      return rejectWithValue(apiError(error, 'Could not mark the notification as read'));
    }
  }
);

export const markAllAsRead = createAsyncThunk(
  'notifications/markAllAsRead',
  async (userEmail, { rejectWithValue }) => {
    try {
      await axios.patch(`${forUser(userEmail)}/read-all`, null, auth());
      return userEmail;
    } catch (error) {
      return rejectWithValue(apiError(error, 'Could not mark notifications as read'));
    }
  }
);

export const removeNotification = createAsyncThunk(
  'notifications/removeNotification',
  async (id, { rejectWithValue }) => {
    try {
      await axios.delete(`${API_BASE_URL}/${id}`, auth());
      return id;
    } catch (error) {
      return rejectWithValue(apiError(error, 'Could not delete the notification'));
    }
  }
);

export const clearUserNotifications = createAsyncThunk(
  'notifications/clearUserNotifications',
  async (userEmail, { rejectWithValue }) => {
    try {
      await axios.delete(forUser(userEmail), auth());
      return userEmail;
    } catch (error) {
      return rejectWithValue(apiError(error, 'Could not clear your notifications'));
    }
  }
);

const ORDER_TEXT = {
  pending: ['Order received', (id) => `Order #${id} is waiting for payment confirmation.`],
  confirmed: ['Order confirmed', (id) => `Payment for order #${id} is confirmed.`],
  processing: ['Order being prepared', (id) => `Order #${id} is being prepared.`],
  shipped: ['Order shipped', (id) => `Order #${id} has been shipped.`],
  delivered: ['Order delivered', (id) => `Order #${id} has been delivered.`],
  cancelled: ['Order cancelled', (id) => `Order #${id} has been cancelled.`],
};

const CART_TEXT = {
  added: ['Added to cart', (name, quantity) => `${quantity > 1 ? `${quantity} × ` : ''}${name} added to your cart.`],
  updated: ['Cart updated', (name, quantity) => `${name} quantity changed to ${quantity}.`],
  removed: ['Removed from cart', (name) => `${name} removed from your cart.`],
};

export const addOrderNotification = ({ userEmail, orderId, totalAmount, status }) => {
  const shortId = String(orderId).slice(0, 8);
  const [title, text] = ORDER_TEXT[status] || ['Order updated', (id) => `Order #${id} is now ${status}.`];
  return addNotification({
    type: 'order', title, message: text(shortId), userEmail, data: { orderId, totalAmount, status },
  });
};

export const addCartNotification = ({ userEmail, productId, productName, action, quantity }) => {
  const [title, text] = CART_TEXT[action];
  return addNotification({
    type: 'cart', title, message: text(productName, quantity), userEmail, data: { productId, action, quantity },
  });
};

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: { notifications: [] }, // newest first
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserNotifications.fulfilled, (state, action) => {
        state.notifications = action.payload;
      })
      .addCase(addNotification.fulfilled, (state, action) => {
        if (!state.notifications.some((n) => n.id === action.payload.id)) {
          state.notifications.unshift(action.payload);
        }
      })
      .addCase(markAsRead.fulfilled, (state, action) => {
        const notification = state.notifications.find((n) => n.id === action.payload);
        if (notification) notification.read = true;
      })
      .addCase(markAllAsRead.fulfilled, (state, action) => {
        state.notifications.forEach((n) => {
          if (n.userEmail === action.payload) n.read = true;
        });
      })
      .addCase(removeNotification.fulfilled, (state, action) => {
        state.notifications = state.notifications.filter((n) => n.id !== action.payload);
      })
      .addCase(clearUserNotifications.fulfilled, (state, action) => {
        state.notifications = state.notifications.filter((n) => n.userEmail !== action.payload);
      })
      .addCase(LogOut, (state) => {
        state.notifications = [];
      });
  },
});

export default notificationSlice.reducer;
