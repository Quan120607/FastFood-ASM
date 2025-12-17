<script setup>
import api from '@/api'
import { AlertError, AlertSuccess } from '@/Notification'
import useVuelidate from '@vuelidate/core'
import { helpers, required } from '@vuelidate/validators'
import { onMounted, ref } from 'vue'

const users = ref([])

// Modal
const isModalOpen = ref(false)
const isEditMode = ref(false)
const currentUser = ref(null)
const userToDelete = ref(null)
const showConfirm = ref(false)

const form = ref({
    userId: null,
    username: '',
    email: '',
    fullName: '',
    phone: '',
    address: '',
    dateOfBirth: null,
    userRole: 1,
    password: ''
})

const phoneValidator = helpers.withMessage(
    'Số điện thoại không hợp lệ',
    value => /^0\d{9}$/.test(value)
);

const rules = {
    form: {
        phone: {
            required: helpers.withMessage('Vui lòng nhập số điện thoại', required),
            phoneValidator
        }
    }
}

const v$ = useVuelidate(rules, { form });

// Mở modal thêm
const openCreateModal = () => {
    isEditMode.value = false
    form.value = {userId: null, username: '', email: '', fullName: '', phone: '', address: '', dateOfBirth: null, userRole: 1, password: '' }
    isModalOpen.value = true
}

// Mở modal sửa
const openEditModal = (user) => {
    isEditMode.value = true
    currentUser.value = user
    form.value = {
        userId: user.userId,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        address: user.address,
        dateOfBirth: user.dateOfBirth,
        userRole: user.userRole,
        password: ''
    }
    isModalOpen.value = true
}


const closeModal = () => {
    isModalOpen.value = false
    currentUser.value = null
}

const saveUser = async () => {
    try {
        const isValid = await v$.value.form.$validate();
        if (!isValid) return;

        if (isEditMode.value) {
            // Gửi update
            const res = await api.put(
                `/users/${form.value.userId}`,
                form.value
            );

            // Sync lại user trong list
            const index = users.value.findIndex(
                u => u.userId === form.value.userId
            );

            if (index !== -1) {
                users.value[index] = {
                    ...users.value[index],
                    ...res.data,
                    userRole: Number(form.value.userRole)
                };
            }
            AlertSuccess('Cập nhật thành công!');
        } 
        else {
            const res = await api.post("/users", {
                username: form.value.username,
                email: form.value.email,
                fullName: form.value.fullName,
                phone: form.value.phone,
                address: form.value.address,
                dateOfBirth: form.value.dateOfBirth,
                userRole: form.value.userRole,
                passwordHash: form.value.password
            });

            users.value.push({
                ...res.data,
                userRole: Number(res.data.userRole)
            });

            AlertSuccess("Thêm người dùng mới thành công!");
        }

        closeModal();
    }
    catch (e) {
        console.error(e);
        AlertError("Có lỗi xảy ra");
    }
};

// Xóa + Khóa/Mở
const confirmDelete = (user) => { userToDelete.value = user; showConfirm.value = true }
const deleteUser = async() => {
    try {

        await api.delete(`/users/${userToDelete.value.userId}`);

        users.value = users.value.filter(u => u.userId !== userToDelete.value.userId)
        AlertSuccess('Đã xóa người dùng!')
        showConfirm.value = false;
    }
    catch (e) {
        if (e.response && e.response.status === 400) {
            AlertError(e.response.data.message);
        }
        else {
            AlertError("Có lỗi xảy ra vui lòng thử lại");
        }
    }
}
const toggleActive = async(user) => {
    await api.put(`/users/lock/${user.userId}`);
    user.isActive = !user.isActive
    AlertSuccess(user.isActive ? 'Đã mở khóa' : 'Đã khóa tài khoản')
}

// Helper
const formatDate = (date) => new Date(date).toLocaleDateString('vi-VN');


