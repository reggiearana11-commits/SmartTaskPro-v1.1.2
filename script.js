const taskInput = document.getElementById('taskInput');
const dateInput = document.getElementById('dateInput');
const timeInput = document.getElementById('timeInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const themeToggle = document.getElementById('themeToggle');
const deleteModal = document.getElementById('deleteModal');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
const cancelBtn = document.getElementById('cancelBtn');

const loginOverlay = document.getElementById('loginOverlay');
const loginBtn = document.getElementById('loginBtn');
const usernameInput = document.getElementById('usernameInput');
const logoutBtn = document.getElementById('logoutBtn');
const userWelcome = document.getElementById('userWelcome');

// Profile & Avatar Elements
const editProfileBtn = document.getElementById('editProfileBtn');
const editProfileForm = document.getElementById('editProfileForm');
const saveProfileBtn = document.getElementById('saveProfileBtn');
const editNameInput = document.getElementById('editNameInput');
const editRoleInput = document.getElementById('editRoleInput');
const profileNameDisplay = document.getElementById('profileNameDisplay');
const profileRoleDisplay = document.getElementById('profileRoleDisplay');
const avatarDisplay = document.getElementById('avatarDisplay');
const avatarInput = document.getElementById('avatarInput');
const removePhotoBtn = document.getElementById('removePhotoBtn');

// Selection Elements
const selectionToolbar = document.getElementById('selectionToolbar');
const selectAllCheck = document.getElementById('selectAllCheck');
const selectCountLabel = document.getElementById('selectCount');
const bulkDeleteModal = document.getElementById('bulkDeleteModal');
const confirmBulkDeleteBtn = document.getElementById('confirmBulkDeleteBtn');
const cancelBulkBtn = document.getElementById('cancelBulkBtn');

let currentUser = localStorage.getItem('smartTask_activeUser');
let isDarkMode = localStorage.getItem('smartTask_darkMode') === 'true';
let taskToDeleteText = null;
let elementToRemove = null;

const alarmSound = new Audio('AlarmCS.mp3');
alarmSound.loop = true;
let ringingTaskText = null; 
let completedAlarms = new Set();

document.addEventListener('DOMContentLoaded', () => {
    if (isDarkMode) document.body.classList.add('dark-mode');
    if (!currentUser) loginOverlay.style.display = "flex";
    else setupApp();
    // Check alarms every second
    setInterval(checkAlarms, 1000);
});

function setupApp() {
    loginOverlay.style.display = "none";
    loadProfile();
    loadTasks();
}

// --- PROFILE LOGIC ---
function loadProfile() {
    const savedName = localStorage.getItem(`smartTask_name_${currentUser}`) || currentUser;
    const savedRole = localStorage.getItem(`smartTask_role_${currentUser}`) || "Pro Account";
    const savedAvatar = localStorage.getItem(`smartTask_avatar_${currentUser}`);
    
    profileNameDisplay.innerText = savedName;
    profileRoleDisplay.innerText = savedRole;
    userWelcome.innerText = `Signed in as ${savedName}`;
    
    if (savedAvatar) {
        avatarDisplay.innerHTML = ""; 
        avatarDisplay.style.backgroundImage = `url(${savedAvatar})`;
        removePhotoBtn.style.display = "block";
    } else {
        avatarDisplay.innerHTML = "👤";
        avatarDisplay.style.backgroundImage = "none";
        removePhotoBtn.style.display = "none";
    }
    
    editNameInput.value = savedName;
    editRoleInput.value = savedRole;
}

avatarDisplay.onclick = () => avatarInput.click();

avatarInput.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            localStorage.setItem(`smartTask_avatar_${currentUser}`, event.target.result);
            loadProfile();
            showToast("Photo updated! 📸");
        };
        reader.readAsDataURL(file);
    }
};

removePhotoBtn.onclick = () => {
    localStorage.removeItem(`smartTask_avatar_${currentUser}`);
    loadProfile();
    showToast("Photo removed");
};

