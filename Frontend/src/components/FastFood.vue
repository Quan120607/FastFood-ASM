<script setup>
// Định nghĩa props cơ bản
defineProps({
    foodId: Number, // Mặc định không required nếu không ghi rõ
    imgUrl: {
        type: String,
        default: 'https://via.placeholder.com/300x200?text=No+Image'
    },
    name: {
        type: String,
        required: true 
    },
    price: {
        type: Number,
        required: true
    },
    comboItem: {
        type: Array,
        default: () => []
    },
    isCombo: {
        type: Boolean,
        default: false
    }
})
</script>

<template>
    <div class="card-simple">
        <router-link :to="{
            name: 'FoodDetail',
            query: { type: isCombo ? 'Combo' : 'Food', id: foodId }
        }" class="link-style">

            <div class="card-img-wrapper">
                <img :src="imgUrl" :alt="name" class="card-image-focus" />
                <div v-if="isCombo" class="badge-combo-simple">COMBO</div>
            </div>

            <div class="card-content-simple">
                <h3 class="food-name-simple">{{ name }}</h3>
                
                <div v-if="isCombo && comboItem.length > 0" class="combo-info-simple">
                    <p class="combo-item-simple" v-for="(item, index) in comboItem.slice(0, 3)" :key="index">
                        {{ item }}
                    </p>
                    <p v-if="comboItem.length > 3" class="combo-item-more">+ {{ comboItem.length - 3 }} món khác</p>
                </div>

                <div class="price-simple">
                    {{ price.toLocaleString('vi-VN') }}₫
                </div>
            </div>
        </router-link>
    </div>
</template>

<style scoped>
.link-style {
    text-decoration: none;
    color: inherit;
    display: block;
}

.card-simple {
    background: #ffffff;
    overflow: hidden;
    max-width: 250px;
    margin: 10px;
    cursor: pointer;
}

.card-img-wrapper {
    position: relative;
    height: 150px;
    overflow: hidden;
}

.card-image-focus {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.badge-combo-simple {
    position: absolute;
    top: 8px;
    right: 8px;
    background: #e74c3c;
    color: white;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 8px;
}

.card-content-simple {
    padding: 12px;
}

.food-name-simple {
    font-size: 16px;
    font-weight: 600;
    color: #333;
    margin: 0 0 8px 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.combo-info-simple {
    margin-bottom: 8px;
}

.combo-item-simple, .combo-item-more {
    font-size: 12px;
    color: #6c757d;
    margin: 0;
    line-height: 1.3;
}

.price-simple {
    font-size: 18px;
    font-weight: 700;
    color: #e67e22;
}
</style>