onMounted(async() => {
    const res = await api.get("/users");
    users.value = res.data;
})
</script>
<template>
    <div class="user-manager">
        <div class="header">
            <h2>Quản lý người dùng</h2>
            <button @click="openCreateModal" class="btn-add">
                Thêm người dùng
            </button>
        </div>

        <!-- Bảng danh sách -->
        <div class="table-container">
            <table class="user-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Tên đăng nhập</th>
                        <th>Họ tên</th>
                        <th>Email</th>
                        <th>SĐT</th>
                        <th>Vai trò</th>
                        <th>Trạng thái</th>
                        <th>Ngày tạo</th>
                        <th>Hành động</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="user in users" :key="user.userId">
                        <td>#{{ user.userId }}</td>
                        <td><strong>{{ user.username }}</strong></td>
                        <td>
                            <div class="user-info">
                                {{ user.fullName }}
                            </div>
                        </td>
                        <td>{{ user.email }}</td>
                        <td>{{ user.phone }}</td>
                        <td>
                            <span
                            class="role-badge"
                            :class="user.userRole === 'Admin' ? 'admin' : 'customer'"
                            >
                            {{ user.userRole === 'Admin' ? 'Quản trị viên' : 'Khách hàng' }}
                            </span>
                        </td>
                        <td>
                            <span class="status-badge" :class="user.isActive ? 'active' : 'inactive'">
                                {{ user.isActive ? 'Hoạt động' : 'Bị khóa' }}
                            </span>
                        </td>
                        <td>{{ formatDate(user.createdAt) }}</td>
                        <td class="actions">
                            <button @click="openEditModal(user)" class="btn-edit" title="Sửa">Sửa</button>
                            <button @click="toggleActive(user)" class="btn-toggle"
                                :class="user.isActive ? 'lock' : 'unlock'">
                                {{ user.isActive ? 'Khóa' : 'Mở' }}
                            </button>
                            <button @click="confirmDelete(user)" class="btn-delete" title="Xóa">Xóa</button>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Modal Thêm / Sửa -->
        <Teleport to="body">
            <!-- Overlay -->
            <div v-if="isModalOpen" class="modal-overlay" @click="closeModal"></div>

            <div v-if="isModalOpen" class="user-modal">
                <div class="modal-header">
                <h3>{{ isEditMode ? 'Sửa người dùng' : 'Thêm người dùng mới' }}</h3>
                <button @click="closeModal" class="btn-close" aria-label="Đóng">×</button>
                </div>

                <form @submit.prevent="saveUser" class="modal-form">
                <!-- Username + Họ tên -->
                <div class="form-grid">
                    <div class="form-group">
                    <label>Tên đăng nhập <span class="req">*</span></label>
                    <input v-model="form.username" required placeholder="Nhập tên đăng nhập" />
                    </div>
                    <div class="form-group">
                    <label>Họ và tên <span class="req">*</span></label>
                    <input v-model="form.fullName" required placeholder="Nguyễn Văn A" />
                    </div>
                </div>

                <!-- Email + SĐT -->
                <div class="form-grid">
                    <div class="form-group">
                    <label>Email <span class="req">*</span></label>
                    <input v-model="form.email" type="email" required placeholder="example@gmail.com" />
                    </div>
                    <div class="form-group">
                    <label>Số điện thoại <span class="req">*</span></label>
                    <input v-model="form.phone" maxlength="11" required placeholder="0901234567" />
                    <div v-if="v$.form.phone.$error" class="text-danger text-sm mt-1">
                        {{ v$.form.phone.$errors[0].$message }}
                    </div>
                    </div>
                </div>

                <!-- Địa chỉ -->
                <div class="form-group">
                    <label>Địa chỉ <span class="req">*</span></label>
                    <input v-model="form.address" required placeholder="123 Đường ABC, Quận 1, TP.HCM" />
                </div>

                <!-- Ngày sinh + Vai trò -->
                <div class="form-grid">
                    <div class="form-group">
                    <label>Ngày sinh</label>
                    <input v-model="form.dateOfBirth" type="date" />
                    </div>
                    <div class="form-group">
                    <label>Vai trò <span class="req">*</span></label>
                    <select v-model="form.userRole" required>
                        <option :value="1">Khách hàng</option>
                        <option :value="2">Quản trị viên</option>
                    </select>
                    </div>
                </div>

                <!-- Mật khẩu -->
                <div class="form-group">
                    <label>
                    {{ isEditMode ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu' }}
                    <span class="req" v-if="!isEditMode">*</span>
                    </label>
                    <input
                    v-model="form.password"
                    :type="isEditMode ? 'text' : 'password'"
                    :required="!isEditMode"
                    :placeholder="isEditMode ? 'Để trống nếu giữ nguyên mật khẩu cũ' : 'Nhập mật khẩu'"
                    />
                </div>

                <!-- Nút hành động -->
                <div class="modal-actions">
                    <button type="submit" class="btn-save">
                    {{ isEditMode ? 'Cập nhật' : 'Thêm mới' }}
                    </button>
                    <button type="button" @click="closeModal" class="btn-cancel">
                    Hủy bỏ
                    </button>
                </div>
                </form>
            </div>
            </Teleport>

        <!-- Confirm xóa -->
        <Teleport to="body">
            <div v-if="showConfirm" class="modal-overlay" @click="showConfirm = false"></div>
            <div v-if="showConfirm" class="confirm-modal">
                <h3>Xác nhận xóa</h3>
                <p>Bạn có chắc chắn muốn xóa người dùng <strong>{{ userToDelete?.fullName }}</strong> không?</p>
                <div class="confirm-actions">
                    <button @click="deleteUser" class="btn-danger">Xóa vĩnh viễn</button>
                    <button @click="showConfirm = false" class="btn-cancel ">Hủy</button>
                </div>
            </div>
        </Teleport>
    </div>
</template>
<style scoped>
.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
}

.btn-add {
    background: rgb(81, 81, 212);
    color: rgb(255, 255, 255);
    padding: 12px 22px;
    font-weight: 600;
    border: none;
}

/* TABLE*/
.table-container {
    background: white;
    overflow: hidden;
    max-height: 550px;
    overflow-y: auto;
}

.user-table {
    width: 100%;
}

.user-table th {
    background: #4338d9;
    color: white;
    padding: 14px 16px;
    text-align: left;
    font-size: 14px;
}

.user-table td {
    padding: 14px 12px;
    border-bottom: 3px solid #edf1f5;
    font-size: 14px;
    color: #374151;
}

.role-badge {
    padding: 5px 14px;
    font-size: 12px;
    font-weight: 600;
}

.role-badge.admin {
    background: #ff4757;
    color: white;
}

.role-badge.customer {
    background: #2ecc71;
    color: white;
}

.status-badge {
    padding: 5px 14px;
    font-size: 12px;
    font-weight: bold;
}

.status-badge.active {
    background: #c7f5d8;
    color: #137a3b;
}

.status-badge.inactive {
    background: #ffe0df;
    color: #b82d29;
}

.actions button {
    margin: 0 4px;
    padding: 7px 12px;
    border: none;
    cursor: pointer;
    font-size: 12px;
    transition: 0.25s;
}

.btn-edit {
    background: #186496;
    color: white;
}

.btn-edit:hover {
    opacity: 0.9;
}

.btn-delete {
    background: #e74c3c;
    color: white;
}

.btn-delete:hover {
    opacity: 0.9;
}

.btn-toggle.lock {
    background: #797e7e;
    color: white;
}

.btn-toggle.unlock {
    background: #27ae60;
    color: white;
}

/* MODAL */
.modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(1px); 
    z-index: 999;
}

