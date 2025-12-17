<script setup>
import api from '@/api'
import { useCartStore } from '@/stores/cart';
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter();
const cart = useCartStore();

const food = ref({
    id: null,
    name: '',
    price: 0,
    imageUrl: 'https://via.placeholder.com/500x500?text=Loading...',
    description: '',
    isCombo: false,
    comboItems: []
})

const quantity = ref(1)
const notification = ref(null)

const fetchFood = async () => {
    const { type, id: foodId } = route.query;
    let endpoint = '';

    if (!foodId) {
        console.error('Food ID is missing.');
        return;
    }
    
    // 1. Xác định endpoint
    if (type === "Combo") {
        endpoint = `/combos/${foodId}`;
    } else {
        endpoint = `/fastfoods/${foodId}`;
    }

    try {
        // 2. Gọi API
        const res = await api.get(endpoint);
        const data = res.data;

        // 3. Map dữ liệu vào ref food
        food.value = {
            id: data.comboId || data.fastFoodId,
            name: data.name,
            price: data.price,
            imageUrl: data.imageUrl,
            description: data.description,
            isCombo: type === "Combo",
            comboItems: data.comboItems ? data.comboItems.map(item => item.fastFood?.name || 'Món ăn') : []
        };
    } catch (error) {
        console.error("Error fetching food detail:", error);
    }
}

// Hàm format giá
const formatPrice = (price) => {
    return price?.toLocaleString('vi-VN')
}

// Hàm xử lý số lượng
const increase = () => quantity.value++
const decrease = () => {
    if (quantity.value > 1) quantity.value--
}

// Tổng tiền
const total = computed(() => {
    return quantity.value * food.value.price;
})

// Thêm vào giỏ
const addToCart = () => {
    cart.addCart({ ...food.value, quantity: quantity.value }, true);

    notification.value = {
        message: `Đã thêm ${quantity.value} × "${food.value.name}" vào giỏ hàng!`
    }
    setTimeout(() => {
        notification.value = null
    }, 3000)
}

// Đặt hàng ngay
const handleOrder = () => {
    cart.addCart({ ...food.value, quantity: quantity.value }, false);
    router.push("/checkout");
}

onMounted(fetchFood)
</script>

<template>
    <div class="simple-detail-page">

        <div class="detail-card-simple">
            <div class="image-section">
                <img :src="food.imageUrl" :alt="food.name" class="main-image" />
                <div v-if="food.isCombo" class="tag-combo">COMBO</div>
            </div>

            <div class="content-section">
                
                <h1 class="item-title">{{ food.name }}</h1>

                <div class="tag-group">
                    <span :class="['tag-base', food.isCombo ? 'tag-combo-style' : 'tag-food-style']">
                        {{ food.isCombo ? 'Combo' : 'Món lẻ' }}
                    </span>
                </div>

                <div class="price-display">{{ formatPrice(food.price) }}₫</div>

                <p v-if="food.description" class="item-desc">
                    {{ food.description }}
                </p>

                <div v-if="food.isCombo && food.comboItems?.length" class="combo-list-simple">
                    <h4>Chi tiết Combo:</h4>
                    <ul>
                        <li v-for="(item, i) in food.comboItems" :key="i">
                            {{ item }}
                        </li>
                    </ul>
                </div>

                <div class="quantity-total-row">
                    <div class="qty-control">
                        <button @click="decrease" :disabled="quantity <= 1" class="qty-btn-minus">-</button>
                        <span class="qty-value">{{ quantity }}</span>
                        <button @click="increase" class="qty-btn-plus">+</button>
                    </div>

                    <span class="total-price-display">Tổng: {{ formatPrice(total) }}₫</span>
                </div>

                <div class="action-buttons">
                    <button class="btn-order-now" @click="handleOrder">Đặt ngay</button>
                    <button class="btn-add-to-cart" @click="addToCart">
                     Thêm vào giỏ
                    </button>
                </div>

                <div v-if="notification" class="notify-simple">
                    {{ notification.message }}
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.simple-detail-page {
    padding: 20px 10px;
    background: #fcfcfc;
    min-height: 100vh;
}

