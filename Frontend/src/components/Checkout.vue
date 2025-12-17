<script setup>
import api from '@/api';
import { useCartStore } from '@/stores/cart';
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();
const cart = useCartStore();
const cartItems = ref([]);
const orderInfo = ref({
  fullName: '',
  phone: '',
  address: '',
  note: '',
});

const deliveryFee = 20000;
const isPlacing = ref(false);
const notification = ref(null);

const subTotal = computed(() => cartItems.value.reduce((sum, item) => sum + (item.price * item.quantity), 0));
const total = computed(() => subTotal.value + deliveryFee);

const formatPrice = (price) => price?.toLocaleString('vi-VN');

const updateQuantity = (item, change) => {
  const newQty = item.quantity + change;
  if (newQty < 1) return;
  item.quantity = newQty;
};

const removeItem = (item) => {
  cart.removeCart(item.id, item.isCombo, false);
  cartItems.value = cart.isOrder ? cart.cartOrder : cart.cartItem;
};

function mapToOrderItem(item) {
  return {
    itemType: item.isCombo ? 1 : 0,
    fastFoodId: item.isCombo ? null : item.id,
    comboId: item.isCombo ? item.id : null,
    quantity: item.quantity,
    unitPrice: item.price,
    fastFoodName: item.isCombo ? null : item.name,
    comboName: item.isCombo ? item.name : null
  };
}

const placeOrder = async () => {
  if (!orderInfo.value.fullName || !orderInfo.value.phone || !orderInfo.value.address) {
    showNotification('Vui lòng điền đầy đủ thông tin giao hàng!', 'error');
    return;
  }

  const orderItems = cartItems.value.map(mapToOrderItem);
  const orderData = {
    userId: Number(localStorage.getItem("userId")),
    customerName: orderInfo.value.fullName,
    totalAmount: total.value,
    address: orderInfo.value.address,
    phone: orderInfo.value.phone,
    notes: orderInfo.value.note ?? "",
    orderItems: orderItems
  };

  isPlacing.value = true;
  try {
    const res = await api.post("/orders", orderData);
    showNotification('Đặt hàng thành công! Đơn hàng đang được chế biến', 'success');
    setTimeout(() => {
      cart.resetCart();
      cartItems.value = [];
      router.push('/home');
    }, 2200);
  } catch (error) {
    console.error(error);
    showNotification('Đặt hàng thất bại, vui lòng thử lại', 'error');
    isPlacing.value = false;
  }
};

const showNotification = (msg, type = 'success') => {
  notification.value = { message: msg, type };
  setTimeout(() => notification.value = null, 4000);
};

onMounted(() => {
  cartItems.value = cart.isOrder ? cart.cartOrder : cart.cartItem;
});
</script>

<template>
  <div class="page">
    <!-- Header cố định -->
    <header class="header">
      <button @click="router.go(-1)" class="back-btn">
        <i class="fas fa-arrow-left"></i>
      </button>
      <h1>Xác nhận đơn hàng</h1>
    </header>

    <main class="main-content">
      <!-- Giỏ hàng trống -->
      <div v-if="cartItems.length === 0" class="empty-state">
        <img src="https://cdn-icons-png.flaticon.com/512/4555/4555971.png" alt="Empty" />
        <p class="empty-title">Ớ... giỏ hàng trống rồi</p>
        <p class="empty-desc">Thêm món ngon ngay thôi nào!</p>
        <router-link to="/home" class="go-shopping-btn">Chọn món ăn</router-link>
      </div>

      <!-- Có món -->
      <div v-else>
        <!-- Danh sách món -->
        <section class="items-section">
          <div class="section-header">
            <i class="fas fa-receipt"></i>
            <span>{{ cartItems.length }} món trong giỏ</span>
          </div>

          <div class="items-list">
            <div v-for="item in cartItems" :key="item.id" class="item-card">
              <img :src="item.imageUrl" class="item-thumb" />
              <div class="item-info">
                <h3 class="item-name">{{ item.name }}</h3>
                <p v-if="item.isCombo" class="item-combo">
                  {{ item.comboItems?.map(x => x.fastFood?.name || x).join(' • ') }}
                </p>
                <div class="item-price">{{ formatPrice(item.price) }}₫</div>
              </div>

              <div class="item-actions">
                <div class="quantity">
                  <button @click="updateQuantity(item, -1)">–</button>
                  <span>{{ item.quantity }}</span>
                  <button @click="updateQuantity(item, 1)">+</button>
                </div>
                <button @click="removeItem(item)" class="remove-btn">
                  <i class="fas fa-trash-alt"></i>
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- Thông tin giao hàng -->
        <section class="delivery-section">
          <div class="section-header">
            <i class="fas fa-map-marker-alt"></i>
            <span>Thông tin giao hàng</span>
          </div>

          <div class="form-group">
            <input v-model="orderInfo.fullName" placeholder="Họ và tên" required />
            <input v-model="orderInfo.phone" type="tel" placeholder="Số điện thoại" required />
            <input v-model="orderInfo.address" placeholder="Địa chỉ chi tiết" required />
            <textarea v-model="orderInfo.note" rows="2" placeholder="Ghi chú cho shipper (tùy chọn)"></textarea>
          </div>
        </section>

        <!-- Tổng tiền -->
        <section class="payment-section">
          <div class="section-header">
            <i class="fas fa-credit-card"></i>
            <span>Chi tiết thanh toán</span>
          </div>

          <div class="payment-details">
            <div class="row">
              <span>Tạm tính</span>
              <span>{{ formatPrice(subTotal) }}₫</span>
            </div>
            <div class="row">
              <span>Phí vận chuyển</span>
              <span>{{ formatPrice(deliveryFee) }}₫</span>
            </div>
            <div class="row total">
              <strong>Tổng cộng</strong>
              <strong class="highlight">{{ formatPrice(total) }}₫</strong>
            </div>
          </div>
        </section>
      </div>
    </main>

    <!-- Nút đặt hàng cố định dưới cùng -->
    <footer class="footer-cta" v-if="cartItems.length > 0">
      <button 
        class="order-btn" 
        @click="placeOrder" 
        :disabled="isPlacing"
        :class="{ loading: isPlacing }"
      >
        <span v-if="!isPlacing">Đặt hàng ngay • {{ formatPrice(total) }}₫</span>
        <span v-else>Đang gửi đơn...</span>
      </button>
    </footer>

    <!-- Notification toast -->
    <transition name="slide">
      <div v-if="notification" class="toast" :class="notification.type">
        <i :class="notification.type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle'"></i>
        {{ notification.message }}
      </div>
    </transition>
  </div>