.user-modal {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 90%;
    max-width: 480px; 
    max-height: 85vh; 
    overflow-y: auto; 
    background: white;
    border-radius: 8px; /* Bo góc nhẹ */
    z-index: 1000;
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
    border: 1px solid #e2e8f0; 
}


.modal-header {
    background: white;
    color: #1e293b; 
    padding: 16px 20px;
    border-radius: 8px 8px 0 0;
    font-size: 16px;
    font-weight: 600;
    display: flex; 
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #e2e8f0; 
}

.modal-header h3 {
    margin: 0;
    font-size: 18px;
}

.btn-close {
    background: none;
    border: none;
    color: #64748b;
    font-size: 24px;
    cursor: pointer;
    padding: 0;
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    border-radius: 4px;
    transition: 0.2s;
    opacity: 0.7;
}

.btn-close:hover {
    background: #f1f5f9; 
    opacity: 1;
}

.modal-form {
    padding: 20px;
}

/* Grid 2 cột đều nhau */
.form-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px; 
    margin-bottom: 12px; 
}

.form-group {
    margin-bottom: 12px; 
}

.form-group label {
    display: block;
    font-weight: 500;
    margin-bottom: 4px;
    color: #334155;
    font-size: 13px; 
}

.req {
    color: #ef4444;
}

.form-group input,
.form-group select {
    width: 100%;
    padding: 10px 12px; 
    border: 1px solid #cbd5e1;
    border-radius: 6px; 
    background: white;
    font-size: 14px;
    transition: all 0.2s;
}

.form-group input:focus,
.form-group select:focus {
    outline: none;
    border-color: #3b82f6;
    background: white;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); 
}

.text-danger {
    color: #ef4444;
    font-size: 12px;
}

.modal-actions {
    display: flex;
    gap: 10px; 
    margin-top: 20px;
}

.btn-save,
.btn-cancel {
    flex: 1;
    padding: 10px;
    border: none;
    border-radius: 6px;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
    transition: background 0.2s;
}

.btn-save {
    background: #16a34a; 
    color: white;
}

.btn-save:hover {
    background: #15803d;
}

.btn-cancel {
    background: #64748b; 
    color: white;
}

.btn-cancel:hover {
    background: #475569;
}
/* --- CONFIRM DELETE --- */
.confirm-modal {
    padding: 28px;
    max-width: 420px;
    text-align: center;
}

.confirm-modal h3 {
    margin-bottom: 10px;
}

.confirm-actions {
    margin-top: 20px;
    display: flex;
    justify-content: space-between;
    gap: 12px;
}

.btn-danger {
    flex: 1;
    background: #e11d48;
    color: white;
    padding: 14px;
    border-radius: 10px;
    font-weight: 600;
}

.btn-danger:hover {
    opacity: 0.9;
}

</style>