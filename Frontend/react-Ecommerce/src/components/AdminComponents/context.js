import { createContext, useContext } from 'react';

// { theme, toast(message, tone), openOrder(orderId) }
export const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);
