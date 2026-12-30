document.addEventListener('DOMContentLoaded', () => {
    // Check if on dashboard page and logged in (auth.js handles redirect if not)
    if (!window.location.pathname.includes('dashboard.html')) {
        return; // Only run dashboard specific JS on index.html
    }

    // ----------------- Sidebar Toggle -----------------
    const toggleSidebarBtn = document.querySelector('.toggle-sidebar-btn');
    const sidebar = document.querySelector('.sidebar');
    const dashboardContainer = document.querySelector('.dashboard-container');
    const pageTitle = document.getElementById('pageTitle');

    toggleSidebarBtn.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');
        dashboardContainer.classList.toggle('sidebar-collapsed');
    });

    // ----------------- Navigation Logic -----------------
    const navItems = document.querySelectorAll('.main-nav .nav-item');
    const pageContents = document.querySelectorAll('.page-content');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            // If it's a submenu toggle, don't change page
            if (item.classList.contains('has-submenu')) {
                item.classList.toggle('open');
                e.preventDefault(); // Prevent default link behavior for submenu parents
                return;
            }

            // For regular page links
            if (item.dataset.page) { // Only process if data-page exists
                e.preventDefault(); // Prevent default link behavior

                // Remove 'active' class from all nav items and page contents
                navItems.forEach(nav => nav.classList.remove('active'));
                pageContents.forEach(page => page.classList.remove('active'));

                // Add 'active' class to clicked nav item
                item.classList.add('active');

                // Get the data-page attribute to find the corresponding content
                const targetPageId = item.dataset.page;
                const targetPage = document.getElementById(targetPageId);

                // Add 'active' class to the target page content
                if (targetPage) {
                    targetPage.classList.add('active');
                    // Update header title
                    // Prioritize h3, then fallback to data-page, then default
                    let newTitle = targetPage.querySelector('h3') ? targetPage.querySelector('h3').textContent :
                                   (targetPageId.replace(/-/g, ' ').split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '));
                    pageTitle.textContent = newTitle;


                    // On mobile, hide sidebar after clicking a page
                    if (window.innerWidth <= 992) {
                        sidebar.classList.remove('active');
                    }
                }
            }
        });
    });

    // Initial load: ensure overview page is active and title is set
    const initialPage = document.querySelector('.main-nav .nav-item[data-page="overview"]');
    if (initialPage) {
        initialPage.click(); // Simulate click to activate
    }

    // ----------------- Chart.js Configurations (Updated & Improved) -----------------
    // Function to create common chart options
    const getCommonChartOptions = (legendDisplay = false) => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: legendDisplay,
                position: 'bottom',
                labels: {
                    font: {
                        family: 'Poppins'
                    }
                }
            },
            tooltip: {
                mode: 'index',
                intersect: false,
                backgroundColor: 'rgba(0,0,0,0.7)',
                titleFont: { family: 'Poppins', size: 14, weight: 'bold' },
                bodyFont: { family: 'Poppins', size: 12 },
                padding: 10,
                boxPadding: 5,
                borderColor: '#ddd',
                borderWidth: 1,
                cornerRadius: 8
            }
        },
        scales: {
            x: {
                grid: {
                    display: false,
                    drawBorder: false
                },
                ticks: {
                    font: {
                        family: 'Poppins',
                        size: 10
                    },
                    color: '#666'
                }
            },
            y: {
                beginAtZero: true,
                grid: {
                    color: '#e0e0e0',
                    borderDash: [5, 5]
                },
                ticks: {
                    font: {
                        family: 'Poppins',
                        size: 10
                    },
                    color: '#666',
                    callback: function(value) {
                        return value.toLocaleString(); // Add commas for thousands
                    }
                }
            }
        }
    });

    // Sales Performance Chart (Line Chart)
    const salesCtx = document.getElementById('salesChart');
    if (salesCtx) {
        new Chart(salesCtx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
                datasets: [{
                    label: 'Sales ($)',
                    data: [12000, 19000, 10000, 15000, 22000, 30000, 28000, 35000, 25000, 40000, 32000, 45000],
                    borderColor: '#4CAF50', // Primary Green
                    backgroundColor: 'rgba(76, 175, 80, 0.1)',
                    fill: true,
                    tension: 0.4,
                    pointRadius: 5,
                    pointBackgroundColor: '#4CAF50',
                    pointBorderColor: '#fff',
                    pointHoverRadius: 7,
                    pointHoverBackgroundColor: '#4CAF50',
                    pointHoverBorderColor: '#fff'
                }]
            },
            options: getCommonChartOptions(false) // No legend for single dataset
        });
    }

    // User Acquisition Chart (Bar Chart)
    const userAcquisitionCtx = document.getElementById('userAcquisitionChart');
    if (userAcquisitionCtx) {
        new Chart(userAcquisitionCtx, {
            type: 'bar',
            data: {
                labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'],
                datasets: [{
                    label: 'New Users',
                    data: [250, 320, 180, 400, 280],
                    backgroundColor: [
                        '#2196F3', // Blue
                        '#FFC107', // Amber
                        '#4CAF50', // Green
                        '#03A9F4', // Light Blue
                        '#FF9800' // Orange
                    ],
                    borderColor: [
                        '#2196F3',
                        '#FFC107',
                        '#4CAF50',
                        '#03A9F4',
                        '#FF9800'
                    ],
                    borderWidth: 1,
                    borderRadius: 5 // Rounded bars
                }]
            },
            options: getCommonChartOptions(false)
        });
    }

    // Revenue Growth Chart (for Reports page)
    const revenueGrowthCtx = document.getElementById('revenueGrowthChart');
    if (revenueGrowthCtx) {
        new Chart(revenueGrowthCtx, {
            type: 'line',
            data: {
                labels: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024', 'Q1 2025', 'Q2 2025'],
                datasets: [{
                    label: 'Revenue ($)',
                    data: [80000, 95000, 110000, 105000, 130000, 145000],
                    borderColor: '#FFC107', // Amber
                    backgroundColor: 'rgba(255, 193, 7, 0.2)',
                    fill: true,
                    tension: 0.3,
                    pointRadius: 4,
                    pointBackgroundColor: '#FFC107',
                    pointBorderColor: '#fff',
                }]
            },
            options: getCommonChartOptions(false)
        });
    }


    // ----------------- Responsive Sidebar for Mobile -----------------
    const mediaQuery = window.matchMedia('(max-width: 992px)');

    function handleMediaQueryChange(e) {
        if (e.matches) {
            // Small screen
            sidebar.classList.remove('active'); // Ensure hidden by default
            dashboardContainer.classList.remove('sidebar-collapsed'); // Full margin for main content
            sidebar.classList.remove('collapsed'); // Ensure it's not in collapsed state when hidden
        } else {
            // Larger screen
            sidebar.classList.remove('active'); // Remove 'active' if it was set
            // You can decide if sidebar should be collapsed by default on larger screens
            // sidebar.classList.add('collapsed'); // uncomment to start collapsed on desktop
            // dashboardContainer.classList.add('sidebar-collapsed'); // uncomment to start collapsed on desktop
        }
    }

    // Initial check
    handleMediaQueryChange(mediaQuery);

    // Listen for changes
    mediaQuery.addEventListener('change', handleMediaQueryChange);

    // Toggle button for mobile sidebar
    toggleSidebarBtn.addEventListener('click', () => {
        if (window.innerWidth <= 992) {
            sidebar.classList.toggle('active'); // 'active' means sidebar is shown
        }
    });

    // Close sidebar when clicking outside on mobile (optional, but good UX)
    const mainContent = document.querySelector('.main-content');
    mainContent.addEventListener('click', (e) => {
        if (window.innerWidth <= 992 && sidebar.classList.contains('active') && !sidebar.contains(e.target) && !toggleSidebarBtn.contains(e.target)) {
            sidebar.classList.remove('active');
        }
    });
});
document.addEventListener('DOMContentLoaded', () => {
    // Check if on dashboard page and logged in (auth.js handles redirect if not)
    if (!window.location.pathname.includes('index.html')) {
        return; // Only run dashboard specific JS on index.html
    }

    // ----------------- Global Elements -----------------
    const toggleSidebarBtn = document.querySelector('.toggle-sidebar-btn');
    const sidebar = document.querySelector('.sidebar');
    const dashboardContainer = document.querySelector('.dashboard-container');
    const pageTitle = document.getElementById('pageTitle');
    const navItems = document.querySelectorAll('.main-nav .nav-item');
    const pageContents = document.querySelectorAll('.page-content');
    const mainContent = document.querySelector('.main-content');

    // ----------------- Sidebar Toggle -----------------
    toggleSidebarBtn.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');
        dashboardContainer.classList.toggle('sidebar-collapsed');
    });

    // ----------------- Navigation Logic -----------------
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            if (item.classList.contains('has-submenu')) {
                item.classList.toggle('open');
                e.preventDefault();
                return;
            }

            if (item.dataset.page) {
                e.preventDefault();

                navItems.forEach(nav => nav.classList.remove('active'));
                pageContents.forEach(page => page.classList.remove('active'));

                item.classList.add('active');

                const targetPageId = item.dataset.page;
                const targetPage = document.getElementById(targetPageId);

                if (targetPage) {
                    targetPage.classList.add('active');
                    let newTitle = targetPage.querySelector('h3') ? targetPage.querySelector('h3').textContent :
                                   (targetPageId.replace(/-/g, ' ').split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '));
                    pageTitle.textContent = newTitle;

                    // Specific actions for User Management page
                    if (targetPageId === 'users') {
                        renderUserTable(); // Re-render table when page is activated
                    }

                    if (window.innerWidth <= 992) {
                        sidebar.classList.remove('active');
                    }
                }
            }
        });
    });

    // Initial load: ensure overview page is active and title is set
    const initialPage = document.querySelector('.main-nav .nav-item[data-page="overview"]');
    if (initialPage) {
        initialPage.click();
    }

    // ----------------- Chart.js Configurations -----------------
    const getCommonChartOptions = (legendDisplay = false) => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: legendDisplay,
                position: 'bottom',
                labels: {
                    font: { family: 'Poppins' }
                }
            },
            tooltip: {
                mode: 'index',
                intersect: false,
                backgroundColor: 'rgba(0,0,0,0.7)',
                titleFont: { family: 'Poppins', size: 14, weight: 'bold' },
                bodyFont: { family: 'Poppins', size: 12 },
                padding: 10,
                boxPadding: 5,
                borderColor: '#ddd',
                borderWidth: 1,
                cornerRadius: 8
            }
        },
        scales: {
            x: {
                grid: { display: false, drawBorder: false },
                ticks: { font: { family: 'Poppins', size: 10 }, color: '#666' }
            },
            y: {
                beginAtZero: true,
                grid: { color: '#e0e0e0', borderDash: [5, 5] },
                ticks: {
                    font: { family: 'Poppins', size: 10 },
                    color: '#666',
                    callback: function(value) { return value.toLocaleString(); }
                }
            }
        }
    });

    const salesCtx = document.getElementById('salesChart');
    if (salesCtx) {
        new Chart(salesCtx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
                datasets: [{
                    label: 'Sales ($)', data: [12000, 19000, 10000, 15000, 22000, 30000, 28000, 35000, 25000, 40000, 32000, 45000],
                    borderColor: '#4CAF50', backgroundColor: 'rgba(76, 175, 80, 0.1)', fill: true, tension: 0.4,
                    pointRadius: 5, pointBackgroundColor: '#4CAF50', pointBorderColor: '#fff', pointHoverRadius: 7
                }]
            },
            options: getCommonChartOptions(false)
        });
    }

    const userAcquisitionCtx = document.getElementById('userAcquisitionChart');
    if (userAcquisitionCtx) {
        new Chart(userAcquisitionCtx, {
            type: 'bar',
            data: {
                labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'],
                datasets: [{
                    label: 'New Users', data: [250, 320, 180, 400, 280],
                    backgroundColor: ['#2196F3', '#FFC107', '#4CAF50', '#03A9F4', '#FF9800'],
                    borderColor: ['#2196F3', '#FFC107', '#4CAF50', '#03A9F4', '#FF9800'],
                    borderWidth: 1, borderRadius: 5
                }]
            },
            options: getCommonChartOptions(false)
        });
    }

    const revenueGrowthCtx = document.getElementById('revenueGrowthChart');
    if (revenueGrowthCtx) {
        new Chart(revenueGrowthCtx, {
            type: 'line',
            data: {
                labels: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024', 'Q1 2025', 'Q2 2025'],
                datasets: [{
                    label: 'Revenue ($)', data: [80000, 95000, 110000, 105000, 130000, 145000],
                    borderColor: '#FFC107', backgroundColor: 'rgba(255, 193, 7, 0.2)', fill: true, tension: 0.3,
                    pointRadius: 4, pointBackgroundColor: '#FFC107', pointBorderColor: '#fff',
                }]
            },
            options: getCommonChartOptions(false)
        });
    }

    // New Chart: Website Traffic (for Reports page)
    const trafficChartCtx = document.getElementById('trafficChart');
    if (trafficChartCtx) {
        new Chart(trafficChartCtx, {
            type: 'doughnut', // Changed to doughnut for variety
            data: {
                labels: ['Direct', 'Referral', 'Social Media', 'Search Engine'],
                datasets: [{
                    label: 'Traffic Source',
                    data: [300, 150, 200, 350],
                    backgroundColor: [
                        '#4CAF50', // Green
                        '#2196F3', // Blue
                        '#FFC107', // Amber
                        '#DC3545'  // Red
                    ],
                    hoverOffset: 10
                }]
            },
            options: getCommonChartOptions(true) // Display legend for pie/doughnut charts
        });
    }

    // ----------------- Responsive Sidebar for Mobile -----------------
    const mediaQuery = window.matchMedia('(max-width: 992px)');
    function handleMediaQueryChange(e) {
        if (e.matches) {
            sidebar.classList.remove('active');
            dashboardContainer.classList.remove('sidebar-collapsed');
            sidebar.classList.remove('collapsed');
        } else {
            sidebar.classList.remove('active');
        }
    }
    handleMediaQueryChange(mediaQuery);
    mediaQuery.addEventListener('change', handleMediaQueryChange);
    toggleSidebarBtn.addEventListener('click', () => {
        if (window.innerWidth <= 992) {
            sidebar.classList.toggle('active');
        }
    });
    mainContent.addEventListener('click', (e) => {
        if (window.innerWidth <= 992 && sidebar.classList.contains('active') && !sidebar.contains(e.target) && !toggleSidebarBtn.contains(e.target)) {
            sidebar.classList.remove('active');
        }
    });

    // ----------------- User Management Section -----------------
    const userTableBody = document.querySelector('#userTable tbody');
    const addNewUserBtn = document.getElementById('addNewUserBtn');
    const userModal = document.getElementById('userModal');
    const closeModalBtn = userModal.querySelector('.close-button');
    const userForm = document.getElementById('userForm');
    const modalTitle = document.getElementById('modalTitle');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const roleSelect = document.getElementById('role');
    const statusSelect = document.getElementById('status');
    const originalUsernameInput = document.getElementById('originalUsername');
    const userFormErrorMessage = document.getElementById('userFormErrorMessage');

    let isEditMode = false; // Flag to determine if modal is for edit or add

    // Function to render (or re-render) the user table
    function renderUserTable() {
        userTableBody.innerHTML = ''; // Clear existing rows
        const users = window.getAllUsers(); // Get users from auth.js (global scope)

        if (users.length === 0) {
            userTableBody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No users found.</td></tr>';
            return;
        }

        users.forEach(user => {
            const row = userTableBody.insertRow();
            row.dataset.username = user.username; // Store username for easy access

            row.innerHTML = `
                <td>${user.username}</td>
                <td>${user.username}@example.com</td>
                <td>${user.role}</td>
                <td><span class="status-badge ${user.status.toLowerCase()}">${user.status}</span></td>
                <td>
                    <button class="btn-icon edit-user" data-username="${user.username}"><i class="fas fa-edit"></i></button>
                    <button class="btn-icon delete-user" data-username="${user.username}"><i class="fas fa-trash-alt"></i></button>
                </td>
            `;
        });

        // Attach event listeners to new buttons
        document.querySelectorAll('.edit-user').forEach(button => {
            button.addEventListener('click', (e) => openUserModalForEdit(e.currentTarget.dataset.username));
        });
        document.querySelectorAll('.delete-user').forEach(button => {
            button.addEventListener('click', (e) => handleDeleteUser(e.currentTarget.dataset.username));
        });
    }

    // Open Add New User Modal
    addNewUserBtn.addEventListener('click', () => {
        isEditMode = false;
        modalTitle.textContent = 'Add New User';
        userForm.reset(); // Clear form fields
        passwordInput.required = true; // Password is required for new users
        originalUsernameInput.value = ''; // Clear original username
        userFormErrorMessage.classList.remove('show'); // Hide any previous error messages
        userModal.style.display = 'flex'; // Show modal
    });

    // Close Modal
    closeModalBtn.addEventListener('click', () => {
        userModal.style.display = 'none';
        userFormErrorMessage.classList.remove('show');
    });

    // Close modal when clicking outside of it
    window.addEventListener('click', (e) => {
        if (e.target === userModal) {
            userModal.style.display = 'none';
            userFormErrorMessage.classList.remove('show');
        }
    });

    // Open User Modal for Editing
    function openUserModalForEdit(usernameToEdit) {
        isEditMode = true;
        modalTitle.textContent = 'Edit User';
        userFormErrorMessage.classList.remove('show');

        const user = window.getAllUsers().find(u => u.username === usernameToEdit);
        if (user) {
            originalUsernameInput.value = user.username; // Store original username
            usernameInput.value = user.username;
            passwordInput.value = user.password; // In a real app, you wouldn't pre-fill password
            passwordInput.required = false; // Password can be optional for edits
            roleSelect.value = user.role;
            statusSelect.value = user.status;
            userModal.style.display = 'flex';
        } else {
            alert('User not found!');
        }
    }

    // Handle User Form Submission (Add/Edit)
    userForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const currentUsername = usernameInput.value.trim();
        const currentPassword = passwordInput.value.trim();
        const currentRole = roleSelect.value;
        const currentStatus = statusSelect.value;

        // Basic validation
        if (currentUsername === '' || (passwordInput.required && currentPassword === '')) {
            userFormErrorMessage.textContent = 'Username and Password are required.';
            userFormErrorMessage.classList.add('show');
            return;
        }
        if (currentUsername.length < 3) {
            userFormErrorMessage.textContent = 'Username must be at least 3 characters.';
            userFormErrorMessage.classList.add('show');
            return;
        }
        if (passwordInput.required && currentPassword.length < 6) {
            userFormErrorMessage.textContent = 'Password must be at least 6 characters.';
            userFormErrorMessage.classList.add('show');
            return;
        }


        let result;
        if (isEditMode) {
            const originalUsername = originalUsernameInput.value;
            result = window.updateUser(originalUsername, currentUsername, currentPassword, currentRole, currentStatus);
        } else {
            result = window.addUser(currentUsername, currentPassword, currentRole, currentStatus);
        }

        if (result.success) {
            userModal.style.display = 'none'; // Close modal
            renderUserTable(); // Re-render table with updated data
        } else {
            userFormErrorMessage.textContent = result.message;
            userFormErrorMessage.classList.add('show');
        }
    });

    // Handle Delete User
    function handleDeleteUser(usernameToDelete) {
        if (confirm(`Are you sure you want to delete user "${usernameToDelete}"?`)) {
            const result = window.deleteUser(usernameToDelete);
            if (result.success) {
                renderUserTable(); // Re-render table after deletion
            } else {
                alert(result.message);
            }
        }
    }

    // Ensure User Management page is rendered when navigated to
    // This part is already handled in the main navigation logic.
    // When 'users' nav item is clicked, renderUserTable() is called.

});