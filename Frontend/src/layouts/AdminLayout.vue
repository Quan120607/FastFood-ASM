<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

// Xác định menu đang active
const activeMenu = computed(() => {
  const path = route.path
  if (path.includes('users')) return 'users'
  if (path.includes('orders')) return 'orders'
  if (path.includes('combos')) return 'combos'
  if (path.includes('fastfood')) return 'fastfood'
  return 'dashboard'
})

// Tiêu đề trang
const pageTitle = computed(() => {
  switch (activeMenu.value) {
    case 'users': return 'Quản lý Người dùng'
    case 'orders': return 'Quản lý Đơn hàng'
    case 'combos': return 'Quản lý Combo'
    case 'fastfood': return 'Quản lý Món ăn'
    default: return 'Tổng quan'
  }
})

const logout = () => {
  if (confirm('Bạn có chắc muốn đăng xuất?')) {
    localStorage.removeItem('token') // xóa token nếu có
    router.push('/login')
  }
}
</script>

<template>
  <div class="admin-layout">

    <!-- SIDEBAR BÊN TRÁI -->
    <aside class="sidebar">
      <nav class="menu">
        <router-link to="/dashboard/users" class="menu-item" :class="{ active: activeMenu === 'users' }">
          <i class="fas fa-users mr-3"></i> Người dùng
        </router-link>
        <router-link to="/dashboard/orders" class="menu-item" :class="{ active: activeMenu === 'orders' }">
          <i class="fas fa-shopping-bag mr-3"></i> Đơn hàng
        </router-link>
        <router-link to="/dashboard/combos" class="menu-item" :class="{ active: activeMenu === 'combos' }">
          <i class="fas fa-th-large mr-3"></i> Combo
        </router-link>
        <router-link to="/dashboard/fastfood" class="menu-item" :class="{ active: activeMenu === 'fastfood' }">
          <i class="fas fa-hamburger mr-3"></i> Món ăn
        </router-link>
      </nav>
    </aside>

    <!-- MAIN CONTENT -->
    <div class="main-content">
      
      <!-- TOPBAR CỐ ĐỊNH -->
      <header class="topbar">
        <h1>{{ pageTitle }}</h1>
        <button @click="logout" class="logout-btn">
          <i class="fas fa-sign-out-alt"></i> Đăng xuất
        </button>
      </header>

      <!-- NỘI DUNG CHÍNH (đẩy xuống dưới topbar) -->
      <main class="content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 200vh;
  background: #f1f5f9;
  font-family: "Inter", system-ui, sans-serif;
}

/* ========== SIDEBAR ========== */
.sidebar {
  width: var(--sidebar-width);
  background: white; /* Nền trắng sạch sẽ */
  color: var(--text-dark);
  position: fixed;
  top: 70px;
  left: 0;
  bottom: 0;
  z-index: 100;
  padding: 24px 0;
  box-shadow: 2px 0 10px rgba(0,0,0,0.05); /* Bóng nhẹ tinh tế */
  display: flex;
  flex-direction: column;
}
.menu-item {
  display: flex;
  align-items: center;
  padding: 12px 24px;
  margin: 4px 0;
  color: var(--text-light);
  font-weight: 500;
  text-decoration: none;
  transition: all 0.2s ease;
  gap: 12px;
  border-left: 4px solid transparent; /* Tạo không gian cho thanh active */
}

.menu-item i {
  font-size: 16px;
  width: 20px;
  text-align: center;
}

/* ========== MAIN CONTENT ========== */
.main-content {
  margin-left: 260px;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

/* ========== TOPBAR CỐ ĐỊNH ========== */
.topbar {
  position: fixed;
  top: 0;
  left: 260px;
  right: 0;
  height: 78px;
  background: white;
  padding: 0 36px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 4px 20px rgba(0,0,0,0.08);
  z-index: 90;
  border-bottom: 1px solid #e2e8f0;
}

.topbar h1 {
  margin: 0;
  font-size: 28px;
  font-weight: 800;
  color: #1e293b;
}

.logout-btn {
  background: #ef4444;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: 0.25s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.logout-btn:hover {
  background: #dc2626;
  transform: translateY(-2px);
}

/* ========== CONTENT CHÍNH (ĐẨY XUỐNG DƯỚI TOPBAR) ========== */
.content {
  margin-top: 78px;        /* Đẩy xuống dưới topbar */
  padding: 32px;
  flex: 1;
  background: #f8fafc;
  min-height: calc(100vh - 78px);
}

/* ========== CARD ĐƠN HÀNG - 4 NÚT DÍNH ĐÁY ========== */
.order-card {
  display: flex;
  flex-direction: column;
  background: white;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 6px 25px rgba(0,0,0,0.08);
  border: 1px solid #f1f5f9;
  height: 100%;
}

.order-footer {
  margin-top: auto;
  padding: 20px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: flex-end;
}

.actions button {
  min-width: 110px;
  padding: 10px 18px;
  border: none;
  border-radius: 14px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.btn-detail      { background: #3b82f6; color: white; }
.btn-preparing   { background: #3b82f6; color: white; }
.btn-delivering  { background: #f59e0b; color: white; }
.btn-completed   { background: #22c55e; color: white; }
.btn-cancel      { background: #ef4444; color: white; }

.actions button:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(0,0,0,0.2);
}

/* Responsive */
@media (max-width: 992px) {
  .sidebar { width: 80px; }
  .sidebar .logo h2, .menu-item span { display: none; }
  .menu-item { justify-content: center; }
  .main-content, .topbar { margin-left: 80px; left: 80px; }
  .topbar h1 { font-size: 22px; }
}
</style>