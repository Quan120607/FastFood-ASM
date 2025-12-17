<script setup>
import { onMounted, ref, computed } from 'vue'
import FastFood from './FastFood.vue'
import api from '@/api'

const categorySelected = ref('All')
const showFilterModal = ref(false) // Đổi tên cho rõ nghĩa

// Bộ lọc
const filters = ref({
  name: '',
  minPrice: null,
  maxPrice: null
})

const foods = ref([])
const combos = ref([])
const categories = ref([])

// Logic lọc dữ liệu (Giữ nguyên logic của bạn vì nó đã đúng)
const displayedItems = computed(() => {
  let items = []

  // Lọc theo Category
  if (categorySelected.value === 'All') {
    items = [...foods.value, ...combos.value.map(c => ({ ...c, isCombo: true }))]
  } else if (categorySelected.value === 'Combo') {
    items = combos.value.map(c => ({ ...c, isCombo: true }))
  } else {
    const selectedCat = categories.value.find(c => c.categoryName === categorySelected.value)
    if (selectedCat) {
      const catFoods = foods.value.filter(f => f.categoryId === selectedCat.categoryId)
      const catCombos = combos.value
        .filter(c => c.comboItems.some(ci => ci.fastFood.categoryId === selectedCat.categoryId))
        .map(c => ({ ...c, isCombo: true }))
      items = [...catFoods, ...catCombos]
    }
  }

  // Lọc theo Tên & Giá
  return items.filter(item => {
    const matchName = !filters.value.name || 
      item.name.toLowerCase().includes(filters.value.name.toLowerCase())
    
    // Xử lý giá an toàn hơn (tránh null)
    const price = Number(item.price) || 0
    const min = filters.value.minPrice
    const max = filters.value.maxPrice

    const matchPrice = (!min || price >= min) && (!max || price <= max)
    return matchName && matchPrice
  })
})

const selectCategory = (name) => {
  categorySelected.value = name
  // Scroll về đầu trang nhẹ nhàng khi đổi danh mục
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const resetFilters = () => {
  filters.value = { name: '', minPrice: null, maxPrice: null }
  showFilterModal.value = false
}

const fetchData = async () => {
  try {
    const [f, c, cat] = await Promise.all([
      api.get("/fastfoods"),
      api.get("/combos"),
      api.get("/categories")
    ])
    foods.value = f.data
    combos.value = c.data
    categories.value = cat.data
  } catch (e) {
    console.error(e)
  }
}

onMounted(fetchData)
</script>

<template>
  <div class="menu-page">
    
    <div class="toolbar-container">
      <div class="search-bar">
        <i class="fas fa-search search-icon"></i>
        <input 
          v-model="filters.name" 
          type="text" 
          placeholder="Bạn muốn ăn gì hôm nay?" 
          class="search-input"
        />
      </div>
      <button 
        @click="showFilterModal = true" 
        class="filter-btn"
        :class="{ 'active': filters.minPrice || filters.maxPrice }"
      >
        <i class="fas fa-sliders-h"></i>
      </button>
    </div>

    <div class="category-sticky">
      <div class="category-scroll">
        <button
          v-for="cat in ['All', 'Combo', ...categories.map(c => c.categoryName)]"
          :key="cat"
          @click="selectCategory(cat)"
          :class="['pill', { active: categorySelected === cat }]"
        >
          {{ cat === 'All' ? 'Tất cả' : cat }}
        </button>
      </div>
    </div>

    <div class="main-container">
      <div class="header-result">
        <h2>{{ categorySelected === 'All' ? 'Thực đơn' : categorySelected }}</h2>
        <span class="count">{{ displayedItems.length }} món</span>
      </div>

      <div class="food-grid">
        <FastFood
          v-for="item in displayedItems"
          :key="item.fastFoodId || item.comboId"
          :imgUrl="item.imageUrl"
          :foodId="item.fastFoodId || item.comboId"
          :name="item.name"
          :price="Number(item.price)"
          :isCombo="!!item.isCombo"
        />
      </div>

      <div v-if="displayedItems.length === 0" class="empty-state">
        <h3>Không tìm thấy món nào</h3>
        <p>Hãy thử tìm từ khóa khác xem sao nhé.</p>
        <button @click="resetFilters" class="btn-clear">Xóa bộ lọc</button>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="showFilterModal" class="modal-overlay" @click="showFilterModal = false">
        <div class="modal-content" @click.stop>
          <div class="modal-header">
            <h3>Lọc theo giá</h3>
            <button @click="showFilterModal = false" class="close-btn">×</button>
          </div>
          
          <div class="modal-body">
            <div class="price-range">
              <div class="input-group">
                <label>Thấp nhất</label>
                <input v-model.number="filters.minPrice" type="number" placeholder="0" />
              </div>
              <span class="separator">-</span>
              <div class="input-group">
                <label>Cao nhất</label>
                <input v-model.number="filters.maxPrice" type="number" placeholder="∞" />
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button @click="resetFilters" class="btn-ghost">Đặt lại</button>
            <button @click="showFilterModal = false" class="btn-primary">Áp dụng</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
/* Layout chung */
.menu-page {
  background-color: #f8f9fa;
  min-height: 100vh;
  padding-bottom: 40px;
}

.main-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 16px;
}

