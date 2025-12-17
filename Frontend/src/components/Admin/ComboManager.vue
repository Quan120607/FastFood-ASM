<script setup>
import api from '@/api'
import { AlertError, AlertSuccess } from '@/Notification'
import { ref, onMounted } from 'vue'

const combos = ref([])

const fastFoods = ref([
    { id: 1, name: "Gà rán" },
    { id: 2, name: "Khoai tây chiên lớn" },
    { id: 3, name: "Pepsi" },
    { id: 4, name: "Burger bò phô mai" }
])

const isModalOpen = ref(false)
const isEditMode = ref(false)
const currentCombo = ref(null)
const comboToDelete = ref(null)
const showConfirm = ref(false)
const previewUrl = ref('');
const selectedFile = ref(null);
const isLockCombo = ref(false);

const form = ref({
    name: '',
    description: '',
    price: 0,
    imageFile: null,
    comboItems: []
})

const openCreateModal = () => {
    isEditMode.value = false
    form.value = { name: '', description: '', price: 0, comboItems: [{ fastFoodId: '', quantity: 1 }] }
    previewUrl.value = ''
    isModalOpen.value = true
}

const openEditModal = (combo) => {
    isEditMode.value = true
    currentCombo.value = combo
    form.value = {
        name: combo.name,
        description: combo.description,
        price: combo.price,
        imageUrl: combo.imageUrl,
        comboItems: combo.comboItems.map(i => ({ ...i }))
    }
    previewUrl.value = combo.imageUrl || ''
    isModalOpen.value = true
}

const closeModal = () => { isModalOpen.value = false }

const onFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
        selectedFile.value = file;
        previewUrl.value = URL.createObjectURL(file)
    }
}

const mapToComboItem = (item) => {
    return {
        FastFoodId: item.fastFoodId,
        Quantity: item.quantity
    }
}

const saveCombo = async () => {
    try {
        const processedItems = form.value.comboItems.map(item => mapToComboItem(item));
        if (form.value.comboItems.length == 0) {
            AlertError("Phải có ít nhất 1 sản phẩm trong combo");
            return;
        }

        if (isEditMode.value) {

            const formData = new FormData();
            formData.append("Name", form.value.name);
            formData.append("Price", form.value.price);
            formData.append("Description", form.value.description);
            formData.append("ComboItems", JSON.stringify(processedItems));
            if (selectedFile.value) {
                formData.append("ImageFile", selectedFile.value);
            }

            const res = await api.put(`/combos/${currentCombo.value.comboId}`, formData, {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            });

            Object.assign(currentCombo.value, ...res.data);
            AlertSuccess('Cập nhật thành công!')
        } else {
            if (!selectedFile) {
                AlertError("Vui lòng chọn ảnh cho combo");
                return;
            }
            const formData = new FormData();
            formData.append("Name", form.value.name);
            formData.append("Price", form.value.price);
            formData.append("Description", form.value.description);
            formData.append("ComboItems", JSON.stringify(processedItems));
            formData.append("ImageFile", selectedFile.value);

            const res = await api.post("/combos", formData, {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            });
            combos.value.push(...res.data);
            AlertSuccess('Thêm Combo thành công!')
        }
        closeModal()
    }
    catch (e) {
        console.log("Có lỗi xảy ra",e.response);   
    }
}

const toggleActive = (combo) => {
    comboToDelete.value = combo
    showConfirm.value = true;
    isLockCombo.value = true;
}

const lockCombo = async () => {
    try {
        const res = await api.put(`/combos/lock/${comboToDelete.value.comboId}`);
        console.log("Lock Combo: ", res.data);
        comboToDelete.value.isActive = !comboToDelete.value.isActive;
        showConfirm.value = false
        AlertSuccess(`${comboToDelete.value.isActive ? "Bán lại": "Ngưng bán"} ${comboToDelete.value.name} thành công`);
        comboToDelete.value = null
    }
    catch (e) {
        console.log("Có lỗi xảy ra", e);
        AlertError("Có lỗi đã xảy ra");
    }
}
const confirmDelete = (combo) => {
    comboToDelete.value = combo
    showConfirm.value = true
    isLockCombo.value = false
}

