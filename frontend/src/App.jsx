import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import CartCheckout from './pages/CartCheckout';
import Orders from './pages/Orders';
import Profile from './pages/Profile';
import Directory from './pages/Directory';
import Documents from './pages/Documents';
import Integrations from './pages/Integrations';
import SupportPortal from './pages/SupportPortal';
import AdminDashboard from './pages/AdminDashboard';
import AuditLogs from './pages/AuditLogs';
import Inventory from './pages/Inventory';
import Subscriptions from './pages/Subscriptions';
import Employees from './pages/Employees';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/products" element={<Products />} />
              <Route path="/products/:id" element={<ProductDetail />} />
              <Route path="/cart" element={<CartCheckout />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/directory" element={<Directory />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/integrations" element={<Integrations />} />
              <Route path="/support" element={<SupportPortal />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/subscriptions" element={<Subscriptions />} />
              <Route path="/employees" element={<Employees />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/audit-logs" element={<AuditLogs />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </CartProvider>
      </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
