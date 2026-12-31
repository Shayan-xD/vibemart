import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { apiError } from '../app/apiError';
import { addCartNotification } from './notificationSlice';
import { auth } from '../app/session';
import { stockMoved } from './productSlice';

// Base URL for the backend API
const API_BASE_URL = 'http://localhost:8080/api/carts';
const cartOf = (email) => `${API_BASE_URL}/${encodeURIComponent(email)}`;

const initialState = {
  cartItemList: [],
  taxRate: 0.08,
  status: 'idle',
  error: null,
  countHeld: false // the cart icon keeps its old number until the flying photo lands
};

// Helper function to ensure price is a number
const ensureNumberPrice = (price) => {
  if (typeof price === 'number') return price;
  if (typeof price === 'string') {
    const num = parseFloat(price.replace(/[^0-9.-]/g, ''));
    return isNaN(num) ? 0 : num;
  }
  return 0;
};

// Helper function to normalize cart item from backend
const normalizeCartItem = (item) => {
  console.log('normalizeCartItem: Normalizing item', item);
  return {
    productId: Number(item.productId) || 0,
    name: item.name || 'Unknown Product',
    price: ensureNumberPrice(item.price),
    quantity: Number(item.quantity) || 0,
    image: item.image || '',
    addedAt: item.addedAt || new Date().toISOString()
  };
};

// Async thunk for adding an item to the cart
export const addItemToCart = createAsyncThunk(
  'cart/addItemToCart',
  async ({ userEmail, productId, name, price, quantity, image, addedAt }, { rejectWithValue }) => {
    try {
      console.log('addItemToCart: Sending request to POST /api/carts/{userEmail}/items', {
        userEmail,
        itemDTO: { productId, name, price, quantity, image }
      });
      const response = await axios.post(`${cartOf(userEmail)}/items`, {
        productId: Number(productId),
        name: name || 'Unknown Product',
        price: ensureNumberPrice(price),
        quantity: Number(quantity),
        image: image || '',
        addedAt: addedAt || new Date().toISOString()
      }, auth());
      console.log('addItemToCart: API response', response.data);
      return response.data; // { userEmail, cartItems }
    } catch (error) {
      console.error('addItemToCart: Error', error.response?.data || error.message);
      return rejectWithValue(apiError(error, 'This was not added to your cart. Try again.'));
    }
  }
);

// Async thunk for updating item quantity
export const updateItemQuantity = createAsyncThunk(
  'cart/updateItemQuantity',
  async ({ userEmail, productId, quantity }, { rejectWithValue }) => {
    try {
      console.log('updateItemQuantity: Sending request to PUT /api/carts/{userEmail}/items/{productId}', { quantity });
      const response = await axios.put(
        `${cartOf(userEmail)}/items/${Number(productId)}?quantity=${quantity}`,
        null,
        auth()
      );
      console.log('updateItemQuantity: API response', response.data);
      return response.data; // { userEmail, cartItems }
    } catch (error) {
      console.error('updateItemQuantity: Error', error.response?.data || error.message);
      return rejectWithValue(apiError(error, 'The quantity was not changed. Try again.'));
    }
  }
);

// Async thunk for removing an item from the cart
export const removeItemFromCart = createAsyncThunk(
  'cart/removeItemFromCart',
  async ({ userEmail, productId }, { rejectWithValue }) => {
    try {
      console.log('removeItemFromCart: Sending request to DELETE /api/carts/{userEmail}/items/{productId}');
      const response = await axios.delete(`${cartOf(userEmail)}/items/${Number(productId)}`, auth());
      console.log('removeItemFromCart: API response', response.data);
      return response.data; // { userEmail, cartItems }
    } catch (error) {
      console.error('removeItemFromCart: Error', error.response?.data || error.message);
      return rejectWithValue(apiError(error, 'This was not removed. Try again.'));
    }
  }
);

// Async thunk for clearing a user's cart
export const clearCart = createAsyncThunk(
  'cart/clearCart',
  async (userEmail, { rejectWithValue }) => {
    try {
      console.log('clearCart: Sending request to DELETE /api/carts/{userEmail}');
      await axios.delete(cartOf(userEmail), auth());
      console.log('clearCart: Cart cleared for', userEmail);
      return userEmail;
    } catch (error) {
      console.error('clearCart: Error', error.response?.data || error.message);
      return rejectWithValue(error.response?.data?.message || 'Failed to clear cart');
    }
  }
);

