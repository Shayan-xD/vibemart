import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { apiError } from '../app/apiError';
import { clearSession, getToken, loadSession, saveSession } from '../app/session';

const savedUser = loadSession();

const initialState = {
  users: [],
  isAuthenticated: Boolean(savedUser),
  logInEmail: savedUser?.email || '',
  logInName: savedUser?.name || '',
  userImage : '',
  error: null
};

// Async thunks for API calls
export const login = createAsyncThunk('user/login', async ({ email, password }, { rejectWithValue }) => {
  try {
    const response = await axios.post('http://localhost:8080/api/users/login', { email, password });
    saveSession(response.data.user, response.data.token);
    return response.data;
  } catch (error) {
    return rejectWithValue(apiError(error, 'We could not log you in. Try again.'));
  }
});

// After a refresh: asks the server who the saved token belongs to.
export const restoreSession = createAsyncThunk(
  'user/restoreSession',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get('http://localhost:8080/api/users/me', {
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      saveSession(response.data);
      return response.data;
    } catch (error) {
      if (error.response?.status === 401) clearSession();
      return rejectWithValue({ expired: error.response?.status === 401, message: apiError(error, 'Could not check your login') });
    }
  },
  { condition: () => Boolean(getToken()) }
);

export const RegisterUser = createAsyncThunk('user/RegisterUser', async (userData, { rejectWithValue }) => {
  try {
    const response = await axios.post('http://localhost:8080/api/users', userData);
    return response.data;
  } catch (error) {
    return rejectWithValue(apiError(error, 'Your account was not created. Try again.'));
  }
});

export const UpdateUser = createAsyncThunk('user/UpdateUser', async (userData, { rejectWithValue }) => {
  try {
    const response = await axios.put(`http://localhost:8080/api/users/${userData.id}`, userData, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'User not found');
  }
});

// Saves the name, the shipping address, or both, for the person who is logged in
export const saveProfile = createAsyncThunk('user/saveProfile', async (changes, { getState, rejectWithValue }) => {
  try {
    const { users, logInEmail } = getState().users;
    const id = users.find((user) => user.email === logInEmail)?.id ?? loadSession()?.id;
    const response = await axios.patch(`http://localhost:8080/api/users/${id}/name-address`, changes, {
      headers: { Authorization: `Bearer ${getToken()}` }
    });
    saveSession(response.data);
    return response.data;
  } catch (error) {
    return rejectWithValue(apiError(error, 'Your changes were not saved. Try again.'));
  }
});

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    LogOut(state) {
      state.isAuthenticated = false;
      state.logInEmail = '';
      state.logInName = '';
      state.userImage = '';
      state.error = null;
      clearSession();
    },
    ClearError(state) {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.fulfilled, (state, action) => {
        state.isAuthenticated = true;
        state.logInEmail = action.payload.user.email;
        state.logInName = action.payload.user.name;
        state.userImage = action.payload.user.image;
        state.error = null;
        
        // CRITICAL FIX: Add the logged-in user to the users array with their ID
        const userExists = state.users.some(user => user.id === action.payload.user.id);
        if (!userExists && action.payload.user.id) {
          state.users.push(action.payload.user);
        }
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        const user = action.payload;
        state.isAuthenticated = true;
        state.logInEmail = user.email;
        state.logInName = user.name;
        state.userImage = user.image;
        state.users = [...state.users.filter(u => u.id !== user.id), user];
      })
      .addCase(restoreSession.rejected, (state, action) => {
        // Keep the login if the server is only unreachable
        if (action.payload?.expired) {
          state.isAuthenticated = false;
          state.logInEmail = '';
          state.logInName = '';
          state.userImage = '';
        }
      })
      .addCase(login.rejected, (state, action) => {
        state.isAuthenticated = false;
        state.logInEmail = '';
        state.logInName = '';
        state.error = action.payload;
      })
      .addCase(RegisterUser.fulfilled, (state, action) => {
        state.users.push(action.payload);
        state.error = null;
      })
      .addCase(RegisterUser.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(UpdateUser.fulfilled, (state, action) => {
        const updatedUser = action.payload;
        const userIndex = state.users.findIndex(user => user.id === updatedUser.id);
        if (userIndex !== -1) {
          state.users[userIndex] = updatedUser;
        } else {
          state.users.push(updatedUser);
        }
        if (state.logInEmail === updatedUser.email) {
          state.logInName = updatedUser.name;
        }
        state.error = null;
      })
      .addCase(UpdateUser.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(saveProfile.fulfilled, (state, action) => {
        const user = action.payload;
        state.logInName = user.name;
        state.users = [...state.users.filter(u => u.id !== user.id), user];
      });
  }
});

export const { LogOut, ClearError } = userSlice.actions;

export default userSlice.reducer;