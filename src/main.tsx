import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { InventoryProvider } from './context/InventoryContext';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <InventoryProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </InventoryProvider>
    </AuthProvider>
  </React.StrictMode>
);
