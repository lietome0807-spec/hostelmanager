<script>
    // Security and Authentication System
    const SECURITY_KEY = 'manager_hostel_secure_v2';
    const USERS_KEY = 'manager_hostel_users_v2';
    const SESSION_KEY = 'manager_hostel_session_v2';
    const PENDING_KEY = 'manager_hostel_pending_v2';
    const SYNC_KEY = 'manager_hostel_sync_v2';
    
    // Default admin account
    const ADMIN_USERNAME = 'Violeta';
    const ADMIN_PASSWORD = 'Kvv';
    
    // Sync configuration
    const SYNC_INTERVAL = 5000; // 5 seconds
    let syncInterval = null;
    
    // Initialize application
    function initApp() {
        // Check if user is already logged in
        checkAuthentication();
        
        // Initialize rooms management if user has access
        if (document.getElementById('appScreen').style.display !== 'none') {
            roomsManager.init();
            startSync();
        }
    }
    
    // Sync functions
    function startSync() {
        // Load initial data from sync storage
        loadFromSyncStorage();
        
        // Start periodic sync
        syncInterval = setInterval(() => {
            checkForUpdates();
        }, SYNC_INTERVAL);
        
        // Listen for storage events (other tabs)
        window.addEventListener('storage', handleStorageEvent);
        
        // Listen for visibility changes
        document.addEventListener('visibilitychange', handleVisibilityChange);
    }
    
    function stopSync() {
        if (syncInterval) {
            clearInterval(syncInterval);
            syncInterval = null;
        }
        window.removeEventListener('storage', handleStorageEvent);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    
    function handleStorageEvent(e) {
        if (e.key === SYNC_KEY && e.newValue) {
            // Another tab updated data, sync it
            const syncData = JSON.parse(e.newValue);
            if (syncData.timestamp > getLastSyncTimestamp()) {
                applySyncData(syncData);
            }
        }
    }
    
    function handleVisibilityChange() {
        if (!document.hidden) {
            // Tab became active, check for updates
            checkForUpdates();
        }
    }
    
    function checkForUpdates() {
        const syncData = getSyncData();
        if (syncData && syncData.timestamp > getLastSyncTimestamp()) {
            applySyncData(syncData);
        }
    }
    
    function applySyncData(syncData) {
        const session = getSession();
        if (!session || session.user.username === syncData.updatedBy) {
            // Don't apply our own updates
            return;
        }
        
        console.log('Applying sync data from:', syncData.updatedBy);
        
        // Update local data
        if (syncData.roomsConfig) {
            roomsManager.roomsConfig = syncData.roomsConfig;
        }
        if (syncData.bedsState) {
            roomsManager.bedsState = syncData.bedsState;
        }
        if (syncData.residents) {
            roomsManager.residents = syncData.residents;
        }
        if (syncData.users) {
            // Only update users if admin
            if (session.user.role === 'admin') {
                localStorage.setItem(USERS_KEY, JSON.stringify(syncData.users));
            }
        }
        
        // Update UI
        roomsManager.renderRooms();
        roomsManager.renderResidents();
        roomsManager.updateStats();
        roomsManager.calculatePaymentStats();
        
        if (session.user.role === 'admin') {
            loadUserManagement();
        }
        
        // Update last sync timestamp
        setLastSyncTimestamp(syncData.timestamp);
        
        // Show sync notification
        showSyncNotification(`Данные обновлены пользователем ${syncData.updatedBy}`);
    }
    
    function saveToSyncStorage() {
        const session = getSession();
        if (!session) return;
        
        const syncData = {
            roomsConfig: roomsManager.roomsConfig,
            bedsState: roomsManager.bedsState,
            residents: roomsManager.residents,
            users: getUsers(),
            updatedBy: session.user.username,
            timestamp: Date.now()
        };
        
        localStorage.setItem(SYNC_KEY, JSON.stringify(syncData));
        setLastSyncTimestamp(syncData.timestamp);
    }
    
    function loadFromSyncStorage() {
        const syncData = getSyncData();
        if (syncData) {
            applySyncData(syncData);
        }
    }
    
    function getSyncData() {
        try {
            return JSON.parse(localStorage.getItem(SYNC_KEY));
        } catch (e) {
            return null;
        }
    }
    
    function getLastSyncTimestamp() {
        return parseInt(localStorage.getItem('last_sync_timestamp') || '0');
    }
    
    function setLastSyncTimestamp(timestamp) {
        localStorage.setItem('last_sync_timestamp', timestamp.toString());
    }
    
    function showSyncNotification(message) {
        // Create notification element
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 100px;
            right: 20px;
            background: linear-gradient(90deg, var(--neon1), var(--neon2));
            color: #031024;
            padding: 12px 20px;
            border-radius: 8px;
            font-weight: 600;
            z-index: 10000;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
            animation: slideIn 0.3s ease;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
    
    // Add CSS for animations
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
    
    // Authentication functions
    function showLoginForm() {
        document.getElementById('loginForm').style.display = 'block';
        document.getElementById('registerForm').style.display = 'none';
        document.getElementById('verifyEmailForm').style.display = 'none';
        document.getElementById('waitingApproval').style.display = 'none';
    }
    
    function showRegisterForm() {
        document.getElementById('loginForm').style.display = 'none';
        document.getElementById('registerForm').style.display = 'block';
        document.getElementById('verifyEmailForm').style.display = 'none';
        document.getElementById('waitingApproval').style.display = 'none';
    }
    
    function showVerifyForm() {
        document.getElementById('loginForm').style.display = 'none';
        document.getElementById('registerForm').style.display = 'none';
        document.getElementById('verifyEmailForm').style.display = 'block';
        document.getElementById('waitingApproval').style.display = 'none';
    }
    
    function showWaitingApproval() {
        document.getElementById('loginForm').style.display = 'none';
        document.getElementById('registerForm').style.display = 'none';
        document.getElementById('verifyEmailForm').style.display = 'none';
        document.getElementById('waitingApproval').style.display = 'block';
    }
    
    // User registration
    function register() {
        const username = document.getElementById('regUsername').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        const confirmPassword = document.getElementById('regConfirmPassword').value;
        
        // Validation
        if (!username || !email || !password || !confirmPassword) {
            alert('Пожалуйста, заполните все поля');
            return;
        }
        
        if (password !== confirmPassword) {
            alert('Пароли не совпадают');
            return;
        }
        
        if (password.length < 6) {
            alert('Пароль должен содержать минимум 6 символов');
            return;
        }
        
        // Check if user already exists
        const users = getUsers();
        if (users.find(u => u.username === username)) {
            alert('Пользователь с таким логином уже существует');
            return;
        }
        
        if (users.find(u => u.email === email)) {
            alert('Пользователь с таким email уже существует');
            return;
        }
        
        // Generate verification code
        const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
        
        // Add to pending registrations
        const pending = getPendingRegistrations();
        pending.push({
            username,
            email,
            password: hashPassword(password),
            verificationCode,
            timestamp: Date.now()
        });
        localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
        
        // In a real app, you would send the code via email
        // For demo, we'll just show it
        alert(`Код подтверждения: ${verificationCode} (в реальном приложении будет отправлен на email)`);
        
        // Show verification form
        showVerifyForm();
    }
    
    // Email verification
    function verifyEmail() {
        const code = document.getElementById('verifyCode').value;
        
        if (!code) {
            alert('Введите код подтверждения');
            return;
        }
        
        const pending = getPendingRegistrations();
        const pendingUser = pending.find(p => p.verificationCode === code);
        
        if (!pendingUser) {
            alert('Неверный код подтверждения');
            return;
        }
        
        // Remove from pending and add to users
        const newPending = pending.filter(p => p.verificationCode !== code);
        localStorage.setItem(PENDING_KEY, JSON.stringify(newPending));
        
        const users = getUsers();
        users.push({
            username: pendingUser.username,
            email: pendingUser.email,
            password: pendingUser.password,
            role: 'user',
            status: 'pending', // Waiting for admin approval
            registered: Date.now()
        });
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
        
        // Sync the update
        saveToSyncStorage();
        
        alert('Email подтвержден! Ваш аккаунт ожидает одобрения администратора.');
        showWaitingApproval();
    }
    
    // User login
    function login() {
        const username = document.getElementById('loginUsername').value;
        const password = document.getElementById('loginPassword').value;
        
        if (!username || !password) {
            alert('Введите логин и пароль');
            return;
        }
        
        // Check for admin login
        if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
            createSession({
                username: ADMIN_USERNAME,
                role: 'admin',
                loginTime: Date.now()
            });
            showApplication();
            return;
        }
        
        // Check regular users
        const users = getUsers();
        const user = users.find(u => 
            (u.username === username || u.email === username) && 
            u.password === hashPassword(password)
        );
        
        if (!user) {
            alert('Неверный логин или пароль');
            return;
        }
        
        if (user.status === 'pending') {
            alert('Ваш аккаунт еще не активирован администратором');
            return;
        }
        
        if (user.status === 'banned') {
            alert('Ваш аккаунт заблокирован');
            return;
        }
        
        // Check if access has expired
        if (user.accessUntil && user.accessUntil < Date.now()) {
            alert('Срок вашего доступа истек. Обратитесь к администратору.');
            return;
        }
        
        // Create session
        createSession({
            username: user.username,
            role: user.role,
            loginTime: Date.now()
        });
        
        showApplication();
    }
    
    // Create user session
    function createSession(userData) {
        const session = {
            user: userData,
            token: generateToken(),
            created: Date.now()
        };
        
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
    
    // Check authentication status
    function checkAuthentication() {
        const session = getSession();
        
        if (session && session.user) {
            // Verify session is still valid
            if (session.created + (24 * 60 * 60 * 1000) > Date.now()) { // 24 hours
                showApplication();
            } else {
                logout();
            }
        }
    }
    
    // Show main application
    function showApplication() {
        document.getElementById('authScreen').style.display = 'none';
        document.getElementById('appScreen').style.display = 'block';
        
        const session = getSession();
        if (session && session.user) {
            document.getElementById('userRoleDisplay').textContent = 
                session.user.role === 'admin' ? 'Admin Panel' : 'User Panel';
            
            // Show/hide admin features
            if (session.user.role === 'admin') {
                document.getElementById('usersTab').style.display = 'block';
                document.getElementById('adminPanel').style.display = 'block';
                document.getElementById('usersUserView').style.display = 'none';
                loadUserManagement();
            } else {
                document.getElementById('usersTab').style.display = 'none';
                document.getElementById('adminPanel').style.display = 'none';
                document.getElementById('usersUserView').style.display = 'block';
            }
            
            // Initialize rooms management and sync
            roomsManager.init();
            startSync();
        }
    }
    
    // Logout
    function logout() {
        stopSync();
        localStorage.removeItem(SESSION_KEY);
        document.getElementById('appScreen').style.display = 'none';
        document.getElementById('authScreen').style.display = 'flex';
        showLoginForm();
    }
    
    // Tab navigation
    function showTab(tabName) {
        // Hide all tabs
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });
        
        // Deactivate all tab buttons
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        
        // Activate selected tab
        document.getElementById(tabName + 'Tab').classList.add('active');
        
        // Activate tab button
        const tabs = document.querySelectorAll('.nav-tab');
        for (let tab of tabs) {
            if (tab.textContent.trim() === 
                document.querySelector(`#${tabName}Tab h1`).textContent.trim()) {
                tab.classList.add('active');
            }
        }
    }
    
    // User management (admin only)
    function loadUserManagement() {
        const users = getUsers();
        const pendingUsers = users.filter(u => u.status === 'pending');
        const activeUsers = users.filter(u => u.status === 'active');
        
        // Render pending users
        const pendingList = document.getElementById('pendingUsersList');
        pendingList.innerHTML = '';
        
        pendingUsers.forEach(user => {
            const userEl = document.createElement('div');
            userEl.className = 'user-card';
            userEl.innerHTML = `
                <div class="user-header">
                    <div class="user-info">
                        <div class="user-name">${user.username}</div>
                        <div class="user-email">${user.email}</div>
                        <div class="user-date">Зарегистрирован: ${new Date(user.registered).toLocaleDateString()}</div>
                    </div>
                    <div class="user-actions">
                        <button class="btn-neon" onclick="openAccessModal('${user.username}')">Предоставить доступ</button>
                        <button class="btn-secondary danger" onclick="rejectUser('${user.username}')">Отклонить</button>
                    </div>
                </div>
            `;
            pendingList.appendChild(userEl);
        });
        
        // Render active users
        const activeList = document.getElementById('activeUsersList');
        activeList.innerHTML = '';
        
        activeUsers.forEach(user => {
            const accessInfo = user.accessUntil ? 
                `Доступ до: ${new Date(user.accessUntil).toLocaleDateString()}` : 
                'Постоянный доступ';
            
            const userEl = document.createElement('div');
            userEl.className = 'user-card';
            userEl.innerHTML = `
                <div class="user-header">
                    <div class="user-info">
                        <div class="user-name">${user.username}</div>
                        <div class="user-email">${user.email}</div>
                        <div class="user-date">${accessInfo}</div>
                    </div>
                    <div class="user-actions">
                        <button class="btn-secondary mr-2" onclick="extendAccess('${user.username}')">Продлить</button>
                        <button class="btn-secondary danger" onclick="revokeAccess('${user.username}')">Отозвать</button>
                    </div>
                </div>
            `;
            activeList.appendChild(userEl);
        });
    }
    
    // Open access modal
    function openAccessModal(username) {
        document.getElementById('accessUserName').textContent = username;
        
        // Set minimum date for custom date input
        const today = new Date();
        today.setDate(today.getDate() + 1); // Minimum tomorrow
        const minDate = today.toISOString().split('T')[0];
        document.getElementById('accessCustomDate').min = minDate;
        
        // Reset form
        document.getElementById('accessDuration').value = '30';
        document.getElementById('accessCustomDate').value = '';
        
        document.getElementById('accessModal').style.display = 'block';
    }
    
    function closeAccessModal() {
        document.getElementById('accessModal').style.display = 'none';
    }
    
    // Grant access to user
    function grantAccess() {
        const username = document.getElementById('accessUserName').textContent;
        const duration = document.getElementById('accessDuration').value;
        const customDate = document.getElementById('accessCustomDate').value;
        
        const users = getUsers();
        const user = users.find(u => u.username === username);
        
        if (user) {
            user.status = 'active';
            
            if (customDate) {
                // Use custom date
                user.accessUntil = new Date(customDate).getTime();
            } else if (duration === 'permanent') {
                user.accessUntil = null;
            } else {
                const days = parseInt(duration);
                user.accessUntil = Date.now() + (days * 24 * 60 * 60 * 1000);
            }
            
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
            
            // Sync the update
            saveToSyncStorage();
            
            loadUserManagement();
            closeAccessModal();
            
            alert(`Доступ предоставлен пользователю ${username}`);
        }
    }
    
    // Reject user registration
    function rejectUser(username) {
        if (!confirm(`Вы уверены, что хотите отклонить заявку пользователя ${username}?`)) {
            return;
        }
        
        const users = getUsers();
        const updatedUsers = users.filter(u => u.username !== username);
        localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
        
        // Sync the update
        saveToSyncStorage();
        
        loadUserManagement();
        
        alert(`Заявка пользователя ${username} отклонена`);
    }
    
    // Extend user access
    function extendAccess(username) {
        const users = getUsers();
        const user = users.find(u => u.username === username);
        
        if (user) {
            openAccessModal(username);
        }
    }
    
    // Revoke user access
    function revokeAccess(username) {
        if (!confirm(`Вы уверены, что хотите отозвать доступ у пользователя ${username}?`)) {
            return;
        }
        
        const users = getUsers();
        const user = users.find(u => u.username === username);
        
        if (user) {
            user.status = 'pending';
            user.accessUntil = null;
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
            
            // Sync the update
            saveToSyncStorage();
            
            loadUserManagement();
            
            alert(`Доступ пользователя ${username} отозван`);
        }
    }
    
    // Security functions
    function hashPassword(password) {
        // Simple hash for demo (in real app use proper hashing)
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString();
    }
    
    function generateToken() {
        return 'token_' + Math.random().toString(36).substr(2) + Date.now().toString(36);
    }
    
    function getUsers() {
        return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    }
    
    function getPendingRegistrations() {
        return JSON.parse(localStorage.getItem(PENDING_KEY) || '[]');
    }
    
    function getSession() {
        return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    }
    
    // Rooms Management System
    const roomsManager = {
        // Configuration
        ROOMS_KEY: "hostel_rooms_config_v11",
        BEDS_STATE_KEY: "hostel_beds_state_v11",
        RESIDENTS_KEY: "hostel_residents_v11",

        // Default configuration
        roomsConfig: [
            { 
                number: 1, 
                name: "4-местный dorm", 
                sides: { 
                    left: { beds: [] },
                    right: { beds: [] },
                    center: { beds: [] }
                } 
            }
        ],

        bedsState: {},
        residents: [],
        currentEditingBed: null,
        isEditMode: false,
        currentAddingBedSide: null,
        dragSrcEl: null,

        init: function() {
            this.loadFromStorage();
            this.convertToNewFormat();
            this.renderRooms();
            this.renderResidents();
            this.updateStats();
            this.calculatePaymentStats();
            
            // Hide edit controls for non-admin users
            const session = getSession();
            if (session && session.user.role !== 'admin') {
                document.getElementById('roomsEditControls').style.display = 'none';
            }
        },

        // Format amount only when user leaves the field
        formatAmountOnBlur: function(input) {
            let value = input.value.trim();
            
            if (value === '') {
                input.value = '';
                return;
            }
            
            // Remove all non-digit characters
            let cleanValue = value.replace(/\D/g, '');
            
            if (cleanValue === '') {
                input.value = '';
                return;
            }
            
            // Convert to number and format
            let numericValue = parseInt(cleanValue);
            input.value = numericValue.toLocaleString('ru-RU');
        },

        // Parse formatted amount back to number
        parseFormattedAmount: function(formattedAmount) {
            if (!formattedAmount) return 0;
            return parseInt(formattedAmount.replace(/\D/g, '')) || 0;
        },

        // Format amount for display
        formatAmountForDisplay: function(amount) {
            if (!amount && amount !== 0) return '';
            return amount.toLocaleString('ru-RU');
        },

        // Calculate payment statistics
        calculatePaymentStats: function() {
            let cashTotal = 0;
            let terminalTotal = 0;
            let transferTotal = 0;
            let overallTotal = 0;

            this.residents.forEach(resident => {
                const amount = resident.amount || 0;
                overallTotal += amount;

                switch (resident.payment) {
                    case 'cash':
                        cashTotal += amount;
                        break;
                    case 'terminal':
                        terminalTotal += amount;
                        break;
                    case 'transfer':
                        transferTotal += amount;
                        break;
                }
            });

            // Update DOM
            document.getElementById('cashAmount').textContent = this.formatAmountForDisplay(cashTotal);
            document.getElementById('terminalAmount').textContent = this.formatAmountForDisplay(terminalTotal);
            document.getElementById('transferAmount').textContent = this.formatAmountForDisplay(transferTotal);
            document.getElementById('totalAmount').textContent = this.formatAmountForDisplay(overallTotal);
        },

        // Convert old room format to new format
        convertToNewFormat: function() {
            this.roomsConfig.forEach(room => {
                // Check if room uses old format
                if (room.sides.left.double !== undefined) {
                    // Convert left side
                    room.sides.left.beds = [];
                    for (let i = 0; i < room.sides.left.double; i++) {
                        room.sides.left.beds.push({ type: 'double', id: `double_${Date.now()}_${i}` });
                    }
                    for (let i = 0; i < room.sides.left.single; i++) {
                        room.sides.left.beds.push({ type: 'single', id: `single_${Date.now()}_${i}` });
                    }
                    delete room.sides.left.double;
                    delete room.sides.left.single;

                    // Convert right side
                    room.sides.right.beds = [];
                    for (let i = 0; i < room.sides.right.double; i++) {
                        room.sides.right.beds.push({ type: 'double', id: `double_${Date.now()}_${i + room.sides.left.beds.length}` });
                    }
                    for (let i = 0; i < room.sides.right.single; i++) {
                        room.sides.right.beds.push({ type: 'single', id: `single_${Date.now()}_${i + room.sides.left.beds.length + room.sides.right.beds.length}` });
                    }
                    delete room.sides.right.double;
                    delete room.sides.right.single;

                    // Convert center side
                    room.sides.center.beds = [];
                    for (let i = 0; i < room.sides.center.double; i++) {
                        room.sides.center.beds.push({ type: 'double', id: `double_${Date.now()}_${i + room.sides.left.beds.length + room.sides.right.beds.length}` });
                    }
                    for (let i = 0; i < room.sides.center.single; i++) {
                        room.sides.center.beds.push({ type: 'single', id: `single_${Date.now()}_${i + room.sides.left.beds.length + room.sides.right.beds.length + room.sides.center.beds.length}` });
                    }
                    delete room.sides.center.double;
                    delete room.sides.center.single;
                }
            });
            this.saveToStorage();
        },

        // Storage functions
        loadFromStorage: function() {
            const savedConfig = localStorage.getItem(this.ROOMS_KEY);
            const savedState = localStorage.getItem(this.BEDS_STATE_KEY);
            const savedResidents = localStorage.getItem(this.RESIDENTS_KEY);
            
            if (savedConfig) {
                this.roomsConfig = JSON.parse(savedConfig);
            }
            if (savedState) {
                this.bedsState = JSON.parse(savedState);
            }
            if (savedResidents) {
                this.residents = JSON.parse(savedResidents);
            }
        },

        saveToStorage: function() {
            localStorage.setItem(this.ROOMS_KEY, JSON.stringify(this.roomsConfig));
            localStorage.setItem(this.BEDS_STATE_KEY, JSON.stringify(this.bedsState));
            localStorage.setItem(this.RESIDENTS_KEY, JSON.stringify(this.residents));
            
            // Sync with other users
            saveToSyncStorage();
        },

        // Edit mode toggle
        toggleEditMode: function() {
            const session = getSession();
            if (session && session.user.role !== 'admin') {
                alert('Только администраторы могут редактировать комнаты');
                return;
            }

            this.isEditMode = !this.isEditMode;
            const editBtn = document.getElementById('editRoomsBtn');
            
            if (this.isEditMode) {
                editBtn.classList.add('active');
                document.querySelectorAll('.room-card').forEach(card => {
                    card.classList.add('editing');
                });
            } else {
                editBtn.classList.remove('active');
                document.querySelectorAll('.room-card').forEach(card => {
                    card.classList.remove('editing');
                });
            }
            
            this.renderRooms();
        },

        // Room rendering
        renderRooms: function() {
            const grid = document.getElementById('roomsGrid');
            grid.innerHTML = '';

            this.roomsConfig.forEach(room => {
                const roomEl = document.createElement('div');
                roomEl.className = `card-3d room-card ${this.isEditMode ? 'editing' : ''}`;
                
                // Room header
                const header = document.createElement('div');
                header.className = 'room-header';
                header.innerHTML = `
                    <div class="room-title">Комната ${room.number} - ${room.name}</div>
                    <button class="modal-close text-red-400 hover:text-red-300" onclick="roomsManager.deleteRoom(${room.number})" ${!this.isEditMode ? 'style="display:none"' : ''}>×</button>
                `;
                
                // Room layout
                const layout = document.createElement('div');
                layout.className = 'room-layout';
                
                const hasLeft = room.sides.left.beds.length > 0;
                const hasRight = room.sides.right.beds.length > 0;
                const hasCenter = room.sides.center.beds.length > 0;
                
                // Если есть левые или правые кровати - создаем строку с двумя колонками
                if (hasLeft || hasRight || this.isEditMode) {
                    const sidesRow = document.createElement('div');
                    sidesRow.className = 'sides-row';
                    
                    // Левая сторона
                    const leftSide = this.createSideSection('left', room.sides.left, room.number);
                    sidesRow.appendChild(leftSide);
                    
                    // Правая сторона
                    const rightSide = this.createSideSection('right', room.sides.right, room.number);
                    sidesRow.appendChild(rightSide);
                    
                    layout.appendChild(sidesRow);
                }
                
                // Центральные кровати (полная ширина)
                if (hasCenter || this.isEditMode) {
                    const centerSection = this.createSideSection('center', room.sides.center, room.number);
                    centerSection.className += ' full-width';
                    layout.appendChild(centerSection);
                }
                
                roomEl.appendChild(header);
                roomEl.appendChild(layout);
                grid.appendChild(roomEl);
            });
        },

        createSideSection: function(side, sideData, roomNumber) {
            const sideSection = document.createElement('div');
            sideSection.className = 'side-section';
            sideSection.dataset.side = side;
            sideSection.dataset.room = roomNumber;
            
            const title = document.createElement('div');
            title.className = 'side-title';
            title.textContent = this.getSideTitle(side);
            
            const bedsContainer = document.createElement('div');
            bedsContainer.className = 'beds-container';
            
            // Добавляем кровати в порядке их добавления
            sideData.beds.forEach((bed, index) => {
                const bedElement = this.createBed(roomNumber, side, index, bed.type, bed.id);
                bedsContainer.appendChild(bedElement);
            });
            
            // Кнопка добавления кровати (только в режиме редактирования)
            if (this.isEditMode) {
                const addBedBtn = document.createElement('div');
                addBedBtn.className = 'add-bed-btn';
                addBedBtn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 5v14M5 12h14"/>
                    </svg>
                    <span>Добавить кровать</span>
                `;
                addBedBtn.onclick = () => this.openAddBedModal(roomNumber, side);
                bedsContainer.appendChild(addBedBtn);
            }
            
            // Drag and drop events
            if (this.isEditMode) {
                sideSection.addEventListener('dragover', this.handleDragOver.bind(this));
                sideSection.addEventListener('dragenter', this.handleDragEnter.bind(this));
                sideSection.addEventListener('dragleave', this.handleDragLeave.bind(this));
                sideSection.addEventListener('drop', this.handleDrop.bind(this));
            }
            
            sideSection.appendChild(title);
            sideSection.appendChild(bedsContainer);
            return sideSection;
        },

        getSideTitle: function(side) {
            const titles = {
                left: 'Левая сторона',
                right: 'Правая сторона', 
                center: 'Центр'
            };
            return titles[side] || side;
        },

        createBed: function(roomNumber, side, bedIndex, bedType, bedId) {
            const bed = document.createElement('div');
            bed.className = `bed ${bedType} ${this.isEditMode ? 'editable' : ''}`;
            bed.draggable = this.isEditMode;
            bed.dataset.room = roomNumber;
            bed.dataset.side = side;
            bed.dataset.index = bedIndex;
            bed.dataset.type = bedType;
            bed.dataset.id = bedId;
            
            // Delete button
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-btn';
            deleteBtn.innerHTML = '×';
            deleteBtn.onclick = (e) => {
                e.stopPropagation();
                this.deleteBed(roomNumber, side, bedIndex);
            };
            
            const bunk = document.createElement('div');
            bunk.className = 'bunk';
            
            if (bedType === 'double') {
                // Двухъярусная кровать - верх и низ
                const top = this.createBedPart('Верх', roomNumber, side, bedIndex, 'top', 'double', bedId);
                const bottom = this.createBedPart('Низ', roomNumber, side, bedIndex, 'bottom', 'double', bedId);
                bunk.appendChild(top);
                bunk.appendChild(bottom);
            } else {
                // Одинарная кровать - одна часть
                const single = this.createBedPart('Одинарная', roomNumber, side, bedIndex, 'single', 'single', bedId);
                bunk.appendChild(single);
            }
            
            bed.appendChild(deleteBtn);
            bed.appendChild(bunk);
            
            // Drag events
            if (this.isEditMode) {
                bed.addEventListener('dragstart', this.handleDragStart.bind(this));
                bed.addEventListener('dragend', this.handleDragEnd.bind(this));
            }
            
            return bed;
        },

        createBedPart: function(label, roomNumber, side, bedIndex, level, bedType, bedId) {
            const part = document.createElement('div');
            part.className = `bed-part ${bedType}`;
            
            const stateId = `${roomNumber}:${side}:${bedIndex}:${level}:${bedType}:${bedId}`;
            const currentState = this.bedsState[stateId] || 0;
            part.dataset.state = currentState;
            part.dataset.id = stateId;
            
            // Создаем контейнер для текста
            const textContainer = document.createElement('div');
            textContainer.style.display = 'flex';
            textContainer.style.flexDirection = 'column';
            textContainer.style.alignItems = 'center';
            
            const mainText = document.createElement('div');
            mainText.textContent = label;
            
            const residentInfo = document.createElement('div');
            residentInfo.className = 'resident-info';
            
            // Находим жильца для этой кровати
            const resident = this.residents.find(r => r.bedId === stateId);
            if (resident) {
                residentInfo.textContent = resident.name;
            }
            
            textContainer.appendChild(mainText);
            textContainer.appendChild(residentInfo);
            part.appendChild(textContainer);
            
            if (!this.isEditMode) {
                part.addEventListener('click', () => {
                    this.currentEditingBed = stateId;
                    this.openResidentModal(stateId, roomNumber, side, bedIndex, level, bedType, resident);
                });
            }
            
            return part;
        },

        // Drag and Drop functions
        handleDragStart: function(e) {
            this.dragSrcEl = this;
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/html', this.outerHTML);
            this.classList.add('dragging');
        },

        handleDragEnd: function(e) {
            this.classList.remove('dragging');
            document.querySelectorAll('.side-section').forEach(section => {
                section.classList.remove('drag-over');
            });
        },

        handleDragOver: function(e) {
            e.preventDefault();
            return false;
        },

        handleDragEnter: function(e) {
            this.classList.add('drag-over');
        },

        handleDragLeave: function(e) {
            this.classList.remove('drag-over');
        },

        handleDrop: function(e) {
            e.stopPropagation();
            this.classList.remove('drag-over');
            
            if (this.dragSrcEl !== this) {
                // Get source bed info
                const sourceBed = this.dragSrcEl;
                const sourceRoom = parseInt(sourceBed.dataset.room);
                const sourceSide = sourceBed.dataset.side;
                const sourceIndex = parseInt(sourceBed.dataset.index);
                
                // Get target side info
                const targetSide = this.dataset.side;
                const targetRoom = parseInt(this.dataset.room);
                
                // Move bed in configuration
                const sourceRoomObj = this.roomsConfig.find(r => r.number === sourceRoom);
                const targetRoomObj = this.roomsConfig.find(r => r.number === targetRoom);
                
                if (sourceRoomObj && targetRoomObj) {
                    const bed = sourceRoomObj.sides[sourceSide].beds.splice(sourceIndex, 1)[0];
                    targetRoomObj.sides[targetSide].beds.push(bed);
                    
                    this.saveToStorage();
                    this.renderRooms();
                }
            }
            return false;
        },

        // Bed management
        openAddBedModal: function(roomNumber, side) {
            this.currentAddingBedSide = { roomNumber, side };
            document.getElementById('addBedModal').style.display = 'block';
        },

        closeAddBedModal: function() {
            document.getElementById('addBedModal').style.display = 'none';
            this.currentAddingBedSide = null;
        },

        addBed: function() {
            const bedType = document.getElementById('newBedType').value;
            
            if (!this.currentAddingBedSide) return;
            
            const { roomNumber, side } = this.currentAddingBedSide;
            const room = this.roomsConfig.find(r => r.number === roomNumber);
            
            if (room) {
                const newBed = {
                    type: bedType,
                    id: `${bedType}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
                };
                room.sides[side].beds.push(newBed);
                
                this.saveToStorage();
                this.renderRooms();
                this.closeAddBedModal();
            }
        },

        deleteBed: function(roomNumber, side, bedIndex) {
            const room = this.roomsConfig.find(r => r.number === roomNumber);
            if (room) {
                const bed = room.sides[side].beds[bedIndex];
                
                // Remove any residents from this bed
                Object.keys(this.bedsState).forEach(stateId => {
                    if (stateId.includes(bed.id)) {
                        delete this.bedsState[stateId];
                        this.residents = this.residents.filter(r => r.bedId !== stateId);
                    }
                });
                
                room.sides[side].beds.splice(bedIndex, 1);
                
                this.saveToStorage();
                this.renderRooms();
                this.renderResidents();
                this.updateStats();
                this.calculatePaymentStats();
            }
        },

        // Room management
        addRoom: function() {
            const session = getSession();
            if (session && session.user.role !== 'admin') {
                alert('Только администраторы могут добавлять комнаты');
                return;
            }

            const newRoomNumber = this.roomsConfig.length > 0 ? 
                Math.max(...this.roomsConfig.map(r => r.number)) + 1 : 1;
            
            this.roomsConfig.push({
                number: newRoomNumber,
                name: "Новая комната",
                sides: {
                    left: { beds: [] },
                    right: { beds: [] },
                    center: { beds: [] }
                }
            });
            
            this.saveToStorage();
            this.renderRooms();
        },

        deleteRoom: function(roomNumber) {
            const session = getSession();
            if (session && session.user.role !== 'admin') {
                alert('Только администраторы могут удалять комнаты');
                return;
            }

            if (confirm(`Удалить комнату ${roomNumber}?`)) {
                // Remove residents from this room
                Object.keys(this.bedsState).forEach(stateId => {
                    if (stateId.startsWith(roomNumber + ':')) {
                        delete this.bedsState[stateId];
                    }
                });
                this.residents = this.residents.filter(r => !r.bedId.startsWith(roomNumber + ':'));
                
                // Remove room
                this.roomsConfig = this.roomsConfig.filter(r => r.number !== roomNumber);
                
                this.saveToStorage();
                this.renderRooms();
                this.renderResidents();
                this.updateStats();
                this.calculatePaymentStats();
            }
        },

        // Resident modal
        openResidentModal: function(bedId, roomNumber, side, bedIndex, level, bedType, existingResident) {
            this.currentEditingBed = bedId;
            
            const modal = document.getElementById('residentModal');
            const form = document.getElementById('residentForm');
            
            // Reset form
            form.reset();
            
            // Set bed info
            document.getElementById('bedInfo').textContent = 
                `Комната ${roomNumber}, ${this.getSideTitle(side)}, ${level === 'top' ? 'Верх' : level === 'bottom' ? 'Низ' : 'Одинарная'} кровать`;
            
            // Fill with existing data
            if (existingResident) {
                document.getElementById('residentName').value = existingResident.name;
                document.getElementById('residentPhone').value = existingResident.phone;
                document.getElementById('residentPeriod').value = existingResident.period;
                document.getElementById('residentAmount').value = this.formatAmountForDisplay(existingResident.amount);
                document.getElementById('residentPayment').value = existingResident.payment;
                document.getElementById('residentNotes').value = existingResident.notes;
            }
            
            modal.style.display = 'block';
        },

        closeResidentModal: function() {
            document.getElementById('residentModal').style.display = 'none';
            this.currentEditingBed = null;
        },

        saveResident: function() {
            const form = document.getElementById('residentForm');
            const formData = new FormData(form);
            
            const residentData = {
                name: formData.get('name'),
                phone: formData.get('phone'),
                period: formData.get('period'),
                amount: this.parseFormattedAmount(formData.get('amount')),
                payment: formData.get('payment'),
                notes: formData.get('notes'),
                bedId: this.currentEditingBed,
                checkInDate: new Date().toISOString().split('T')[0]
            };
            
            // Validate
            if (!residentData.name.trim()) {
                alert('Введите имя жильца');
                return;
            }
            
            // Update bed state
            this.bedsState[this.currentEditingBed] = 1;
            
            // Add or update resident
            const existingIndex = this.residents.findIndex(r => r.bedId === this.currentEditingBed);
            if (existingIndex >= 0) {
                this.residents[existingIndex] = residentData;
            } else {
                this.residents.push(residentData);
            }
            
            this.saveToStorage();
            this.renderRooms();
            this.renderResidents();
            this.updateStats();
            this.calculatePaymentStats();
            this.closeResidentModal();
        },

        deleteResident: function() {
            if (!this.currentEditingBed) return;
            
            if (confirm('Удалить данные жильца?')) {
                delete this.bedsState[this.currentEditingBed];
                this.residents = this.residents.filter(r => r.bedId !== this.currentEditingBed);
                
                this.saveToStorage();
                this.renderRooms();
                this.renderResidents();
                this.updateStats();
                this.calculatePaymentStats();
                this.closeResidentModal();
            }
        },

        // Residents list
        renderResidents: function() {
            const list = document.getElementById('residentsList');
            list.innerHTML = '';
            
            this.residents.forEach(resident => {
                const item = document.createElement('div');
                item.className = 'resident-item';
                
                // Parse bed info
                const [roomNumber, side, bedIndex, level, bedType] = resident.bedId.split(':');
                const bedInfo = `Комната ${roomNumber}, ${this.getSideTitle(side)}, ${level === 'top' ? 'Верх' : level === 'bottom' ? 'Низ' : 'Одинарная'} кровать`;
                
                item.innerHTML = `
                    <div class="resident-header">
                        <div class="resident-name">${resident.name}</div>
                        <div class="resident-bed">${bedInfo}</div>
                    </div>
                    <div class="resident-details">
                        <div class="resident-phone">📱 ${resident.phone}</div>
                        <div class="resident-period">📅 ${resident.period}</div>
                        <div class="resident-amount">💰 ${this.formatAmountForDisplay(resident.amount)} ${resident.payment === 'cash' ? '💵' : resident.payment === 'terminal' ? '💳' : '🏦'}</div>
                    </div>
                    <div class="resident-notes">${resident.notes}</div>
                    <button class="btn-secondary" onclick="roomsManager.editResident('${resident.bedId}')">Редактировать</button>
                `;
                
                list.appendChild(item);
            });
        },

        editResident: function(bedId) {
            const resident = this.residents.find(r => r.bedId === bedId);
            if (resident) {
                const [roomNumber, side, bedIndex, level, bedType, bedId] = bedId.split(':');
                this.openResidentModal(bedId, roomNumber, side, bedIndex, level, bedType, resident);
            }
        },

        // Statistics
        updateStats: function() {
            const totalBeds = this.calculateTotalBeds();
            const occupiedBeds = Object.keys(this.bedsState).filter(id => this.bedsState[id] === 1).length;
            const freeBeds = totalBeds - occupiedBeds;
            
            document.getElementById('totalBeds').textContent = totalBeds;
            document.getElementById('occupiedBeds').textContent = occupiedBeds;
            document.getElementById('freeBeds').textContent = freeBeds;
        },

        calculateTotalBeds: function() {
            let total = 0;
            this.roomsConfig.forEach(room => {
                Object.values(room.sides).forEach(side => {
                    side.beds.forEach(bed => {
                        total += bed.type === 'double' ? 2 : 1;
                    });
                });
            });
            return total;
        }
    };

    // Initialize app when DOM is loaded
    document.addEventListener('DOMContentLoaded', initApp);
</script>