editProfileBtn.onclick = () => {
    editProfileForm.style.display = editProfileForm.style.display === "none" ? "block" : "none";
};

saveProfileBtn.onclick = () => {
    const newName = editNameInput.value.trim();
    if (newName) {
        localStorage.setItem(`smartTask_name_${currentUser}`, newName);
        localStorage.setItem(`smartTask_role_${currentUser}`, editRoleInput.value.trim() || "User");
        loadProfile();
        editProfileForm.style.display = "none";
        showToast("Profile saved!");
    }
};

// --- TASK UI LOGIC ---
function createTaskUI(text, isDone, date, time) {
    const li = document.createElement('li');
    li.innerHTML = `
        <div style="display:flex; align-items:center;">
            <input type="checkbox" class="select-task-check">
            <div>
                <span class="task-text ${isDone ? 'completed-text' : ''}">${text}</span>
                <div style="font-size:0.7rem; color:var(--accent); font-weight:700; margin-top:4px; display:flex; gap:10px;">
                    <span>${date ? '📅 '+date : ''}</span><span>${time ? '⏰ '+time : ''}</span>
                </div>
            </div>
        </div>
        <div style="display:flex; gap:15px; align-items:center;">
            <input type="checkbox" class="complete-check" ${isDone ? 'checked' : ''} style="width:18px; height:18px; accent-color:var(--accent); cursor:pointer;">
            <span class="delete-icon" style="cursor:pointer; font-size:1.1rem; opacity:0.3; transition: 0.3s ease;">🗑️</span>
        </div>
    `;

    li.querySelector('.select-task-check').onchange = updateSelectionUI;
    li.querySelector('.complete-check').onclick = () => { updateStatus(text); loadTasks(); };

    li.querySelector('.delete-icon').onclick = () => {
        const selected = document.querySelectorAll('.select-task-check:checked').length;
        if (selected > 0) bulkDeleteModal.style.display = "flex";
        else {
            taskToDeleteText = text;
            elementToRemove = li;
            deleteModal.style.display = "flex";
        }
    };
    taskList.appendChild(li);
}

function updateSelectionUI() {
    const all = document.querySelectorAll('.select-task-check');
    const selected = document.querySelectorAll('.select-task-check:checked');
    selectionToolbar.style.display = selected.length > 0 ? "flex" : "none";
    if (selected.length > 0) taskList.classList.add('selection-active');
    else taskList.classList.remove('selection-active');
    selectCountLabel.innerText = `${selected.length} selected`;
    selectAllCheck.checked = (selected.length === all.length && all.length > 0);
}

selectAllCheck.onchange = () => {
    document.querySelectorAll('.select-task-check').forEach(c => c.checked = selectAllCheck.checked);
    updateSelectionUI();
};

confirmBulkDeleteBtn.onclick = () => {
    let tasks = JSON.parse(localStorage.getItem(`tasks_${currentUser}`));
    const selectedTexts = [];
    document.querySelectorAll('.select-task-check:checked').forEach(cb => {
        selectedTexts.push(cb.closest('li').querySelector('.task-text').innerText);
    });
    const remaining = tasks.filter(t => !selectedTexts.includes(t.text));
    localStorage.setItem(`tasks_${currentUser}`, JSON.stringify(remaining));
    bulkDeleteModal.style.display = "none";
    showToast(`Deleted ${selectedTexts.length} tasks`);
    loadTasks();
};

cancelBulkBtn.onclick = () => bulkDeleteModal.style.display = "none";

// --- GLOBAL APP FUNCTIONS ---
addBtn.onclick = () => {
    const val = taskInput.value.trim();
    if (val) {
        saveTask(val, false, dateInput.value, timeInput.value);
        loadTasks();
        taskInput.value = ""; dateInput.value = ""; timeInput.value = "";
    }
};

confirmDeleteBtn.onclick = () => {
    deleteFromLocal(taskToDeleteText);
    elementToRemove.remove();
    deleteModal.style.display = "none";
    updateSelectionUI();
};

cancelBtn.onclick = () => deleteModal.style.display = "none";

