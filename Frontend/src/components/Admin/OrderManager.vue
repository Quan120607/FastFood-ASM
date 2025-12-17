<script setup lang="ts">
import api from '@/api'
import { AlertSuccess } from '@/Notification'
import { ref, computed, onMounted, onUnmounted } from 'vue'

/* ==================== TYPES ==================== */
// ... (Giữ nguyên phần TYPES) ...
enum OrderStatus {
  Pending = 'pending',
  Preparing = 'preparing',
  Delivering = 'delivering',
  Completed = 'completed',
  Cancelled = 'cancelled'
}

interface OrderItem {
  orderItemId: number
  quantity: number
  comboName?: string
  fastFoodName?: string
  unitPrice: number
  itemType?: number
}

interface Order {
  orderId: number
  orderDate: string
  customerName?: string
  phone: string
  address: string
  notes?: string
  totalAmount: number
  status: OrderStatus
  user: { username: string }
  orderItems: OrderItem[]
}

/* ==================== CONSTANTS ==================== */
const STATUS_CONFIG = {
  pending:    { label: 'Chờ xử lý', color: 'warning', icon: 'fa-clock' },
  preparing:  { label: 'Đang làm', color: 'info',    icon: 'fa-utensils' },
  delivering: { label: 'Đang giao', color: 'primary', icon: 'fa-shipping-fast' },
  completed:  { label: 'Đã giao',   color: 'success', icon: 'fa-check-circle' },
  cancelled:  { label: 'Đã hủy',    color: 'danger',  icon: 'fa-times-circle' }
} as const


type TabValue = 'all' | OrderStatus


const TABS: {
  label: string
  value: TabValue
  icon: string
  color: string
}[] = [
  { label: 'Tất cả', value: 'all', icon: 'fa-list', color: 'all' },
  ...Object.keys(STATUS_CONFIG).map(k => ({
    label: STATUS_CONFIG[k as OrderStatus].label,
    value: k as OrderStatus,
    icon: STATUS_CONFIG[k as OrderStatus].icon,
    color: STATUS_CONFIG[k as OrderStatus].color
  }))
]

/* ==================== STATE ==================== */
const orders = ref<Order[]>([])
const currentTab = ref<TabValue>('all')
const selectedOrder = ref<Order | null>(null)
const loading = ref(false)

/* ==================== STATUS NORMALIZE (BẮT BUỘC) ==================== */
const normalizeStatus = (status: number | string): OrderStatus => {
  if (typeof status === 'string') {
    return status.toLowerCase() as OrderStatus
  }
  switch (status) {
    case 0: return OrderStatus.Pending
    case 1: return OrderStatus.Preparing
    case 2: return OrderStatus.Delivering
    case 3: return OrderStatus.Completed
    case 4: return OrderStatus.Cancelled
    default: return OrderStatus.Pending
  }
}

/* ==================== COMPUTED ==================== */
const filteredOrders = computed(() => {
  if (currentTab.value === 'all') return orders.value
  return orders.value.filter(o => o.status === currentTab.value)
})

const statusCounts = computed(() => {
  const counts: Record<string, number> = { all: orders.value.length }
  orders.value.forEach(o => {
    counts[o.status] = (counts[o.status] || 0) + 1
  })
  return counts
})

/* ==================== UTILS ==================== */
const formatPrice = (n: number) =>
  n.toLocaleString('vi-VN') + '₫'

const formatTime = (d: string) =>
  new Date(d).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })

const getStatusConfig = (s: OrderStatus) =>
  STATUS_CONFIG[s]

const canCancel = (s: OrderStatus) =>
  s === OrderStatus.Pending || s === OrderStatus.Preparing

/* ==================== API ==================== */
const fetchOrders = async () => {
  loading.value = true
  const userId = localStorage.getItem('userId') // Lấy userId

  if (!userId) {
    console.error('Không tìm thấy userId trong localStorage.')
    loading.value = false
    return 
  }
  
  try {
    const { data } = await api.get<any[]>(`/orders/${userId}`) 

    orders.value = data
      .map(o => ({
        ...o,
        status: normalizeStatus(o.status) 
      }))
      .sort((a, b) => b.orderId - a.orderId)
      
    console.log(`Đã tải ${orders.value.length} đơn hàng cho userId: ${userId}`)
  } catch (e) {
    console.error('Fetch orders failed', e)
  } finally {
    loading.value = false
  }
}

