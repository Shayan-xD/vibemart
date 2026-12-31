import { createContext, useContext } from 'react';

// { theme, toast(message, tone), open(kind, id) }
export const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);
