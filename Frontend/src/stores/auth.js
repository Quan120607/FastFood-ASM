import { defineStore } from "pinia";
import { ref } from "vue";

export const useAuthStore = defineStore("auth", () => {
    const isLogin = ref(localStorage.getItem("login") === "true");
    const userName = ref(localStorage.getItem("userName") ?? "Default");
    const userId = ref(localStorage.getItem("userId") ?? "");
    const userRole = ref(localStorage.getItem("role") ?? "Customer")

    function login(name,id,role) {
        localStorage.setItem("login", "true");
        localStorage.setItem("userName", name);
        localStorage.setItem("userId", id);
        localStorage.setItem("role", role);

        isLogin.value = true;
        userName.value = name;
        userId.value = id;
        userRole.value = role;
    }

    function logout() {
        localStorage.clear();
        isLogin.value = false;
        userName.value = "Default";
        userId.value = "";
        userRole.value = "Customer";
    }

    return { isLogin, userName, userId,userRole, login, logout };
});