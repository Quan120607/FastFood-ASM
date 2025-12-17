<script setup>
import api from '@/api'
import { AlertError, AlertSuccess } from '@/Notification'
import { ref, onMounted } from 'vue'

// Giả lập dữ liệu (sau này lấy từ API)
const fastFoods = ref([])

const categories = ref([
    { id: 1, name: "Burger", color: "#e74c3c" },
    { id: 2, name: "Gà rán", color: "#e74c3c" },
    { id: 3, name: "Pizza", color: "#e74c3c" },
    { id: 4, name: "Nước uống", color: "#e74c3c" }
])

// Modal & form
const isModalOpen = ref(false)
const isEditMode = ref(false)
const currentFood = ref(null)
const foodToDelete = ref(null)
const showConfirm = ref(false)
const previewUrl = ref('')
const selectedFile = ref(null);
const isLockFood = ref(false);

const form = ref({
    name: '',
    description: '',
    price: 0,
    categoryId: null,
    imageFile: null
})

const openCreateModal = () => {
    isEditMode.value = false
    form.value = { name: '', description: '', price: 0, categoryId: null }
    previewUrl.value = ''
    isModalOpen.value = true
}

const openEditModal = (food) => {
    isEditMode.value = true
    currentFood.value = food
    form.value = {
        name: food.name,
        description: food.description,
        price: food.price,
        categoryId: food.categoryId
    }
    previewUrl.value = food.imageUrl || ''
    isModalOpen.value = true
}

const closeModal = () => {
    isModalOpen.value = false
    currentFood.value = null
}

const onFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
        selectedFile.value = file;
        previewUrl.value = URL.createObjectURL(file)
    }
}

const saveFood = async () => {
    try {

        if (isEditMode.value) {
            if (selectedFile.value) {
                form.value.imageFile = selectedFile.value;
            }
            console.log("Updating Food: ", form.value);
            const res = await api.put(`/fastfoods/${currentFood.value.fastFoodId}`, form.value, {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            });

            Object.assign(currentFood.value, { ...res.data })
            AlertSuccess('Cập nhật món thành công!')
        } else {
            form.value.imageFile = selectedFile.value;
            const res = await api.post("/fastfoods", form.value, {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            });
            fastFoods.value.push(res.data);

            AlertSuccess('Thêm món thành công!')
        }
        closeModal()
    }
    catch (e) {
        console.log("Có lỗi xảy ra", e);
        AlertError("Có lỗi xảy ra vui lòng thử lại");
    }
}

const toggleActive = (food) => {
    foodToDelete.value = food;
    isLockFood.value = true;
    showConfirm.value = true;
}

const lockFood = async () => {
    try {
        await api.put(`/fastfoods/lock/${foodToDelete.value.fastFoodId}`);
        foodToDelete.value.isActive = !foodToDelete.value.isActive;
        AlertSuccess(`${foodToDelete.value.isActive ? "Bán lại" : "Ngưng bán"} ${foodToDelete.value.name} thành công`);
        showConfirm.value = false;
    }
    catch (e) {
        if (e.response && e.response.status === 400) {
            AlertError(e.response.data.message);
        }
        else {
            console.log("Có lỗi xảy ra", e);
            AlertError("Có lỗi xảy ra vui lòng thử lại");
        }
    }
}

const confirmDelete = (food) => {
    isLockFood.value = false;
    foodToDelete.value = food
    showConfirm.value = true
}
const deleteFood = async () => {
  try {
    await api.delete(`/fastfoods/${foodToDelete.value.fastFoodId}`)
    
    // Xóa thành công → cập nhật danh sách
    fastFoods.value = fastFoods.value.filter(f => f.fastFoodId !== foodToDelete.value.fastFoodId)
    AlertSuccess('Xóa món thành công!')
    
  } catch (e) {
    const msg = e.response?.data?.message || e.response?.data?.title || 'Không thể xóa món này'
    
    if (e.response?.status === 400 || e.response?.status === 409) {
      // Đây là lỗi do món đang trong combo → thông báo rõ ràng
      AlertError(`Không thể xóa!<br><small>${msg}</small>`)
    } else {
      AlertError('Có lỗi xảy ra, vui lòng thử lại')
    }
    console.error(e)
  } finally {
    showConfirm.value = false
    foodToDelete.value = null
  }
}

// Helper
const formatPrice = (p) => p.toLocaleString('vi-VN')
const formatDate = (d) => new Date(d).toLocaleDateString('vi-VN')
const truncate = (text, length) => text.length > length ? text.slice(0, length) + '...' : text
const getCategoryName = (id) => categories.value.find(c => c.categoryId === id)?.categoryName || 'Chưa chọn'
const getCategoryColor = (id) => categories.value.find(c => c.id === id)?.color || '#95a5a6'