// Async thunk for fetching a user's cart
export const fetchCartByUserEmail = createAsyncThunk(
  'cart/fetchCartByUserEmail',
  async (userEmail, { rejectWithValue }) => {
    try {
      console.log('fetchCartByUserEmail: Sending request to GET /api/carts/{userEmail}');
      const response = await axios.get(cartOf(userEmail), auth());
      console.log('fetchCartByUserEmail: API response', response.data);
      return response.data; // { userEmail, cartItems }
    } catch (error) {
      console.error('fetchCartByUserEmail: Error', error.response?.data || error.message);
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch cart');
    }
  }
);

// Thunk action to add item to cart with notification and stock reduction
export const addItemToCartWithNotification = (itemData) => async (dispatch, getState) => {
  try {
    const { userEmail, name, quantity = 1, productId } = itemData;

    // Check stock availability
    const state = getState();
    const product = state.products.productList.find((p) => p.id === Number(productId));

    if (!product || product.stockQuantity < quantity) {
      throw new Error('Not enough stock available');
    }

    // Add to cart via API
    const result = await dispatch(
      addItemToCart({
        ...itemData,
        productId: Number(productId),
        price: ensureNumberPrice(itemData.price)
      })
    ).unwrap();

    dispatch(stockMoved({ productId, quantity }));

    // Show success notification
    dispatch(
      addCartNotification({
        userEmail,
        productName: name,
        action: 'added',
        quantity,
        productId: Number(productId)
      })
    );

    return result; // Return CartDTO
  } catch (error) {
    console.error('addItemToCartWithNotification: Error', error);
    throw error; // Let the caller handle the error
  }
};

// Thunk action to update item quantity with notification
export const updateItemQuantityWithNotification = (updateData) => async (dispatch, getState) => {
  const { userEmail, productId, quantity } = updateData;

  // Get current item to check if it exists
  const state = getState();
  const userCart = state.cart.cartItemList.find((cart) => cart.userEmail === userEmail);
  const item = userCart?.cart.find((item) => item.productId === Number(productId));

  if (item) {
    const oldQuantity = item.quantity;

    // Update quantity via API
    await dispatch(updateItemQuantity({ ...updateData, productId: Number(productId) })).unwrap();

    // Add notification if quantity changed significantly or item was removed
    if (quantity <= 0) {
      dispatch(
        addCartNotification({
          userEmail,
          productName: item.name,
          action: 'removed',
          quantity: 0,
          productId: Number(productId)
        })
      );
    } else if (Math.abs(quantity - oldQuantity) > 0) {
      dispatch(
        addCartNotification({
          userEmail,
          productName: item.name,
          action: 'updated',
          quantity,
          productId: Number(productId)
        })
      );
    }
  }
};

// Thunk action to remove item with notification
export const removeItemFromCartWithNotification = (removeData) => async (dispatch, getState) => {
  const { userEmail, productId } = removeData;

  // Get item name before removing
  const state = getState();
  const userCart = state.cart.cartItemList.find((cart) => cart.userEmail === userEmail);
  const item = userCart?.cart.find((item) => item.productId === Number(productId));

  if (item) {
    // Remove item via API
    await dispatch(removeItemFromCart({ ...removeData, productId: Number(productId) })).unwrap();

    // Add notification
    dispatch(
      addCartNotification({
        userEmail,
        productName: item.name,
        action: 'removed',
        quantity: 0,
        productId: Number(productId)
      })
    );
  }
};

// The server moves the stock together with the cart. `stockMoved` only updates the numbers on the page.
export const setCartItemQuantity = ({ userEmail, item, quantity }) => async (dispatch) => {
  const { productId } = item;
  await dispatch(updateItemQuantity({ userEmail, productId, quantity })).unwrap();
  dispatch(stockMoved({ productId, quantity: quantity - item.quantity }));
};

export const removeCartItem = ({ userEmail, item }) => async (dispatch) => {
  await dispatch(removeItemFromCart({ userEmail, productId: item.productId })).unwrap();
  dispatch(stockMoved({ productId: item.productId, quantity: -item.quantity }));
};