const updateStatus = async (order: Order, newStatus: OrderStatus) => {
  console.log(`[ACTION] Đang cố gắng cập nhật đơn hàng #${order.orderId} sang trạng thái: ${newStatus}`) // <-- THÊM LOG NÀY
  
  try {
    await api.put(`/orders/${order.orderId}`, {
      status: newStatus
    })  

    order.status = newStatus
    AlertSuccess(`Đơn #${order.orderId} → ${STATUS_CONFIG[newStatus].label}`)
  } catch (e) {
    console.error(`[ERROR] Cập nhật trạng thái thất bại cho đơn hàng #${order.orderId}:`, e) // <-- THÊM LOG NÀY
  }
}

/* ==================== LIFECYCLE ==================== */
let timer: ReturnType<typeof setInterval>

onMounted(() => {
  fetchOrders()
  timer = setInterval(fetchOrders, 15000) 
})

onUnmounted(() => {
  clearInterval(timer)
})
</script>

<template>
  <div class="order-manager">
    <!-- Header -->
    <div class="header">
      <h2>Quản lý đơn hàng</h2>
    </div>

    <!-- Tabs -->
    <div class="tabs">
      <button
        v-for="tab in TABS"
        :key="tab.value"
        @click="currentTab = tab.value"
        :class="['tab-btn', { active: currentTab === tab.value }]"
      >
        <i :class="['fas', tab.icon]"></i>
        {{ tab.label }}
      </button>
    </div>

    <!-- Order List -->
    <div class="order-list">
      <!-- Loading -->
      <div v-if="loading" class="loading">
        <i class="fas fa-spinner fa-spin"></i>
      </div>

      <!-- Empty State -->
      <div v-else-if="!filteredOrders.length" class="empty">
        <i class="fas fa-receipt"></i>
        <p>Không có đơn hàng {{ TABS.find(t => t.value === currentTab)?.label.toLowerCase() }}</p>
      </div>

      <!-- Orders -->
      <TransitionGroup name="list" tag="div" class="orders-grid">
        <div
          v-for="order in filteredOrders"
          :key="order.orderId"
          class="order-card"
          :class="{ 'new-order': order.status === 'pending' }"
        >
          <div class="order-header">
            <div class="id">#{{ order.orderId }}</div>
            <div class="time">{{ formatTime(order.orderDate) }}</div>
          </div>

          <div class="customer-info">
            <div class="name">
              <strong>{{ order.customerName || order.user.username }}</strong>
              <span class="phone">{{ order.phone }}</span>
            </div>
            <span
              class="status-badge"
              :class="`status-${getStatusConfig(order.status).color}`"
            >
              {{ getStatusConfig(order.status).label }}
            </span>
          </div>

          <div class="order-items">
            <div v-for="item in order.orderItems" :key="item.orderItemId" class="item">
              <span class="qty">x{{ item.quantity }}</span>
              {{ item.comboName || item.fastFoodName }}
              <span v-if="item.itemType === 1" class="combo-tag">Combo</span>
            </div>
          </div>

          <div class="order-footer">
            <div class="total">{{ formatPrice(order.totalAmount) }}</div>
            <div class="actions">
              <button @click="selectedOrder = order" class="btn-detail">
                <i class="fas fa-eye"></i> Chi tiết
              </button>

              <!-- Next Step Buttons -->
              <button
                v-if="order.status === 'pending'"
                @click="updateStatus(order, OrderStatus.Preparing)"
                class="btn-action preparing"
              >
                Bắt đầu làm
              </button>
              <button
                v-else-if="order.status === 'preparing'"
                @click="updateStatus(order, OrderStatus.Delivering)"
                class="btn-action delivering"
              >
                Giao hàng
              </button>
              <button
                v-else-if="order.status === 'delivering'"
                @click="updateStatus(order, OrderStatus.Completed)"
                class="btn-action completed"
              >
                Hoàn thành
              </button>

              <button
                v-if="canCancel(order.status)"
                @click="updateStatus(order, OrderStatus.Cancelled)"
                class="btn-cancel"
              >
                <i class="fas fa-times"></i> Hủy
              </button>
            </div>
          </div>
        </div>
      </TransitionGroup>
    </div>

    <!-- Detail Modal -->
    <Teleport to="body">
      <transition name="detail-modal">
        <div v-if="selectedOrder" class="modal-overlay" @click="selectedOrder = null">
          <div class="detail-modal" @click.stop>
            <div class="modal-header">
              <h3>Đơn hàng #{{ selectedOrder.orderId }}</h3>
              <button @click="selectedOrder = null" class="close">×</button>
            </div>
            <div class="modal-body">
              <p><strong>Khách:</strong> {{ selectedOrder.user.username }} ({{ selectedOrder.phone }})</p>
              <p><strong>Địa chỉ:</strong> {{ selectedOrder.address }}</p>
              <p v-if="selectedOrder.notes"><strong>Ghi chú:</strong> {{ selectedOrder.notes }}</p>

              <div class="items-list">
                <h4>Các món:</h4>
                <div v-for="item in selectedOrder.orderItems" :key="item.orderItemId" class="item-row">
                  <div>
                    <strong>x{{ item.quantity }}</strong>
                    {{ item.comboName || item.fastFoodName }}
                    <span v-if="item.itemType === 1" class="combo">Combo</span>
                  </div>
                  <div>{{ formatPrice(item.unitPrice * item.quantity) }}</div>
                </div>
              </div>

              <div class="total-final">
                Tổng cộng: {{ formatPrice(selectedOrder.totalAmount) }}
              </div>
            </div>
          </div>
        </div>
      </transition>
    </Teleport>
  </div>
