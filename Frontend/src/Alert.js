import Swal from "sweetalert2";

export const AlertSuccess = (message) => {
  Swal.fire({
    toast: true,
    position: "bottom-end",       // góc dưới bên phải
    icon: "success",
    title: message,
    showConfirmButton: false,
    timer: 2000,
    timerProgressBar: true
  });
};

export const AlertError = (message) => {
  Swal.fire({
    toast: true,
    position: "bottom-end",       // góc dưới bên phải
    icon: "error",
    title: message,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true
  });
};
