// SIMULASI DATABASE PENGGUNA (hanya untuk demo, TIDAK AMAN UNTUK PRODUKSI!)
// Data akan disimpan di localStorage.
let usersDB = JSON.parse(localStorage.getItem('simulatedUsersDB')) || [
    { username: 'admin', password: 'password123', role: 'Administrator', status: 'Active' },
    { username: 'john.doe', password: 'securepassword', role: 'Editor', status: 'Active' },
    { username: 'jane.smith', password: 'pass123', role: 'Viewer', status: 'Pending' }
];

// Fungsi untuk menyimpan database ke localStorage
function saveUsersDB() {
    localStorage.setItem('simulatedUsersDB', JSON.stringify(usersDB));
}

// --- Helper Functions for User Management ---

// Mendapatkan semua user
function getAllUsers() {
    return usersDB.map(user => ({ ...user })); // Return a copy to prevent direct modification
}

// Menambahkan user baru
function addUser(username, password, role = 'Viewer', status = 'Pending') {
    if (usersDB.some(u => u.username === username)) {
        return { success: false, message: 'Username already exists.' };
    }
    const newUser = { username, password, role, status };
    usersDB.push(newUser);
    saveUsersDB();
    return { success: true, message: 'User added successfully.', user: newUser };
}

// Mengupdate user
function updateUser(oldUsername, newUsername, newPassword, newRole, newStatus) {
    const index = usersDB.findIndex(u => u.username === oldUsername);
    if (index === -1) {
        return { success: false, message: 'User not found.' };
    }
    // Check if newUsername already exists and is not the current user
    if (newUsername !== oldUsername && usersDB.some(u => u.username === newUsername)) {
        return { success: false, message: 'New username already taken.' };
    }

    usersDB[index].username = newUsername;
    usersDB[index].password = newPassword; // In a real app, you'd hash this
    usersDB[index].role = newRole;
    usersDB[index].status = newStatus;
    saveUsersDB();
    return { success: true, message: 'User updated successfully.', user: usersDB[index] };
}

// Menghapus user
function deleteUser(username) {
    const initialLength = usersDB.length;
    usersDB = usersDB.filter(u => u.username !== username);
    saveUsersDB();
    if (usersDB.length < initialLength) {
        return { success: true, message: 'User deleted successfully.' };
    }
    return { success: false, message: 'User not found.' };
}

// --- Existing Authentication Functions ---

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

    usersDB.push({ username, password, role: 'Viewer', status: 'Pending' }); // Default role/status for new registrations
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
    if (showRegisterLink && showLoginLink && authContainer) {
        showRegisterLink.addEventListener('click', (e) => {
            e.preventDefault();
            authContainer.classList.add('show-register');
            // Clear messages when switching forms
            if (loginErrorMessage) loginErrorMessage.classList.remove('show');
            if (registerErrorMessage) registerErrorMessage.classList.remove('show');
            if (registerSuccessMessage) registerSuccessMessage.classList.remove('show');
        });

        showLoginLink.addEventListener('click', (e) => {
            e.preventDefault();
            authContainer.classList.remove('show-register');
            // Clear messages when switching forms
            if (loginErrorMessage) loginErrorMessage.classList.remove('show');
            if (registerErrorMessage) registerErrorMessage.classList.remove('show');
            if (registerSuccessMessage) registerSuccessMessage.classList.remove('show');
        });
    }


    // Handler Login Form
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const usernameInput = document.getElementById('loginUsername').value;
            const passwordInput = document.getElementById('loginPassword').value;

            if (authenticateUser(usernameInput, passwordInput)) {
                setLoginStatus(true, usernameInput);
                if (loginErrorMessage) loginErrorMessage.classList.remove('show');
                window.location.href = 'index.html';
            } else {
                if (loginErrorMessage) {
                    loginErrorMessage.textContent = 'Invalid username or password.';
                    loginErrorMessage.classList.add('show');
                }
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
            if (registerErrorMessage) registerErrorMessage.classList.remove('show');
            if (registerSuccessMessage) registerSuccessMessage.classList.remove('show');

            if (regPassword !== confirmPassword) {
                if (registerErrorMessage) {
                    registerErrorMessage.textContent = 'Passwords do not match.';
                    registerErrorMessage.classList.add('show');
                }
                return;
            }
            if (regUsername.length < 3) {
                if (registerErrorMessage) {
                    registerErrorMessage.textContent = 'Username must be at least 3 characters.';
                    registerErrorMessage.classList.add('show');
                }
                return;
            }
            if (regPassword.length < 6) {
                if (registerErrorMessage) {
                    registerErrorMessage.textContent = 'Password must be at least 6 characters.';
                    registerErrorMessage.classList.add('show');
                }
                return;
            }


            const result = registerUser(regUsername, regPassword);

            if (result.success) {
                if (registerSuccessMessage) {
                    registerSuccessMessage.textContent = result.message;
                    registerSuccessMessage.classList.add('show');
                }
                registerForm.reset(); // Clear form
                // Optionally switch back to login form after successful registration
                setTimeout(() => {
                    if (authContainer) authContainer.classList.remove('show-register');
                    if (registerSuccessMessage) registerSuccessMessage.classList.remove('show'); // Hide success message after switching
                }, 2000); // Wait 2 seconds then switch
            } else {
                if (registerErrorMessage) {
                    registerErrorMessage.textContent = result.message;
                    registerErrorMessage.classList.add('show');
                }
            }
        });
    }
}

// Export functions for dashboard.js (in a real module system, you'd use export/import)
// For simple script tags, we'll attach them to the window object or rely on global scope
window.getAllUsers = getAllUsers;
window.addUser = addUser;
window.updateUser = updateUser;
window.deleteUser = deleteUser;