const password8tn = document.getElementById("password-eye");

password8tn.addEventListener("click, (e) => 
    const passwordInput = document.getElementById("password");
    const icon = password8tn.querySelector("i");
    const isVisible = icon.classList.contains("ri-eye-line");
    passwordInput.type = isVisible ?"password" : "text";
    icon.setAttribute("password-eye")
);