function loadTasks() {
    taskList.innerHTML = "";
    let tasks = JSON.parse(localStorage.getItem(`tasks_${currentUser}`) || "[]");
    tasks.forEach(t => createTaskUI(t.text, t.done, t.date, t.time));
    updateSelectionUI();
}

function showToast(msg) {
    const area = document.getElementById('notification-area');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerText = msg;
    area.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 400); }, 2500);
}

// --- FIXED ALARM LOGIC ---
function checkAlarms() {
    if (!currentUser) return;
    
    const now = new Date();
    // Get local date: YYYY-MM-DD
    const d = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    // Get local time: HH:MM
    const t = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

    let tasks = JSON.parse(localStorage.getItem(`tasks_${currentUser}`) || "[]");
    
    tasks.forEach(task => {
        const alarmKey = task.text + d + t;
        // Trigger if: Task not done, Date/Time matches, and hasn't rung yet for this exact minute
        if (!task.done && task.date === d && task.time === t && !completedAlarms.has(alarmKey)) {
            triggerAlarm(task.text, alarmKey);
        }
    });
}

function triggerAlarm(text, key) {
    if (ringingTaskText) return; // Don't overlap alarms
    
    ringingTaskText = text;
    completedAlarms.add(key);
    
    alarmSound.currentTime = 0;
    alarmSound.play().catch(e => console.log("Waiting for user interaction..."));

    const area = document.getElementById('notification-area');
    const alarmToast = document.createElement('div');
    alarmToast.className = 'toast';
    alarmToast.style.background = 'var(--accent)'; 
    
    alarmToast.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:8px;">
            <span>⏰ <strong>Task Reminder:</strong> ${text}</span>
            <button id="stopAlarmBtn" class="btn-stop-alarm">STOP ALARM</button>
        </div>
    `;
    
    area.appendChild(alarmToast);

    document.getElementById('stopAlarmBtn').onclick = () => {
        alarmSound.pause();
        alarmSound.currentTime = 0;
        ringingTaskText = null;
        alarmToast.style.opacity = '0';
        setTimeout(() => alarmToast.remove(), 400);
    };
}

function saveTask(text, done, date, time) {
    let tasks = JSON.parse(localStorage.getItem(`tasks_${currentUser}`) || "[]");
    tasks.push({ text, done, date, time });
    localStorage.setItem(`tasks_${currentUser}`, JSON.stringify(tasks));
}

function deleteFromLocal(text) {
    let tasks = JSON.parse(localStorage.getItem(`tasks_${currentUser}`));
    localStorage.setItem(`tasks_${currentUser}`, JSON.stringify(tasks.filter(t => t.text !== text)));
}

function updateStatus(text) {
    let tasks = JSON.parse(localStorage.getItem(`tasks_${currentUser}`));
    tasks.forEach(t => { if (t.text === text) t.done = !t.done; });
    localStorage.setItem(`tasks_${currentUser}`, JSON.stringify(tasks));
}

themeToggle.onclick = () => {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('smartTask_darkMode', isDarkMode);
};

loginBtn.onclick = () => {
    const user = usernameInput.value.trim();
    if (user) {
        localStorage.setItem('smartTask_activeUser', user);
        currentUser = user; setupApp();
    }
};

logoutBtn.onclick = () => { localStorage.removeItem('smartTask_activeUser'); location.reload(); };

const applyTheme = (color) => {
    document.documentElement.style.setProperty('--accent', color);
    localStorage.setItem(`smartTask_accent_${currentUser}`, color);
};
applyTheme(localStorage.getItem(`smartTask_accent_${currentUser}`) || '#2563eb');

document.querySelectorAll('.color-dot').forEach(dot => {
    dot.onclick = () => applyTheme(dot.dataset.color);
});

if (document.getElementById('menuToggle')) {
    document.getElementById('menuToggle').onclick = () => document.getElementById('settingsDrawer').style.display = "flex";
}
if (document.getElementById('closeDrawer')) {
    document.getElementById('closeDrawer').onclick = () => document.getElementById('settingsDrawer').style.display = "none";
}