onMounted(async() => {
    const resFoods = await api.get("/fastfoods/admin");
    fastFoods.value = resFoods.data;
    const resCategory = await api.get("/categories");
    categories.value = resCategory.data;
})
</script>
<template>
    <div class="fastfood-manager">
        <div class="header">
            <h2>Quản lý món ăn</h2>
            <button @click="openCreateModal" class="btn-add">
                Thêm món mới
            </button>
        </div>

        <!-- Bảng danh sách món ăn -->
        <div class="table-container">
            <table class="food-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Ảnh</th>
                        <th>Tên món</th>
                        <th>Danh mục</th>
                        <th>Giá</th>
                        <th>Trạng thái</th>
                        <th>Ngày tạo</th>
                        <th>Hành động</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="food in fastFoods" :key="food.fastFoodId">
                        <td>#{{ food.fastFoodId }}</td>
                        <td>
                            <img :src="food.imageUrl || 'https://via.placeholder.com/80x60?text=Food'" alt="food"
                                class="thumb" />
                        </td>
                        <td class="name-col">
                            <strong>{{ food.name }}</strong>
                            <p class="desc-preview">{{ truncate(food.description, 40) }}</p>
                        </td>
                        <td>
                            <span class="category-badge">
                                {{ getCategoryName(food.categoryId) || 'Chưa chọn' }}
                            </span>
                        </td>
                        <td class="price-col">{{ formatPrice(food.price) }}₫</td>
                        <td>
                            <span class="status-badge" :class="food.isActive ? 'active' : 'inactive'">
                                {{ food.isActive ? 'Đang bán' : 'Ngưng bán' }}
                            </span>
                        </td>
                        <td>{{ formatDate(food.createdAt) }}</td>
                        <td class="actions">
                            <button @click="openEditModal(food)" class="btn-edit">Sửa</button>
                            <button @click="toggleActive(food)" :class="food.isActive ? 'btn-hide' : 'btn-show'">
                                {{ food.isActive ? 'Ngưng bán' : 'Bán lại' }}
                            </button>
                            <button @click="confirmDelete(food)" class="btn-delete">Xóa</button>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Modal Thêm / Sửa món -->
        <Teleport to="body">
            <div v-if="isModalOpen" class="modal-overlay" @click="closeModal"></div>
            <div v-if="isModalOpen" class="food-modal">
                <div class="modal-header">
                    <h3>{{ isEditMode ? 'Sửa món ăn' : 'Thêm món ăn mới' }}</h3>
                    <button @click="closeModal" class="btn-close">X</button>
                </div>

                <form @submit.prevent="saveFood" class="modal-form">
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Tên món *</label>
                            <input class="form-control" v-model="form.name" required />
                        </div>
                        <div class="form-group">
                            <label class="form-label">Giá (₫) *</label>
                            <input class="form-control" v-model.number="form.price" type="number" min="0" required />
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Danh mục</label>
                        <select class="form-select" v-model="form.categoryId">
                            <option :value="null">Chưa chọn</option>
                            <option v-for="cat in categories" :value="cat.categoryId">{{ cat.categoryName }}</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Mô tả chi tiết *</label>
                        <textarea v-model="form.description" rows="4" required></textarea>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Ảnh món ăn</label>
                        <input type="file" @change="onFileChange" accept="image/*" class="mt-2 form-control" />
                        <img v-if="previewUrl" :src="previewUrl" class="preview-img" alt="Preview" />
                    </div>

                    <div class="modal-actions">
                        <button type="submit" class="btn-save">
                            {{ isEditMode ? 'Cập nhật' : 'Thêm món' }}
                        </button>
                        <button type="button" @click="closeModal" class="btn-cancel">Hủy</button>
                    </div>
                </form>
            </div>
        </Teleport>

        <!-- Confirm Xóa -->
        <Teleport to="body">
            <div v-if="showConfirm" class="modal-overlay" @click="showConfirm = false"></div>
            <div v-if="showConfirm" class="confirm-modal">
                <div v-if="!isLockFood">
                    <h3>Xóa món ăn?</h3>
                    <p>Bạn có chắc chắn xóa món <strong>{{ foodToDelete?.name }}</strong>?</p>
                    <div class="confirm-actions">
                        <button @click="deleteFood" class="btn-danger">
                            Xóa vĩnh viễn
                        </button>
                        <button @click="showConfirm = false" class="btn-cancel">Hủy</button>
                    </div>
                </div>
                <div v-else>
                    <h3>{{foodToDelete.isActive ? "Ngưng bán" : "Bán lại"}} món ăn</h3>
                    <p>Bạn có chắc chắn {{ foodToDelete.isActive ? "Ngưng bán" : "Bán lại" }} <strong>{{
                            foodToDelete?.name }}</strong>?</p>
                    <div class="confirm-actions">
                        <button @click="lockFood" class="btn-danger">
                            {{ foodToDelete.isActive ? "Ngưng bán" : "Bán lại" }}
                        </button>
                        <button @click="showConfirm = false" class="btn-cancel">Hủy</button>
                    </div>
                </div>
            </div>
        </Teleport>
    </div>