.detail-card-simple {
    max-width: 1100px;
    margin: auto;
    background: #fff;
    display: flex;
    overflow: hidden;
    box-shadow: 0 4px 10px rgba(0,0,0,0.05);
}

/* ---------- IMAGE SECTION ---------- */
.image-section {
    position: relative;
    flex: 1;
    min-width: 40%;
}
.main-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}
.tag-combo {
    position: absolute;
    top: 12px;
    left: 12px;
    background: #ff6b2f;
    padding: 6px 12px;
    color: white;
    font-size: 13px;
    font-weight: 600;
}

/* ---------- CONTENT SECTION ---------- */
.content-section {
    flex: 1.5;
    padding: 20px;
}
.item-title {
    font-size: 24px;
    font-weight: 700;
    margin-bottom: 8px;
    color: #333;
}

/* Tags */
.tag-group {
    margin-bottom: 12px;
}
.tag-base {
    padding: 4px 10px;
    font-size: 11px;
    font-weight: 600;
    color: white;
}
.tag-combo-style { background: #ff6b2f; }
.tag-food-style { background: #1cb44c; }

/* Price */
.price-display {
    font-size: 28px;
    font-weight: 800;
    margin-bottom: 15px;
    display: block;
}

.item-desc {
    color: #666;
    line-height: 1.4;
    margin-top: 10px;
    font-size: 14px;
}

/* Combo List */
.combo-list-simple {
    margin-top: 20px;
    border-top: 1px dashed #eee;
    padding-top: 15px;
}
.combo-list-simple h4 {
    margin: 0 0 10px 0;
    font-size: 16px;
    color: #444;
}
.combo-list-simple ul {
    list-style: none;
    padding: 0;
    margin: 0;
}
.combo-list-simple li {
    padding: 4px 0;
    font-size: 14px;
    color: #555;
}
.combo-list-simple li::before {
    content: "→ ";
    color: #ff6b2f;
    font-weight: bold;
}

/* ---------- QUANTITY & TOTAL ---------- */
.quantity-total-row {
    margin-top: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 15px;
    border-top: 1px solid #7f7c7c;
}

.qty-control {
    display: flex;
    border: 1px solid #5e5c5c;
    border-radius: 8px;
    overflow: hidden;
}
.qty-btn-minus, .qty-btn-plus {
    background: #f7f7f7;
    border: none;
    width: 35px;
    height: 35px;
    font-size: 18px;
    cursor: pointer;
    transition: background 0.1s;
}
.qty-btn-minus:hover, .qty-btn-plus:hover:not([disabled]) {
    background: #ff6b2f;
    color: white;
}
.qty-btn-minus:disabled {
    cursor: not-allowed;
    opacity: 0.5;
}
.qty-value {
    padding: 0 15px;
    line-height: 35px;
    font-size: 16px;
    font-weight: 600;
}

.total-price-display {
    font-size: 18px;
    font-weight: 700;
    color: #ff6b2f;
}

/* ---------- BUTTONS ---------- */
.action-buttons {
    margin-top: 20px;
    display: flex;
    gap: 10px;
}

.btn-order-now, .btn-add-to-cart {
    padding: 12px;
    border: none;
    font-size: 16px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
}

.btn-order-now {
    flex: 1.5;
    background: #ff6b2f;
    color: white;
}
.btn-order-now:hover {
    background: #e05e2a;
}

.btn-add-to-cart {
    flex: 1;
    background: #1cb44c;
    color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
}
.btn-add-to-cart:hover {
    background: #148b3c;
}

/* ---------- NOTIFICATION ---------- */
.notify-simple {
    margin-top: 15px;
    background: #e8fce8;
    border: 1px solid #d4edda;
    padding: 10px;
    color: #1b7e1b;
    text-align: center;
    font-size: 14px;
}

</style>