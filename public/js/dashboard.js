// Check authentication
if (!isLoggedIn()) {
  window.location.href = '/login.html';
}

// Display user name
const user = JSON.parse(localStorage.getItem('user'));
document.getElementById('user-name').textContent = `Hello, ${user.username}!`;

let allTasks = [];
let currentFilter = 'all';

// Load inspiration quote
async function loadInspiration() {
  try {
    const response = await authFetch(`${API_URL}/inspiration/random`);
    const data = await response.json();
    document.getElementById('inspirationQuote').textContent = `"${data.Quote}"`;
  } catch (error) {
    console.error('Error loading inspiration:', error);
  }
}

// Load tasks
async function loadTasks() {
  try {
    const response = await authFetch(`${API_URL}/tasks`);
    allTasks = await response.json();
    updateStats();
    displayTasks();
  } catch (error) {
    console.error('Error loading tasks:', error);
    alert('Error loading tasks. Please refresh the page.');
  }
}

// Update statistics
function updateStats() {
  const total = allTasks.length;
  const pending = allTasks.filter(t => t.Status === 'Pending').length;
  const completed = allTasks.filter(t => t.Status === 'Completed').length;

  document.getElementById('totalTasks').textContent = total;
  document.getElementById('pendingTasks').textContent = pending;
  document.getElementById('completedTasks').textContent = completed;
}

// Display tasks
function displayTasks() {
  const tasksList = document.getElementById('tasksList');
  
  let filteredTasks = allTasks;
  if (currentFilter === 'Pending' || currentFilter === 'Completed') {
    filteredTasks = allTasks.filter(t => t.Status === currentFilter);
  } else if (currentFilter === 'High') {
    filteredTasks = allTasks.filter(t => t.Priority === 'High');
  }

  if (filteredTasks.length === 0) {
    tasksList.innerHTML = '<p class="no-tasks">No tasks found. Create your first task!</p>';
    return;
  }

  tasksList.innerHTML = filteredTasks.map(task => `
    <div class="task-card ${task.Status === 'Completed' ? 'completed' : ''}" data-priority="${task.Priority}">
      <div class="task-header">
        <h3>${task.Title}</h3>
        <span class="priority-badge priority-${task.Priority.toLowerCase()}">${task.Priority}</span>
      </div>
      
      ${task.Description ? `<p class="task-description">${task.Description}</p>` : ''}
      
      <div class="task-meta">
        ${task.Task_Category ? `<span class="task-category">📁 ${task.Task_Category}</span>` : ''}
        ${task.Duration ? `<span class="task-duration">⏱️ ${task.Duration} min</span>` : ''}
        ${task.DeadlineDate ? `<span class="task-deadline">📅 ${new Date(task.DeadlineDate).toLocaleDateString()}</span>` : ''}
      </div>

      ${task.Notes ? `<div class="task-notes">📝 ${task.Notes}</div>` : ''}
      
      <div class="task-actions">
        <button onclick="toggleTaskStatus(${task.TaskID}, '${task.Status}')" 
                class="btn btn-sm ${task.Status === 'Completed' ? 'btn-warning' : 'btn-success'}">
          ${task.Status === 'Completed' ? 'Mark Pending' : 'Complete'}
        </button>
        <button onclick="editTask(${task.TaskID})" class="btn btn-sm btn-outline">Edit</button>
        <button onclick="deleteTask(${task.TaskID})" class="btn btn-sm btn-danger">Delete</button>
      </div>
    </div>
  `).join('');
}

// Add new task
document.getElementById('addTaskForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const taskData = {
    title: document.getElementById('taskTitle').value,
    description: document.getElementById('taskDescription').value,
    priority: document.getElementById('taskPriority').value,
    category: document.getElementById('taskCategory').value,
    duration: document.getElementById('taskDuration').value || null,
    deadline: document.getElementById('taskDeadline').value || null,
    reminderTime: document.getElementById('taskReminder').value || null,
    notes: document.getElementById('taskNotes').value || null,
    colourId: 1
  };

  try {
    const response = await authFetch(`${API_URL}/tasks`, {
      method: 'POST',
      body: JSON.stringify(taskData)
    });

    if (response.ok) {
      alert('Task created successfully!');
      e.target.reset();
      loadTasks();
    } else {
      alert('Error creating task');
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Network error');
  }
});

// Toggle task status
async function toggleTaskStatus(taskId, currentStatus) {
  const newStatus = currentStatus === 'Completed' ? 'Pending' : 'Completed';
  
  try {
    const response = await authFetch(`${API_URL}/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus })
    });

    if (response.ok) {
      loadTasks();
    }
  } catch (error) {
    console.error('Error updating task:', error);
  }
}

// Delete task
async function deleteTask(taskId) {
  if (!confirm('Are you sure you want to delete this task?')) return;

  try {
    const response = await authFetch(`${API_URL}/tasks/${taskId}`, {
      method: 'DELETE'
    });

    if (response.ok) {
      loadTasks();
    }
  } catch (error) {
    console.error('Error deleting task:', error);
  }
}

// Edit task
function editTask(taskId) {
  const task = allTasks.find(t => t.TaskID === taskId);
  if (!task) return;

  document.getElementById('editTaskId').value = task.TaskID;
  document.getElementById('editTaskTitle').value = task.Title;
  document.getElementById('editTaskDescription').value = task.Description || '';
  document.getElementById('editTaskPriority').value = task.Priority;
  document.getElementById('editTaskCategory').value = task.Task_Category || '';

  document.getElementById('editModal').style.display = 'block';
}

// Close modal
document.querySelector('.close').onclick = function() {
  document.getElementById('editModal').style.display = 'none';
}

window.onclick = function(event) {
  const modal = document.getElementById('editModal');
  if (event.target == modal) {
    modal.style.display = 'none';
  }
}

// Handle edit form submission
document.getElementById('editTaskForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const taskId = document.getElementById('editTaskId').value;
  const taskData = {
    title: document.getElementById('editTaskTitle').value,
    description: document.getElementById('editTaskDescription').value,
    priority: document.getElementById('editTaskPriority').value,
    category: document.getElementById('editTaskCategory').value
  };

  try {
    const response = await authFetch(`${API_URL}/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(taskData)
    });

    if (response.ok) {
      document.getElementById('editModal').style.display = 'none';
      loadTasks();
    }
  } catch (error) {
    console.error('Error updating task:', error);
  }
});

// Filter functionality
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    currentFilter = this.dataset.filter;
    displayTasks();
  });
});

// Initialize
loadInspiration();
loadTasks();