// Undo for removeCartItem
export const restoreCartItem = ({ userEmail, item }) => async (dispatch) => {
  await dispatch(addItemToCart({ ...item, userEmail })).unwrap();
  dispatch(stockMoved({ productId: item.productId, quantity: item.quantity }));
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    setTaxRate: (state, action) => {
      state.taxRate = action.payload;
    },
    holdCartCount: (state, action) => {
      state.countHeld = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      // Handle addItemToCart
      .addCase(addItemToCart.pending, (state) => {
        state.status = 'loading';
        state.error = null;
        console.log('addItemToCart: Pending');
      })
      .addCase(addItemToCart.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.error = null;
        const cartDTO = action.payload;
        const userCart = state.cartItemList.find((cart) => cart.userEmail === cartDTO.userEmail);
        const normalizedCartItems = Array.isArray(cartDTO.cartItems)
          ? cartDTO.cartItems.map(normalizeCartItem)
          : [];
        if (userCart) {
          userCart.cart = normalizedCartItems;
        } else {
          state.cartItemList.push({
            userEmail: cartDTO.userEmail,
            cart: normalizedCartItems
          });
        }
        console.log('addItemToCart: Fulfilled', state.cartItemList);
      })
      .addCase(addItemToCart.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
        console.error('addItemToCart: Rejected', action.payload);
      })
      // Handle updateItemQuantity
      .addCase(updateItemQuantity.pending, (state) => {
        state.status = 'loading';
        state.error = null;
        console.log('updateItemQuantity: Pending');
      })
      .addCase(updateItemQuantity.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.error = null;
        const cartDTO = action.payload;
        const userCart = state.cartItemList.find((cart) => cart.userEmail === cartDTO.userEmail);
        if (userCart) {
          userCart.cart = Array.isArray(cartDTO.cartItems)
            ? cartDTO.cartItems.map(normalizeCartItem)
            : [];
        }
        console.log('updateItemQuantity: Fulfilled', state.cartItemList);
      })
      .addCase(updateItemQuantity.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
        console.error('updateItemQuantity: Rejected', action.payload);
      })
      // Handle removeItemFromCart
      .addCase(removeItemFromCart.pending, (state) => {
        state.status = 'loading';
        state.error = null;
        console.log('removeItemFromCart: Pending');
      })
      .addCase(removeItemFromCart.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.error = null;
        const cartDTO = action.payload;
        const userCart = state.cartItemList.find((cart) => cart.userEmail === cartDTO.userEmail);
        if (userCart) {
          userCart.cart = Array.isArray(cartDTO.cartItems)
            ? cartDTO.cartItems.map(normalizeCartItem)
            : [];
        }
        console.log('removeItemFromCart: Fulfilled', state.cartItemList);
      })
      .addCase(removeItemFromCart.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
        console.error('removeItemFromCart: Rejected', action.payload);
      })
      // Handle clearCart
      .addCase(clearCart.pending, (state) => {
        state.status = 'loading';
        state.error = null;
        console.log('clearCart: Pending');
      })
      .addCase(clearCart.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.error = null;
        const userEmail = action.payload;
        const userCart = state.cartItemList.find((cart) => cart.userEmail === userEmail);
        if (userCart) {
          userCart.cart = [];
        }
        console.log('clearCart: Fulfilled', state.cartItemList);
      })
      .addCase(clearCart.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
        console.error('clearCart: Rejected', action.payload);
      })
      // Handle fetchCartByUserEmail
      .addCase(fetchCartByUserEmail.pending, (state) => {
        state.status = 'loading';
        state.error = null;
        console.log('fetchCartByUserEmail: Pending');
      })
      .addCase(fetchCartByUserEmail.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.error = null;
        const cartDTO = action.payload;
        const userCart = state.cartItemList.find((cart) => cart.userEmail === cartDTO.userEmail);
        const normalizedCartItems = Array.isArray(cartDTO.cartItems)
          ? cartDTO.cartItems.map(normalizeCartItem)
          : [];
        if (userCart) {
          userCart.cart = normalizedCartItems;
        } else {
          state.cartItemList.push({
            userEmail: cartDTO.userEmail,
            cart: normalizedCartItems
          });
        }
        console.log('fetchCartByUserEmail: Fulfilled', state.cartItemList);
      })
      .addCase(fetchCartByUserEmail.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
        console.error('fetchCartByUserEmail: Rejected', action.payload);
      });
  }
});

export const { setTaxRate, holdCartCount } = cartSlice.actions;

export default cartSlice.reducer;