<script setup>
import api from '@/api'
import { ref, computed, onMounted } from 'vue'

// ==================== DỮ LIỆU ====================
const orders = ref([])
const currentTab = ref('all')
const selectedOrder = ref(null)

const STATUS_MAP = {
    'pending':    { key: 'pending', text: 'Chờ xác nhận', color: '#ff9800' }, 
    'preparing':  { key: 'preparing', text: 'Đang chuẩn bị', color: '#2196F3' },
    'delivering': { key: 'delivering', text: 'Đang giao', color: '#03A9F4' },
    'completed':  { key: 'completed', text: 'Hoàn thành', color: '#4CAF50' }, 
    'cancelled':  { key: 'cancelled', text: 'Đã hủy', color: '#F44336' }
}

const tabs = [
    { label: 'Tất cả', value: 'all' },
    { label: 'Chờ xác nhận', value: 'pending' },
    { label: 'Đang chuẩn bị', value: 'preparing' },
    { label: 'Đang giao', value: 'delivering' },
    { label: 'Hoàn thành', value: 'completed' },
    { label: 'Đã hủy', value: 'cancelled' }
]

const normalizeStatus = (status) => {
    if (typeof status === 'string') {
        return status.toLowerCase();
    }
    switch (status) {
        case 0: return 'pending';
        case 1: return 'preparing';
        case 2: return 'delivering';
        case 3: return 'completed';
        case 4: return 'cancelled';
        default: return 'pending';
    }
}
const getStatus = (statusKey) => STATUS_MAP[statusKey] || { text: 'Unknown', color: '#999' }
const formatPrice = (p) => new Intl.NumberFormat('vi-VN').format(p) + '₫'
const formatDate = (d) => new Date(d).toLocaleString('vi-VN', { 
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' 
})

// Logic Lọc (Giữ nguyên, vì nó đã đúng khi o.status là chuỗi)
const filteredOrders = computed(() => {
    if (currentTab.value === 'all') return orders.value
    return orders.value.filter(o => o.status === currentTab.value)
})

// API
onMounted(async () => {
    try {
        const userId = localStorage.getItem('userId')
        if (userId) {
            const res = await api.get(`/orders/${userId}`)
            
            orders.value = (res.data || []).map(o => ({
                ...o,
                status: normalizeStatus(o.status) 
            }))
        }
    } catch (err) {
        console.error(err)
    }
})
</script>

<template>
  <div class="page-container">
    <h2 class="page-title">Lịch sử đơn hàng</h2>

    <div class="tabs-wrapper">
      <button 
        v-for="tab in tabs" 
        :key="tab.value"
        @click="currentTab = tab.value"
        :class="['tab-item', { active: currentTab === tab.value }]"
      >
        {{ tab.label }}
      </button>
    </div>

    <div class="order-list">
      <div v-if="filteredOrders.length === 0" class="empty-state">
        Không có đơn hàng nào.
      </div>

      <div 
        v-for="order in filteredOrders" 
        :key="order.id" 
        class="order-card"
        @click="openDetail(order)"
      >
        <div class="card-top">
          <div>
            <span class="order-id">#{{ order.orderId || order.id }}</span>
            <span class="order-date">{{ formatDate(order.orderDate) }}</span>
          </div>
          <span class="status-text" :style="{ color: getStatus(order.status).color }">
            {{ getStatus(order.status).text }}
          </span>
        </div>

        <div class="card-body">
            <div class="item-preview">
                <img 
                    :src="order.orderItems[0]?.fastFood?.imageUrl || order.orderItems[0]?.combo?.imageUrl || '/placeholder.png'" 
                    class="thumb"
                />
                <div class="item-info">
                    <div class="item-name">
                        {{ order.orderItems[0]?.comboName || order.orderItems[0]?.fastFoodName }}
                    </div>
                    <div class="item-meta">
                        x{{ order.orderItems[0]?.quantity }} 
                        <span v-if="order.orderItems.length > 1" class="more-items">
                            (+{{ order.orderItems.length - 1 }} món khác)
                        </span>
                    </div>
                </div>
            </div>
            <div class="total-price">
                Tổng: {{ formatPrice(order.totalAmount) }}
            </div>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="selectedOrder" class="modal-overlay" @click.self="closeModal">
        <div class="modal-box">
          <div class="modal-header">
            <h3>Chi tiết đơn hàng</h3>
            <button @click="closeModal" class="close-btn">×</button>
          </div>
          
          <div class="modal-body">
            <div class="info-row">
                <span>Mã đơn: <strong>#{{ selectedOrder.id }}</strong></span>
                <span :style="{ color: getStatus(selectedOrder.status).color, fontWeight: 'bold' }">
                    {{ getStatus(selectedOrder.status).text }}
                </span>
            </div>
            <div class="info-group">
                <p><strong>Người nhận:</strong> {{ selectedOrder.customerName || 'N/A' }}</p>
                <p><strong>SĐT:</strong> {{ selectedOrder.phone }}</p>
                <p><strong>Địa chỉ:</strong> {{ selectedOrder.address }}</p>
            </div>

            <hr class="divider"/>

            <div class="item-list">
                <div v-for="item in selectedOrder.orderItems" :key="item.id" class="detail-item">
                    <span class="qty">{{ item.quantity }}x</span>
                    <span class="name">{{ item.comboName || item.fastFoodName }}</span>
                    <span class="price">{{ formatPrice(item.unitPrice * item.quantity) }}</span>
                </div>
            </div>

            <hr class="divider"/>

            <div class="total-row">
                <span>Tổng cộng</span>
                <span class="total-amount">{{ formatPrice(selectedOrder.totalAmount) }}</span>
            </div>
          </div>

          <div class="modal-footer" v-if="selectedOrder.status === 3 || selectedOrder.status === 4">
             <button @click="reorder" class="btn-action">Mua lại</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
