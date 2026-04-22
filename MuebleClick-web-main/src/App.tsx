import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Home } from './pages/Home';
import { MuebleriaDetail } from './pages/MuebleriaDetail';
import { Cart } from './pages/Cart';
import { Wishlist } from './pages/Wishlist';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Profile } from './pages/Profile';
import { AgregarProducto } from './pages/AgregarProducto';
import { AgregarMuebleria } from './pages/AgregarMuebleria';
import { Checkout } from './pages/Checkout';
import { MisPedidos } from './pages/MisPedidos';
import { AnalisisVentas } from './pages/AnalisisVentas';
import { ProtectedRoute } from './components/ProtectedRoute';
import './App.css';

function App() {
  return (
    <div className="App">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/muebleria/:id" element={<MuebleriaDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/agregar-producto" element={
            <ProtectedRoute>
              <AgregarProducto />
            </ProtectedRoute>
          } />
          <Route path="/checkout" element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          } />
          <Route path="/pedidos" element={
            <ProtectedRoute>
              <MisPedidos />
            </ProtectedRoute>
          } />
          <Route path="/orders" element={
            <ProtectedRoute>
              <MisPedidos />
            </ProtectedRoute>
          } />
          <Route path="/agregar-muebleria" element={
            <ProtectedRoute>
              <AgregarMuebleria />
            </ProtectedRoute>
          } />
          <Route path="/analisis-ventas" element={
            <ProtectedRoute>
              <AnalisisVentas />
            </ProtectedRoute>
          } />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;