</template>

<style scoped>
:root {
  --primary: #ff3b30;
  --primary-dark: #e6332a;
  --accent: #ff9500;
  --bg: #f8f9fa;
  --card: #ffffff;
  --text: #1c1c1e;
  --text-light: #8e8e93;
  --border: #e5e5ea;
}

* { box-sizing: border-box; }

.page {
  min-height: 100vh;
  background: var(--bg);
  padding-bottom: 100px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* Header */
.header {
  position: sticky;
  top: 0;
  background: var(--card);
  padding: 16px 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 1px 0 var(--border);
  z-index: 10;
}
.back-btn {
  background: none;
  border: none;
  font-size: 20px;
  padding: 8px;
  background: #f0f0f0;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
}
.header h1 {
  font-size: 20px;
  font-weight: 700;
  color: var(--text);
  margin: 0;
  flex: 1;
}

/* Main */
.main-content {
  padding: 0 16px 20px;
}

/* Empty state */
.empty-state {
  text-align: center;
  padding: 80px 20px;
}
.empty-state img {
  width: 180px;
  margin-bottom: 24px;
  opacity: 0.8;
}
.empty-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 8px;
}
.empty-desc {
  color: var--text-light;
  margin-bottom: 32px;
}
.go-shopping-btn {
  background: var(--primary);
  color: white;
  padding: 14px 32px;
  font-weight: 600;
  text-decoration: none;
  display: inline-block;
}

/* Section chung */
.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
  margin: 32px 0 16px;
}
.section-header i { color: var(--primary); }

/* Danh sách món */
.items-list {
  background: var(--card);
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0,0,0,0.06);
}
.item-card {
  display: flex;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid var(--border);
}
.item-card:last-child { border-bottom: none; }
.item-thumb {
  width: 80px;
  height: 80px;
  object-fit: cover;
}
.item-info {
  flex: 1;
  margin-left: 16px;
}
.item-name {
  font-size: 17px;
  font-weight: 600;
  margin: 0 0 4px;
  color: var(--text);
}
.item-combo {
  font-size: 13px;
  color: var(--accent);
  margin: 0 0 6px;
}
.item-price {
  font-size: 18px;
  font-weight: 700;
  color: var(--primary);
}
.item-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}
.quantity {
  display: flex;
  align-items: center;
  background: #f2f2f7;
  overflow: hidden;
}
.quantity button {
  width: 36px;
  height: 36px;
  border: none;
  background: transparent;
  font-size: 18px;
  font-weight: bold;
  color: var(--text);
}
.quantity span {
  min-width: 40px;
  text-align: center;
  font-weight: 600;
}
.remove-btn {
  background: none;
  border: none;
  color: #ff3b30;
  font-size: 18px;
  padding: 4px;
}

/* Form */
.delivery-section, .payment-section {
  background: var(--card);
  padding: 20px;
  margin-top: 20px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.06);
}
.form-group input,
.form-group textarea {
  width: 100%;
  padding: 16px;
  margin-bottom: 14px;
  border: 1.5px solid var(--border);
  font-size: 16px;
  background: #f9f9f9;
  transition: all 0.2s;
}
.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--primary);
  background: white;
  box-shadow: 0 0 0 3px rgba(255,59,48,0.15);
}

/* Thanh toán */
.payment-details .row {
  display: flex;
  justify-content: space-between;
  padding: 12px 0;
  font-size: 17px;
}
.payment-details .total {
  border-top: 1px solid var(--border);
  padding-top: 16px;
  margin-top: 8px;
  font-size: 20px;
  font-weight: 800;
}
.highlight {
  color: var(--primary);
  font-size: 24px !important;
}


.footer-cta {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;                
  background: var(--card);    
  padding: 16px 20px 32px;
  box-shadow: 0 -4px 20px rgba(0,0,0,0.15);
  z-index: 100;
  background: white; 
}

.order-btn {
  width: 100% !important;
  background: red !important;
  color: white !important;
  border: none !important;
  padding: 18px !important;
  font-size: 19px !important;
  font-weight: 700 !important;
  box-shadow: 0 8px 25px rgba(255,59,48,0.4) !important;
}
.order-btn:hover {
  background: #e6332a !important;
}
.order-btn.loading {
  opacity: 0.75;
}

/* Toast */
.toast {
  position: fixed;
  top: 100px;
  left: 50%;
  transform: translateX(-50%);
  background: white;
  padding: 14px 24px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.2);
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 600;
  z-index: 1000;
  min-width: 300px;
  justify-content: center;
}
.toast.success { color: #34c759; }
.toast.error { color: #ff3b30; }
.slide-enter-active, .slide-leave-active { transition: all 0.4s ease; }
.slide-enter-from, .slide-leave-to { transform: translate(-50%, -100px); opacity: 0; }
</style>