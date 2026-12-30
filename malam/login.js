// SIMULASI DATABASE PENGGUNA (hanya untuk demo, TIDAK AMAN UNTUK PRODUKSI!)
// Data akan disimpan di localStorage.
let usersDB = JSON.parse(localStorage.getItem('simulatedUsersDB')) || [
    { username: 'admin', password: 'password123' },
    { username: 'a', password: '1' }
];

// Fungsi untuk menyimpan database ke localStorage
function saveUsersDB() {
    localStorage.setItem('simulatedUsersDB', JSON.stringify(usersDB));
}

// Fungsi untuk memeriksa kredensial
function authenticateUser(username, password) {
    const user = usersDB.find(u => u.username === username && u.password === password);
    return user ? true : false;
}

// Fungsi untuk mendaftarkan pengguna baru
function registerUser(username, password) {
    // Cek apakah username sudah ada
    if (usersDB.some(u => u.username === username)) {
        return { success: false, message: 'Username already exists.' };
    }

    usersDB.push({ username, password });
    saveUsersDB(); // Simpan perubahan ke localStorage
    return { success: true, message: 'Registration successful! You can now login.' };
}

// Fungsi untuk menyimpan status login
function setLoginStatus(isLoggedIn, username = null) {
    if (isLoggedIn) {
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('loggedInUser', username);
    } else {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('loggedInUser');
    }
}

// Fungsi untuk mendapatkan status login
function getLoginStatus() {
    return localStorage.getItem('isLoggedIn') === 'true';
}

// Handler untuk halaman login/registrasi (login.html)
if (window.location.pathname.endsWith('login.html') || window.location.pathname.endsWith('/')) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const loginErrorMessage = document.getElementById('loginErrorMessage');
    const registerErrorMessage = document.getElementById('registerErrorMessage');
    const registerSuccessMessage = document.getElementById('registerSuccessMessage');

    const showRegisterLink = document.getElementById('showRegister');
    const showLoginLink = document.getElementById('showLogin');
    const loginBox = document.getElementById('loginBox');
    const registerBox = document.getElementById('registerBox');
    const authContainer = document.querySelector('.auth-container');


    // Redirect jika sudah login
    if (getLoginStatus()) {
        window.location.href = 'dashboard.html';
    }

    // Toggle antara form login dan registrasi
    showRegisterLink.addEventListener('click', (e) => {
        e.preventDefault();
        authContainer.classList.add('show-register');
        // Clear messages when switching forms
        loginErrorMessage.classList.remove('show');
        registerErrorMessage.classList.remove('show');
        registerSuccessMessage.classList.remove('show');
    });

    showLoginLink.addEventListener('click', (e) => {
        e.preventDefault();
        authContainer.classList.remove('show-register');
        // Clear messages when switching forms
        loginErrorMessage.classList.remove('show');
        registerErrorMessage.classList.remove('show');
        registerSuccessMessage.classList.remove('show');
    });


    // Handler Login Form
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const usernameInput = document.getElementById('loginUsername').value;
            const passwordInput = document.getElementById('loginPassword').value;

            if (authenticateUser(usernameInput, passwordInput)) {
                setLoginStatus(true, usernameInput);
                loginErrorMessage.classList.remove('show');
                window.location.href = 'dashboard.html';
            } else {
                loginErrorMessage.textContent = 'Invalid username or password.';
                loginErrorMessage.classList.add('show');
            }
        });
    }

    // Handler Register Form
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const regUsername = document.getElementById('regUsername').value;
            const regPassword = document.getElementById('regPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;

            // Clear previous messages
            registerErrorMessage.classList.remove('show');
            registerSuccessMessage.classList.remove('show');

            if (regPassword !== confirmPassword) {
                registerErrorMessage.textContent = 'Passwords do not match.';
                registerErrorMessage.classList.add('show');
                return;
            }
            if (regUsername.length < 3) {
                 registerErrorMessage.textContent = 'Username must be at least 3 characters.';
                registerErrorMessage.classList.add('show');
                return;
            }
            if (regPassword.length < 6) {
                registerErrorMessage.textContent = 'Password must be at least 6 characters.';
                registerErrorMessage.classList.add('show');
                return;
            }


            const result = registerUser(regUsername, regPassword);

            if (result.success) {
                registerSuccessMessage.textContent = result.message;
                registerSuccessMessage.classList.add('show');
                registerForm.reset(); // Clear form
                // Optionally switch back to login form after successful registration
                setTimeout(() => {
                    authContainer.classList.remove('show-register');
                    registerSuccessMessage.classList.remove('show'); // Hide success message after switching
                }, 2000); // Wait 2 seconds then switch
            } else {
                registerErrorMessage.textContent = result.message;
                registerErrorMessage.classList.add('show');
            }
        });
    }
}

// Handler untuk halaman dashboard (index.html)
if (window.location.pathname.includes('dashboard.html')) {
    // Pastikan user sudah login
    if (!getLoginStatus()) {
        window.location.href = 'login.html'; // Redirect to login if not logged in
    }

    // Set username di header dashboard
    const loggedInUserSpan = document.querySelector('.dashboard-header .username');
    if (loggedInUserSpan) {
        const username = localStorage.getItem('loggedInUser');
        if (username) {
            loggedInUserSpan.textContent = username;
        }
    }

    // Logout button handler
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            setLoginStatus(false);
            window.location.href = 'login.html'; // Redirect to login page
        });
    }
}