const deleteCombo = async () => {
  try {
    await api.delete(`/combos/${comboToDelete.value.comboId}`)

    // Xóa thành công
    combos.value = combos.value.filter(c => c.comboId !== comboToDelete.value.comboId)
    AlertSuccess('Xóa combo thành công!')
    
  } catch (e) {
    const status = e.response?.status
    const message = e.response?.data?.message || e.response?.data?.title || 'Không thể xóa combo này'

    // Các lỗi thường gặp
    if (status === 400 || status === 409) {
      if (message.toLowerCase().includes('order')) {
        AlertError('Không thể xóa!<br><small>Combo này đang nằm trong đơn hàng, không thể xóa.</small>')
      } else if (message.toLowerCase().includes('active')) {
        AlertError('Không thể xóa!<br><small>Combo đang được bán, hãy Ngưng bán trước.</small>')
      } else {
        AlertError(`Không thể xóa combo!<br><small>${message}</small>`)
      }
    } else if (status === 404) {
      AlertError('Combo không tồn tại hoặc đã bị xóa')
      // Tải lại danh sách để đồng bộ
      fetchCombos()
    } else {
      AlertError('Có lỗi xảy ra, vui lòng thử lại')
    }

    console.error('Lỗi xóa combo:', e.response || e)
  } finally {
    showConfirm.value = false
    comboToDelete.value = null
  }
}

const formatPrice = (p) => p.toLocaleString('vi-VN')
const formatDate = (d) => new Date(d).toLocaleDateString('vi-VN')

