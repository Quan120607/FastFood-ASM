<script setup>
import { useAuthStore } from '@/stores/auth'
import { RouterLink, useRouter } from 'vue-router'
import Cart from './Cart.vue'
import { computed } from 'vue'

const auth = useAuthStore()
const router = useRouter()

const logout = () => {
  auth.logout()
  router.push('/')
}
</script>

<template>
  <header class="modern-header">
    <div class="header-container">
      <RouterLink to="/" class="logo">
        <i class="fas fa-hamburger logo-icon"></i>
        <span class="logo-text">FastFood</span>
      </RouterLink>

      <nav class="desktop-nav">
        <RouterLink to="/" class="nav-link" active-class="active">
          Trang chủ 
        </RouterLink>
        <RouterLink to="/order" class="nav-link" active-class="active">
          Đơn hàng
        </RouterLink>
        <RouterLink v-if="auth.userRole === 'Admin'" to="/dashboard" class="nav-link" active-class="active">
          Quản trị
        </RouterLink>
      </nav>

      <div class="right-actions">
        <div class="cart-wrapper">
          <Cart />
        </div>

        <div v-if="!auth.isLogin" class="auth-buttons">
          <RouterLink to="/login" class="btn btn-ghost">Đăng nhập</RouterLink>
          <RouterLink to="/login" v-if="computed" class="btn btn-primary">Đăng ký</RouterLink>
        </div>

        <div v-else class="user-menu">
          <div class="user-trigger">
            <div class="avatar">
              {{ auth.userName?.[0]?.toUpperCase() || 'U' }}
            </div>
            <span class="username">{{ auth.userName }}</span>
            <i class="fas fa-chevron-down arrow"></i>
          </div>

          <div class="dropdown-menu">
            <div class="dropdown-header">
              <span class="greeting">Xin chào, {{ auth.userName }}</span>
            </div>
            <RouterLink to="/profile" class="dropdown-item">
              <i class="fas fa-user"></i> Hồ sơ
            </RouterLink>
            <RouterLink to="/order" class="dropdown-item">
              <i class="fas fa-history"></i> Lịch sử đơn
            </RouterLink>
            <div class="divider"></div>
            <button @click="logout" class="dropdown-item logout">
              <i class="fas fa-sign-out-alt"></i> Đăng xuất
            </button>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
/* --- Header Layout --- */
.modern-header {
  background-color: #ffffff;
  height: 70px;
  position: sticky;
  top: 0;
  z-index: 1000;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
  display: flex;
  align-items: center;
}

.header-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* --- Logo --- */
.logo {
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo-icon {
  font-size: 28px;
  color: #ff5722;
}

.logo-text {
  font-size: 22px;
  font-weight: 800;
  color: #333;
  letter-spacing: -0.5px;
}

/* --- Navigation --- */
.desktop-nav {
  display: flex;
  gap: 40px;
}

.nav-link {
  text-decoration: none;
  font-size: 16px;
  font-weight: 500;
  color: #666;
  position: relative;
}

.nav-link:hover,
.nav-link.active {
  color: #ff5722;
}

.nav-link:hover::after,
.nav-link.active::after {
  width: 100%;
}

/* --- Right Actions & Buttons --- */
.right-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.cart-wrapper {
  margin-right: 10px;
}

.auth-buttons {
  display: flex;
  gap: 12px;
}

.btn {
  text-decoration: none;
  padding: 8px 20px;
  border-radius: 50px;
  font-weight: 600;
  font-size: 14px;
  transition: all 0.3s ease;
}

.btn-ghost {
  color: #666;
  background: transparent;
}

.btn-ghost:hover {
  color: #ff5722;
  background: rgba(255, 87, 34, 0.1);
}

.btn-primary {
  background: #ff5722;
  color: white;
  box-shadow: 0 4px 10px rgba(255, 87, 34, 0.3);
}

.btn-primary:hover {
  background: #f4511e;
  transform: translateY(-1px);
  box-shadow: 0 6px 15px rgba(255, 87, 34, 0.4);
}

/* --- User Menu (Dropdown) --- */
.user-menu {
  position: relative;
  padding: 5px 0;
}

.user-trigger {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 4px 12px;
  border-radius: 30px;
  transition: background 0.3s;
}

.user-trigger:hover {
  background-color: #f5f5f5;
}

.avatar {
  width: 32px;
  height: 32px;
  background: linear-gradient(135deg, #ff5722, #ff9a8b);
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 14px;
}

.username {
  font-weight: 600;
  color: #333;
  font-size: 14px;
}

.arrow {
  font-size: 12px;
  color: #999;
}

/* Dropdown styling */
.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  width: 220px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  padding: 8px;
  opacity: 0;
  visibility: hidden;
  transform: translateY(10px);
  transition: all 0.3s ease;
  border: 1px solid #f0f0f0;
}

/* Logic hiện dropdown */
.user-menu:hover .dropdown-menu {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
  display: block;
}

.dropdown-header {
  padding: 8px 12px;
  color: #999;
  font-size: 12px;
  font-weight: 500;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  text-decoration: none;
  color: #444;
  font-size: 14px;
  border-radius: 8px;
  transition: background 0.2s;
  border: none;
  background: none;
  width: 100%;
  text-align: left;
  cursor: pointer;
}

.dropdown-item i {
  width: 16px;
  color: #888;
}

.dropdown-item:hover {
  background-color: #fff8f6;
  color: #ff5722;
}

.dropdown-item:hover i {
  color: #ff5722;
}

.dropdown-item.logout {
  color: #e53935;
}

.dropdown-item.logout:hover {
  background-color: #ffebee;
}

.divider {
  height: 1px;
  background-color: #eee;
  margin: 6px 0;
}
</style>