</template>

<style scoped>
.order-manager { 
  padding: 2rem; 
  min-height: 100vh; 
}

.orders-grid { 
  display: grid; 
  gap: 1.5rem; 
}
.order-card { 
  background: white; 
  overflow: hidden; 
  box-shadow: 0 8px 25px rgba(0,0,0,0.08); 
  border: 1px solid #f1f5f9; 
}

.order-header { 
  background: #1e293b; 
  color: white; 
  padding: 1rem 1.5rem; 
  display: flex; 
  justify-content: space-between; 
  align-items: center; 
  font-weight: 600; 
}

.status-badge { 
  padding: 0.4rem 1rem; 
  font-weight: 700; 
  font-size: 0.85rem; 
}
.status-warning { background: #fef3c7; color: #92400e; }
.status-info { background: #dbeafe; color: #1e40af; }
.status-primary { background: #a5f3fc; color: #0e7490; }
.status-success { background: #bbf7d0; color: #166534; }
.status-danger { background: #fecaca; color: #991b1b; }

.qty { 
  background: #e2e8f0; 
  padding: 0.25rem 0.6rem; 
  font-weight: 600; 
  font-size: 0.8rem; 
}

.order-footer { 
  padding: 1rem 1.5rem; 
  background: #f8fafc; 
  display: flex; 
  justify-content: space-between; 
  align-items: center; 
}

.total { 
  font-size: 1.25rem; 
  font-weight: 800; 
  color: #dc2626; 
}

.actions { 
  display: flex; 
  gap: 0.75rem; 
  flex-wrap: wrap; 
}

.actions button { 
  padding: 0.6rem 1rem; 
  border: none; 
} 

.btn-detail { 
  background: #3b82f6; 
  color: white; 
}
.btn-action.preparing { 
  background: #3b82f6; 
  color: white; 
}
.btn-action.delivering { 
  background: #f59e0b; 
  color: white; 
}
.btn-action.completed { 
  background: #22c55e; 
  color: white; 
}
.btn-cancel { 
  background: #ef4444; 
  color: white; 
}

/* Modal */
.modal-overlay { 
    position: fixed; 
    inset: 0; 
    background: rgba(0, 0, 0, 0.3); 
    backdrop-filter: blur(2px); 
    display: flex; 
    align-items: center; 
    justify-content: center; 
    z-index: 999; 
}

.detail-modal { 
    background: white; 
    width: 90%; 
    max-width: 450px; 
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1); 
    overflow: hidden; 
    border: 1px solid #e2e8f0; 
}

.modal-header { 
    background: white; 
    color: #1e293b; 
    padding: 15px 20px; 
    display: flex; 
    justify-content: space-between; 
    align-items: center; 
    font-size: 16px;
    font-weight: 600;
    border-bottom: 1px solid #e2e8f0; 
}

.close { 
    background: none; 
    border: none; 
    color: #64748b; 
    font-size: 24px; 
    cursor: pointer; 
    padding: 0;
    line-height: 1; 
}
.close:hover {
    color: #1e293b;
}

.modal-body { 
    padding: 20px;
    max-height: 70vh; 
    overflow-y: auto; 
    font-size: 14px;
}

.item-row { 
    display: flex; 
    justify-content: space-between; 
    padding: 8px 0;
    border-bottom: 1px dashed #e9ecef;
    font-size: 14px;
}
.item-row:last-child {
    border-bottom: none;
}

.total-final { 
    font-size: 18px; 
    font-weight: 700; 
    text-align: right; 
    margin-top: 15px; 
    color: #dc2626; 
    padding-top: 10px;
    border-top: 1px solid #e2e8f0;
}

.list-leave-active { 
    position: absolute; 
}
</style>