</template>
<style scoped>
/* ==== PAGE WRAPPER ==== */
.fastfood-manager {
    padding: 32px;
    background: #f1f3f6;
    min-height: 100vh;
}

/* ==== HEADER ==== */
.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 28px;
}

.header h2 {
    font-size: 28px;
    font-weight: 800;
}

.btn-add {
    background: wheat;
    color: black;
    padding: 12px 24px;
    border: none;
    font-weight: 700;
    cursor: pointer;
}

/* ==== TABLE CONTAINER ==== */
.table-container {
    background: white;
    overflow: hidden;
}

/* ==== TABLE ==== */
.food-table {
    width: 100%;
    border-collapse: collapse;
}

.food-table th {
    background: #2d3436;
    color: white;
    padding: 14px 12px;
    font-size: 14px;
    font-weight: 700;
    position: sticky;
    top: 0;
    z-index: 2;
}

.food-table td {
    padding: 14px 12px;
    border-bottom: 1px solid #77777769;
    font-size: 14px;
}

/* ==== IMAGE ==== */
.thumb {
    width: 80px;
    height: 60px;
    border-radius: 8px;
    object-fit: cover;
    box-shadow: 0 3px 8px #0002;
}

/* ==== CATEGORY BADGE ==== */
.category-badge {
    padding: 4px 12px;
    font-size: 16px;
    font-weight: 600;
}

/* ==== PRICE ==== */
.price-col {
    font-weight: 700;
    font-size: 16px;
}

/* ==== STATUS BADGE ==== */
.status-badge {
    padding: 6px 12px;
    font-size: 13px;
    font-weight: 700;
}

.status-badge.active {
    background: #d4f5d4;
    color: #1e7e34;
}

.status-badge.inactive {
    background: #fde2e2;
    color: #c0392b;
}

/* ==== ACTION BUTTONS ==== */
.actions button {
    margin: 2px 4px;
    padding: 8px 12px;
    font-size: 12px;
    font-weight: 600;
    border: none;
    cursor: pointer;
}

.btn-edit {
    background: #0984e3;
    color: white;
}

.btn-edit:hover {
    background: #0873c9;
}

.btn-show {
    background: #00b894;
    color: white;
}

.btn-hide {
    background: #b2bec3;
    color: white;
}

.btn-delete {
    background: #d63031;
    color: white;
}

.btn-delete:hover {
    background: #c02627;
}

/* ==== MODAL OVERLAY ==== */
.food-modal,
.confirm-modal {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: white;
    border-radius: 10px; /* Đơn giản hóa radius */
    z-index: 1000;
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2); /* Shadow đơn giản hơn */
    /* Nếu bạn muốn loại bỏ animation, hãy xóa 2 dòng dưới: */
    animation: fadeIn .2s ease-out;
}

@keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
}

/* ==== FOOD MODAL ==== */
.food-modal {
    width: 95%;
    max-width: 550px;
}

.modal-header {
    background: #343a40;
    color: white;
    padding: 14px 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.modal-header h3 {
    font-size: 18px;
    font-weight: 700;
}

.btn-close {
    background: transparent;
    border: none;
    font-size: 24px;
    color: white;
    cursor: pointer;
    line-height: 1;
}

/* ==== FORM & INPUTS ==== */
.modal-form {
    padding: 20px;
}

.form-row {
    display: flex;
    gap: 15px;
    margin-bottom: 15px;
}

.form-group {
    flex: 1;
    margin-bottom: 15px;
}

.form-label {
    font-weight: 600;
    display: block;
    margin-bottom: 5px;
    font-size: 14px;
}

.form-control,
.form-select,
textarea {
    width: 100%;
    padding: 10px;
    border: 1px solid #ced4da;
    transition: border 0.2s;
    font-size: 14px;
}

.form-control:focus,
textarea:focus,
select:focus {
    border-color: #007bff; 
    outline: none;
}

.preview-img {
    width: 100%;
    max-height: 180px;
    border-radius: 8px;
    object-fit: cover;
    margin-top: 10px;
}

/* ==== MODAL ACTIONS (Buttons) ==== */
.modal-actions {
    display: flex;
    gap: 10px;
    margin-top: 20px;
}

.modal-actions button {
    flex: 1;
    padding: 12px;
    font-weight: 700;
    border: none;
    cursor: pointer;
    transition: 0.2s;
}

.btn-save {
    background: #28a745;
    color: white;
}

.btn-save:hover {
    background: #1e7e34;
}

.btn-cancel {
    background: #e9ecef;
    color: #495057;
}

.btn-cancel:hover {
    background: #d3d9df;
}


/* ==== CONFIRM MODAL ==== */
.confirm-modal {
    max-width: 380px;
    padding: 25px;
    text-align: center;
}

.confirm-actions {
    margin-top: 20px;
    display: flex;
    justify-content: center;
    gap: 10px;
}

.btn-danger {
    background: #dc3545;
    color: white;
    padding: 10px 15px;
    border: none;
    font-weight: 700;
}

.btn-danger:hover {
    background: #c82333;
}
</style>