/* Reset & Layout */
.page-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  color: #333;
}

.page-title {
  font-size: 24px;
  margin-bottom: 20px;
  font-weight: 600;
}

/* Tabs */
.tabs-wrapper {
  display: flex;
  overflow-x: auto;
  gap: 20px;
  border-bottom: 1px solid #eee;
  margin-bottom: 20px;
  padding-bottom: 5px;
}

.tab-item {
  background: none;
  border: none;
  font-size: 14px;
  color: #666;
  cursor: pointer;
  padding: 8px 0;
  white-space: nowrap;
  position: relative;
  transition: color 0.2s;
}

.tab-item.active {
  color: #ff5722;
  font-weight: 600;
}

.tab-item.active::after {
  content: '';
  position: absolute;
  bottom: -6px;
  left: 0;
  width: 100%;
  height: 2px;
  background: #ff5722;
}

/* Order List */
.empty-state {
  text-align: center;
  color: #999;
  padding: 40px 0;
}

.order-card {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
  cursor: pointer;
  transition: border-color 0.2s;
}

.order-card:hover {
  border-color: #bbb;
}

.card-top {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 13px;
}

.order-id { font-weight: 600; margin-right: 10px; }
.order-date { color: #888; }
.status-text { font-weight: 500; }

.card-body {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.item-preview {
  display: flex;
  gap: 12px;
  align-items: center;
}

.thumb {
  width: 50px;
  height: 50px;
  border-radius: 4px;
  object-fit: cover;
  background: #f0f0f0;
}

.item-name {
  font-weight: 500;
  font-size: 14px;
}

.item-meta {
  font-size: 12px;
  color: #666;
}

.total-price {
  font-weight: 600;
  color: #ff5722;
  font-size: 15px;
}

/* Modal Simple */
.modal-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-box {
  background: white;
  width: 90%;
  max-width: 500px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0,0,0,0.15);
}

.modal-header {
  padding: 16px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h3 { margin: 0; font-size: 18px; }
.close-btn { background: none; border: none; font-size: 24px; cursor: pointer; color: #999; }

.modal-body {
  padding: 16px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
}

.info-group p {
  margin: 4px 0;
  font-size: 14px;
  color: #555;
}

.divider { border: 0; border-top: 1px dashed #ddd; margin: 16px 0; }

.detail-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 14px;
}

.detail-item .qty { width: 30px; color: #888; }
.detail-item .name { flex: 1; }
.detail-item .price { font-weight: 500; }

.total-row {
  display: flex;
  justify-content: space-between;
  font-size: 16px;
  font-weight: bold;
  margin-top: 10px;
}
.total-amount { color: #ff5722; }

.modal-footer {
  padding: 12px 16px;
  background: #f9f9f9;
  text-align: right;
}

.btn-action {
  background: #ff5722;
  color: white;
  border: none;
  padding: 8px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
}
.btn-action:hover { background: #e64a19; }
</style>