/* --- Toolbar (Search) --- */
.toolbar-container {
  max-width: 800px;
  margin: 20px auto 10px;
  padding: 0 16px;
  display: flex;
  gap: 12px;
}

.search-bar {
  flex: 1;
  position: relative;
}

.search-icon {
  position: absolute;
  left: 16px;
  top: 50%;
  color: #999;
}

.search-input {
  width: 100%;
  padding: 12px 16px 12px 42px;
  border: 1px solid #e0e0e0;
  outline: none;
  font-size: 16px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.03);
}

.search-input:focus {
  border-color: #ff5722;
  box-shadow: 0 4px 12px rgba(255, 87, 34, 0.15);
}

.filter-btn {
  width: 46px;
  height: 46px;
  border: 1px solid #e0e0e0;
  background: white;
  cursor: pointer;
  color: #555;
}

.filter-btn:hover {
  background: #f5f5f5;
  color: #ff5722;
}

.filter-btn.active {
  background: #ff5722;
  color: white;
  border-color: #ff5722;
}

/* --- Category Pills (Sticky) --- */
.category-sticky {
  position: sticky;
  top: 70px;
  background: rgba(248, 249, 250, 0.95);
  backdrop-filter: blur(5px);
  z-index: 90;
  padding: 12px 0;
  border-bottom: 1px solid rgba(0,0,0,0.05);
  margin-bottom: 20px;
}

.category-scroll {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding: 0 16px;
  max-width: 1200px;
  margin: 0 auto;
  scrollbar-width: none; 
  -ms-overflow-style: none;
}
.category-scroll::-webkit-scrollbar {
  display: none;
}

.pill {
  white-space: nowrap;
  padding: 8px 20px;
  border: 1px solid #eee;
  background: white;
  color: #666;
  font-weight: 500;
  cursor: pointer;
  font-size: 14px;
}

.pill:hover {
  border-color: #ff5722;
  color: #ff5722;
}

.pill.active {
  background: #ff5722;
  color: white;
  border-color: #ff5722;
  box-shadow: 0 4px 10px rgba(255, 87, 34, 0.3);
}

/* --- Grid & Result --- */
.header-result {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 20px;
}

.header-result h2 {
  font-size: 24px;
  color: #333;
  margin: 0;
}

.count {
  color: #888;
  font-size: 14px;
}

.food-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); 
  gap: 24px;
}

/* --- Empty State --- */
.empty-state {
  text-align: center;
  padding: 60px 0;
  color: #666;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.btn-clear {
  margin-top: 16px;
  padding: 8px 24px;
  background: #333;
  color: white;
  border: none;
  cursor: pointer;
}

/* --- Modal (Simple) --- */
.modal-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1100;
}

.modal-content {
  background: white;
  width: 90%;
  max-width: 400px;
  padding: 24px;
  box-shadow: 0 10px 40px rgba(0,0,0,0.2);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.modal-header h3 { margin: 0; font-size: 18px; }

.close-btn {
  background: none; border: none; font-size: 24px; cursor: pointer; color: #999;
}

.price-range {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 24px;
}

.input-group { flex: 1; }
.input-group label { display: block; font-size: 12px; color: #888; margin-bottom: 4px; }
.input-group input {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  font-size: 16px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.btn-ghost {
  padding: 10px 20px; background: #f5f5f5; border: none; border-radius: 8px; cursor: pointer;
}
.btn-primary {
  padding: 10px 20px; background: #ff5722; color: white; border: none; border-radius: 8px; cursor: pointer;
}
</style>