onMounted(async () => {
    const resCombo = await api.get("/combos/admin");
    combos.value = resCombo.data;

    const resFood = await api.get("/fastfoods");
    fastFoods.value = resFood.data;

})
</script>
<template>
    <div class="combo-page">

        <!-- Header -->
        <div class="page-header">
            <h2 class="page-title">Quản lý Combo</h2>
            <button @click="openCreateModal" class="btn btn-primary">
                + Thêm Combo
            </button>
        </div>

        <!-- Table -->
        <div class="table-wrapper">
            <table class="table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Ảnh</th>
                        <th>Tên Combo</th>
                        <th>Mô tả</th>
                        <th>Món</th>
                        <th>Giá</th>
                        <th>Trạng thái</th>
                        <th>Ngày tạo</th>
                        <th class="actions-col">Hành động</th>
                    </tr>
                </thead>

                <tbody>
                    <tr v-for="combo in combos" :key="combo.comboId">
                        <td>#{{ combo.comboId }}</td>

                        <td>
                            <img 
                                :src="combo.imageUrl || 'https://via.placeholder.com/80x60?text=No+Image'" 
                                class="thumb" />
                        </td>

                        <td class="col-name">{{ combo.name }}</td>

                        <td class="col-desc" :title="combo.description">
                            {{ combo.description }}
                        </td>

                        <td class="col-items">
                            <div 
                                v-for="item in combo.comboItems.slice(0,3)" 
                                :key="item.fastFoodId" 
                                class="item-chip">
                                {{ item.fastFood.name }} ×{{ item.quantity }}
                            </div>

                            <span 
                                v-if="combo.comboItems.length > 3" 
                                class="more-chip">
                                +{{ combo.comboItems.length - 3 }} món
                            </span>
                        </td>

                        <td class="col-price">{{ formatPrice(combo.price) }}₫</td>

                        <td>
                            <span 
                                class="badge"
                                :class="combo.isActive ? 'badge-success' : 'badge-danger'"
                            >
                                {{ combo.isActive ? 'Đang bán' : 'Ngưng bán' }}
                            </span>
                        </td>

                        <td>{{ formatDate(combo.createdAt) }}</td>

                        <td class="actions">
                            <button class="btn btn-warning btn-sm" @click="openEditModal(combo)">
                                Sửa
                            </button>
                            <button class="btn btn-danger btn-sm" @click="confirmDelete(combo)">
                                Xóa
                            </button>
                            <button 
                                class="btn btn-secondary btn-sm"
                                @click="toggleActive(combo)"
                            >
                                {{ combo.isActive ? 'Ngưng bán' : 'Bán lại' }}
                            </button>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Modal -->
        <Teleport to="body">
            <div v-if="isModalOpen" class="modal-overlay" @click="closeModal"></div>
            <div v-if="isModalOpen" class="combo-modal">
                <div class="modal-header">
                    <h3>{{ isEditMode ? "Sửa Combo" : "Thêm Combo" }}</h3>
                    <button class="btn-close" @click="closeModal">×</button>
                </div>

                <form @submit.prevent="saveCombo" class="modal-body">

                    <!-- Name + Price -->
                    <div class="form-row">
                        <div class="form-group w-50">
                            <label>Tên Combo</label>
                            <input class="form-control" v-model="form.name" required />
                        </div>

                        <div class="form-group w-50">
                            <label>Giá (₫)</label>
                            <input type="number" class="form-control" v-model.number="form.price" min="0" required />
                        </div>
                    </div>

                    <!-- Description -->
                    <div class="form-group">
                        <label>Mô tả</label>
                        <textarea class="form-control" rows="3" v-model="form.description" required></textarea>
                    </div>

                    <!-- Image -->
                    <div class="form-group">
                        <label>Ảnh Combo</label>
                        <input type="file" class="form-control" @change="onFileChange" accept="image/*" />
                        <img v-if="previewUrl" :src="previewUrl" class="preview-img" />
                    </div>

                    <!-- Items -->
                    <div class="items-section">
                        <h4>Các món trong Combo</h4>

                        <div 
                            v-for="(item, i) in form.comboItems" 
                            :key="i" 
                            class="item-line"
                        >
                            <select v-model="item.fastFoodId" class="form-select" required>
                                <option value="">-- Chọn món --</option>
                                <option 
                                    v-for="food in fastFoods" 
                                    :key="food.fastFoodId" 
                                    :value="food.fastFoodId"
                                >
                                    {{ food.name }}
                                </option>
                            </select>

                            <input 
                                type="number" 
                                min="1" 
                                class="form-control qty"
                                v-model.number="item.quantity"
                            />

                            <button 
                                type="button" 
                                class="btn-remove"
                                @click="form.comboItems.splice(i,1)"
                            >
                                ×
                            </button>
                        </div>

                        <button 
                            type="button" 
                            class="btn btn-outline-primary btn-sm mt-1"
                            @click="form.comboItems.push({ fastFoodId:'', quantity:1 })"
                        >
                            + Thêm món
                        </button>
                    </div>

                    <div class="modal-footer">
                        <button class="btn btn-primary" type="submit">
                            {{ isEditMode ? "Cập nhật" : "Thêm Combo" }}
                        </button>
                        <button class="btn btn-secondary" type="button" @click="closeModal">
                            Hủy
                        </button>
                    </div>
                </form>
            </div>
        </Teleport>

        <!-- Confirm Delete -->
        <Teleport to="body">
            <div v-if="showConfirm" class="modal-overlay" @click="showConfirm = false"></div>

            <div v-if="showConfirm" class="confirm-modal">
                <h3>
                    {{ isLockCombo ? "Thay đổi trạng thái" : "Xóa Combo" }}
                </h3>

                <p>
                    <strong>{{ comboToDelete?.name }}</strong>
                </p>

                <div class="confirm-actions">
                    <button 
                        class="btn btn-danger"
                        @click="isLockCombo ? lockCombo() : deleteCombo()"
                    >
                        {{ isLockCombo ? (comboToDelete.isActive ? "Ngưng bán" : "Bán lại") : "Xóa" }}
                    </button>

                    <button class="btn btn-secondary" @click="showConfirm = false">
                        Hủy
                    </button>
                </div>
            </div>
        </Teleport>
    </div>
</template>

<style scoped>
/* ================================
   PAGE LAYOUT
================================ */
.page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 18px;
}

.page-title {
    font-size: 24px;
    font-weight: 700;
    color: #2b2b2b;
}


/* ================================
   BUTTONS
================================ */

.btn-sm {
    padding: 6px 10px;
}

.btn-primary {
    background: linear-gradient(135deg, #ff7a00, #ff9d3f);
    color: white;
}
.btn-primary:hover {
    opacity: 0.9;
}

.btn-warning {
    background: #ffdd57;
    color: #333;
}
.btn-warning:hover {
    background: #ffe78a;
}

.btn-danger {
    background: #ff4b4b;
    color: white;
}
.btn-danger:hover {
    background: #ff6b6b;
}

.btn-secondary {
    background: #888;
    color: white;
}
.btn-secondary:hover {
    background: #a6a6a6;
}

.btn-outline-primary {
    border: 2px solid #ff7a00;
    background: white;
    color: #ff7a00;
    font-weight: 600;
}
.btn-outline-primary:hover {
    background: #fff2e6;
}

/* ================================
   TABLE
================================ */
.table-wrapper {
    background: white;
    padding: 20px;
    box-shadow: 0 4px 10px rgba(0,0,0,0.06);
}

.table {
    width: 100%;
    border-collapse: collapse;
}

.table th {
    background: #fafafa;
    padding: 12px;
    font-weight: 700;
    font-size: 14px;
    text-align: left;
    border-bottom: 2px solid #eee;
}

.table td {
    padding: 12px;
    border-bottom: 1px solid #f2f2f2;
    vertical-align: middle;
    font-size: 14px;
}

.table tr:hover {
    background: #fff8f0;
}

.thumb {
    width: 80px;
    height: 60px;
    object-fit: cover;
    border: 1px solid #eee;
}


/* ================================
   STATUS BADGE
================================ */
.badge {
    padding: 6px 12px;
    font-size: 13px;
    font-weight: 600;
}

.badge-success {
    background: #d9f7be;
    color: #237804;
}

.badge-danger {
    background: #ffd8d8;
    color: #a8071a;
}


/* ================================
   ITEM CHIPS
================================ */
.item-chip {
    background: #fff4e6;
    padding: 4px 10px;
    margin-bottom: 4px;
    font-size: 12px;
    display: inline-block;
    border: 1px solid #ffd2a3;
}
.item-chip:hover {
    background: #ffe9d3;
}

.more-chip {
    font-size: 12px;
    color: #ff7a00;
    font-weight: 600;
}


/* ================================
   MODAL
================================ */
.modal-overlay {
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.45);
    backdrop-filter: blur(3px);
    z-index: 20;
}

.combo-modal {
    position: fixed;
    top: 50%;
    left: 50%;
    width: 600px;
    padding: 0;
    background: white;
    transform: translate(-50%, -50%);
    z-index: 30;
    box-shadow: 0 6px 20px rgba(0,0,0,0.12);
}

.modal-header {
    padding: 16px 20px;
    border-bottom: 1px solid #eee;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.modal-header h3 {
    margin: 0;
}

.btn-close {
    background: none;
    border: none;
    font-size: 22px;
    cursor: pointer;
    padding: 4px;
}

.modal-body {
    padding: 20px;
}

.modal-footer {
    padding: 16px 20px;
    border-top: 1px solid #eee;
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}


/* ================================
   FORM
================================ */
.form-row {
    display: flex;
    gap: 12px;
}

.form-group {
    margin-bottom: 14px;
}

.form-control,
.form-select {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #ddd;
    font-size: 14px;
    transition: 0.2s;
}

.form-control:focus,
.form-select:focus {
    border-color: #ff9d3f;
    box-shadow: 0 0 0 3px rgba(255, 153, 51, 0.25);
    outline: none;
}

/* Items list in modal */
.item-line {
    display: flex;
    gap: 8px;
    margin-bottom: 10px;
}

.qty {
    width: 80px;
}

.btn-remove {
    width: 32px;
    height: 32px;
    border: none;
    background: #ff4b4b;
    color: white;
    font-size: 18px;
    cursor: pointer;
}
.btn-remove:hover {
    background: #ff6b6b;
}

/* Preview image */
.preview-img {
    width: 100%;
    max-height: 180px;
    object-fit: cover;
    border-radius: 8px;
    margin-top: 8px;
    border: 1px solid #eee;
}


/* ================================
   CONFIRM MODAL
================================ */
.confirm-modal {
    position: fixed;
    top: 50%;
    left: 50%;
    width: 360px;
    background: white;
    padding: 22px;
    transform: translate(-50%, -50%);
    z-index: 30;
    box-shadow: 0 6px 20px rgba(0,0,0,0.12);
}

.confirm-actions {
    margin-top: 18px;
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}
</style>