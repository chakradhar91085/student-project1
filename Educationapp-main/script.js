// Toggle API key visibility for chatbot page with provided eye icon
document.addEventListener('DOMContentLoaded', function() {
  const apiKeyInput = document.getElementById('apiKey');
  const toggleBtn = document.getElementById('toggleApiKey');
  const eyeIcon = document.getElementById('eyeIcon');
  if (apiKeyInput && toggleBtn && eyeIcon) {
    toggleBtn.addEventListener('click', function() {
      if (apiKeyInput.type === 'password') {
        apiKeyInput.type = 'text';
        eyeIcon.style.opacity = '0.5';
      } else {
        apiKeyInput.type = 'password';
        eyeIcon.style.opacity = '1';
      }
    });
  }
});
// Update API key help text based on selected provider
function updateApiKeyHelp() {
  const apiKeyHelp = document.getElementById("apiKeyHelp");
  apiKeyHelp.innerHTML = "Get your API key from <a href='https://makersuite.google.com/app/apikey' target='_blank'>Google MakerSuite</a>";
}

// Initialize the page
function initPage() {
  const apiKeyInput = document.getElementById("apiKey");
  if (apiKeyInput) {
    // Load saved Gemini key from local storage
    const savedKey = localStorage.getItem("geminiApiKey") || "";
    apiKeyInput.value = savedKey;
    updateApiKeyHelp();
  }
}

async function getExplanation() {
  const question = document.getElementById("question").value.trim();
  const chatMessages = document.getElementById("chatMessages");
  const outputDiv = document.getElementById("output");
  const outputImage = document.getElementById("outputImage");
  const apiProvider = 'gemini'; // Only Gemini is supported
  // Prefer the saved key from the global manager, fall back to local input if present
  const apiKey = (window.getSavedApiKey ? window.getSavedApiKey() : '') || (document.getElementById("apiKey") ? document.getElementById("apiKey").value.trim() : '');
  const button = document.getElementById("getExplanationBtn");
  const btnText = document.getElementById("btnText");
  const btnSpinner = document.getElementById("btnSpinner");

  if (!question) {
    alert("Please enter a question.");
    return;
  }
  if (!apiKey) {
    alert("Please enter your API key.");
    return;
  }
  
  // Show chat container
  chatMessages.style.display = 'block';
  
  // Add user message
  addChatMessage(question, 'user');
  
  // Clear input
  document.getElementById("question").value = '';
  
  // Show loading state
  button.disabled = true;
  btnText.style.display = 'none';
  btnSpinner.style.display = 'inline';
  
  // Add thinking placeholder
  const thinkingId = 'thinking-' + Date.now();
  addChatMessage('Thinking...', 'assistant', thinkingId);

  // Save Gemini API key
  localStorage.setItem('geminiApiKey', apiKey);

  try {
    const response = await fetch("http://localhost:3000/explain", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey
      },
      body: JSON.stringify({ question })
    });
    const data = await response.json();
    // Debug: log the full response to the browser console
    console.log('AI API response:', data);
    // If you see this message, also check your backend terminal for the Gemini API response!
    // Always prefer the real answer from raw.candidates[0].content.parts[0].text if it exists
    let realAnswer = "";
    if (data.raw && data.raw.candidates && data.raw.candidates[0]?.content?.parts?.[0]?.text) {
      realAnswer = data.raw.candidates[0].content.parts[0].text;
    } else if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
      realAnswer = data.candidates[0].content.parts[0].text;
    }
    let explanation = realAnswer || data.explanation || data.error || "";
    // Sanitize common markdown markers (remove bold/italic asterisks and backticks)
    if (typeof explanation === 'string') {
      explanation = explanation.replace(/\*\*/g, '')
                             .replace(/\*/g, '')
                             .replace(/`/g, '')
                             .trim();
    }

    // Remove thinking message
    const thinkingMsg = document.getElementById(thinkingId);
    if (thinkingMsg) thinkingMsg.remove();
    
    // Add assistant response
    if (explanation && explanation.trim().length >= 3 && explanation !== 'Sorry, the AI did not provide a full answer. Please try rephrasing your question or try again later.') {
      addChatMessage(explanation, 'assistant');
    } else {
      addChatMessage('Sorry, the AI did not provide a full answer. Please try rephrasing your question or try again later.', 'assistant');
    }
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
  } catch (error) {
    // Remove thinking message
    const thinkingMsg = document.getElementById(thinkingId);
    if (thinkingMsg) thinkingMsg.remove();
    
    addChatMessage("Error: " + error.message, 'assistant');
  }
  
  button.disabled = false;
  btnText.style.display = 'inline';
  btnSpinner.style.display = 'none';
}

function addChatMessage(text, role, id) {
  const chatMessages = document.getElementById("chatMessages");
  const messageDiv = document.createElement('div');
  messageDiv.className = `chat-message ${role}`;
  if (id) messageDiv.id = id;
  
  const bubble = document.createElement('div');
  bubble.className = `message-bubble ${role}`;
  bubble.innerHTML = text.replace(/\n/g, '<br>');
  
  messageDiv.appendChild(bubble);
  chatMessages.appendChild(messageDiv);
  
  // Auto scroll to bottom smoothly
  setTimeout(() => {
    chatMessages.scrollTo({
      top: chatMessages.scrollHeight,
      behavior: 'smooth'
    });
  }, 100);
}

// Allow pressing Enter in textarea to submit (without Shift)
function setupEnterKey() {
  const questionInput = document.getElementById('question');
  if (questionInput) {
    questionInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        getExplanation();
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', function() {
  initPage();
  setupEnterKey();
  renderUserStatus();
  initLearningPage();
});

// Render signed-in user name in the nav and provide logout
function renderUserStatus() {
  const el = document.getElementById('userStatus');
  if (!el) return;
  const userJson = localStorage.getItem('user');
  if (userJson) {
    try {
      const user = JSON.parse(userJson);
      const name = user.name || user.email || 'Me';
      el.innerHTML = `<span style="opacity:0.9">Hi, ${escapeHtml(name)}</span><button id="logoutBtn" class="button" style="padding:6px 10px; font-size:0.9rem;">Logout</button>`;
      document.getElementById('logoutBtn').addEventListener('click', function() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        // redirect to login page
        location.href = 'login.html';
      });
    } catch (e) {
      el.textContent = '';
    }
  } else {
    // show a small link to login
    el.innerHTML = `<a href="login.html" style="color:inherit;text-decoration:none;font-weight:600">Sign in</a>`;
  }
}

function escapeHtml(unsafe) {
  return String(unsafe).replace(/[&<>"]+/g, function(match) {
    switch(match) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return match;
    }
  });
}

// ========== Learning with AI Page Functionality ==========

let timerState = {
  isRunning: false,
  currentSubject: null,
  startTime: null,
  elapsedSeconds: 0,
  timerInterval: null
};

let subjects = [];
let tasks = [];
let currentFilter = 'all';

function initLearningPage() {
  // Check if we're on the learning page
  if (!document.getElementById('subjectList')) return;
  
  // Load data from localStorage
  loadSubjects();
  loadTasks();
  
  // Render initial state
  renderSubjects();
  renderTasks();
  updateTodayStats();
  updateTaskStats();
  
  // Set up periodic auto-save (every 10 seconds) for safety
  setInterval(function() {
    if (timerState.isRunning && timerState.currentSubject && timerState.elapsedSeconds >= 10) {
      // Save progress every 10 seconds
      const subjectIndex = subjects.findIndex(s => s.id === timerState.currentSubject);
      if (subjectIndex !== -1) {
        subjects[subjectIndex].todaySeconds += timerState.elapsedSeconds;
        subjects[subjectIndex].totalSeconds += timerState.elapsedSeconds;
        saveSubjects();
        // Reset elapsed counter after saving
        timerState.elapsedSeconds = 0;
        timerState.startTime = Date.now();
      }
    }
  }, 10000);
}

// ========== Timer Functions ==========

function startTimer() {
  if (!timerState.currentSubject) {
    alert('Please select a subject first!');
    return;
  }
  
  if (timerState.isRunning) return;
  
  timerState.isRunning = true;
  // Start fresh from 0 (since we save on pause)
  timerState.elapsedSeconds = 0;
  timerState.startTime = Date.now();
  
  document.getElementById('startBtn').style.display = 'none';
  document.getElementById('pauseBtn').style.display = 'inline-block';
  document.getElementById('stopBtn').disabled = false;
  
  timerState.timerInterval = setInterval(updateTimerDisplay, 100);
}

function pauseTimer() {
  if (!timerState.isRunning) return;
  
  timerState.isRunning = false;
  clearInterval(timerState.timerInterval);
  
  // Save the elapsed time to the subject when pausing
  if (timerState.currentSubject && timerState.elapsedSeconds > 0) {
    const subjectIndex = subjects.findIndex(s => s.id === timerState.currentSubject);
    if (subjectIndex !== -1) {
      subjects[subjectIndex].todaySeconds += timerState.elapsedSeconds;
      subjects[subjectIndex].totalSeconds += timerState.elapsedSeconds;
      saveSubjects();
      // Reset elapsed time since we saved it
      timerState.elapsedSeconds = 0;
      timerState.startTime = null;
      // Update displays
      renderSubjects();
      updateTodayStats();
    }
  }
  
  document.getElementById('startBtn').style.display = 'inline-block';
  document.getElementById('pauseBtn').style.display = 'none';
}

function stopTimer() {
  // Save final time even if running
  if (timerState.currentSubject && timerState.elapsedSeconds > 0) {
    const subjectIndex = subjects.findIndex(s => s.id === timerState.currentSubject);
    if (subjectIndex !== -1) {
      // Add the elapsed time to the subject's total
      subjects[subjectIndex].todaySeconds += timerState.elapsedSeconds;
      subjects[subjectIndex].totalSeconds += timerState.elapsedSeconds;
      saveSubjects();
    }
  }
  
  // Reset timer state
  timerState.isRunning = false;
  timerState.elapsedSeconds = 0;
  timerState.startTime = null;
  clearInterval(timerState.timerInterval);
  
  document.getElementById('mainTimerDisplay').textContent = '0:00:00';
  document.getElementById('startBtn').style.display = 'inline-block';
  document.getElementById('pauseBtn').style.display = 'none';
  document.getElementById('stopBtn').disabled = true;
  
  // Update all displays
  renderSubjects();
  updateTodayStats();
}

function updateTimerDisplay() {
  if (timerState.isRunning) {
    timerState.elapsedSeconds = Math.floor((Date.now() - timerState.startTime) / 1000);
  }
  
  const display = formatTime(timerState.elapsedSeconds);
  document.getElementById('mainTimerDisplay').textContent = display;
  
  // Update subject's today time in real-time
  if (timerState.currentSubject) {
    const subjectIndex = subjects.findIndex(s => s.id === timerState.currentSubject);
    if (subjectIndex !== -1) {
      const subjectDiv = document.querySelector(`[data-subject-id="${timerState.currentSubject}"] .subject-time`);
      if (subjectDiv) {
        const totalSeconds = subjects[subjectIndex].todaySeconds + timerState.elapsedSeconds;
        subjectDiv.textContent = formatTime(totalSeconds);
      }
    }
  }
  
  // Update total today
  updateTodayStats();
}

function formatTime(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// ========== Subject Functions ==========

function loadSubjects() {
  const saved = localStorage.getItem('learningSubjects');
  if (saved) {
    subjects = JSON.parse(saved);
  } else {
    // Default subjects
    subjects = [
      { id: 1, name: 'Mathematics', color: '#667eea', todaySeconds: 0, totalSeconds: 0 },
      { id: 2, name: 'English', color: '#f093fb', todaySeconds: 0, totalSeconds: 0 },
      { id: 3, name: 'Chemistry', color: '#4facfe', todaySeconds: 0, totalSeconds: 0 },
      { id: 4, name: 'Physics', color: '#43e97b', todaySeconds: 0, totalSeconds: 0 }
    ];
    saveSubjects();
  }
  
  // Reset today's time if it's a new day
  const lastDate = localStorage.getItem('lastStudyDate');
  const today = new Date().toDateString();
  if (lastDate !== today) {
    subjects.forEach(s => s.todaySeconds = 0);
    localStorage.setItem('lastStudyDate', today);
    saveSubjects();
  }
}

function saveSubjects() {
  localStorage.setItem('learningSubjects', JSON.stringify(subjects));
  updateTaskSubjectDropdown();
}

function renderSubjects() {
  const container = document.getElementById('subjectList');
  if (!container) return;
  
  container.innerHTML = subjects.map(subject => `
    <div class="subject-item ${timerState.currentSubject === subject.id ? 'active' : ''}" 
         style="background: ${subject.color};" 
         data-subject-id="${subject.id}"
         onclick="selectSubject(${subject.id})">
      <button class="subject-delete" onclick="event.stopPropagation(); deleteSubject(${subject.id})">×</button>
      <div class="subject-name">${escapeHtml(subject.name)}</div>
      <div class="subject-time">${formatTime(subject.todaySeconds)}</div>
    </div>
  `).join('');
}

function selectSubject(id) {
  if (timerState.isRunning) {
    alert('Please stop the current timer before switching subjects!');
    return;
  }
  
  timerState.currentSubject = id;
  timerState.elapsedSeconds = 0;
  
  const subject = subjects.find(s => s.id === id);
  if (subject) {
    document.getElementById('currentSubject').textContent = subject.name;
    document.getElementById('mainTimerDisplay').textContent = '0:00:00';
  }
  
  renderSubjects();
}

function showAddSubjectModal() {
  const modal = document.getElementById('addSubjectModal');
  modal.classList.add('show');
  document.getElementById('subjectNameInput').focus();
}

function closeAddSubjectModal() {
  const modal = document.getElementById('addSubjectModal');
  modal.classList.remove('show');
  document.getElementById('subjectNameInput').value = '';
  document.getElementById('subjectColorInput').value = '#667eea';
}

function addSubject() {
  const nameInput = document.getElementById('subjectNameInput');
  const colorInput = document.getElementById('subjectColorInput');
  
  const name = nameInput.value.trim();
  if (!name) {
    alert('Please enter a subject name!');
    return;
  }
  
  const newSubject = {
    id: Date.now(),
    name: name,
    color: colorInput.value,
    todaySeconds: 0,
    totalSeconds: 0
  };
  
  subjects.push(newSubject);
  saveSubjects();
  renderSubjects();
  closeAddSubjectModal();
}

function deleteSubject(id) {
  if (timerState.currentSubject === id && timerState.isRunning) {
    alert('Please stop the timer before deleting this subject!');
    return;
  }
  
  if (confirm('Are you sure you want to delete this subject?')) {
    subjects = subjects.filter(s => s.id !== id);
    if (timerState.currentSubject === id) {
      timerState.currentSubject = null;
      document.getElementById('currentSubject').textContent = 'Select a subject to start';
    }
    saveSubjects();
    renderSubjects();
  }
}

function updateTodayStats() {
  const totalTodaySeconds = subjects.reduce((sum, s) => sum + s.todaySeconds, 0) + timerState.elapsedSeconds;
  document.getElementById('totalToday').textContent = formatTime(totalTodaySeconds);
  
  const statsContainer = document.getElementById('todayStats');
  if (!statsContainer) return;
  
  const topSubjects = [...subjects]
    .sort((a, b) => b.todaySeconds - a.todaySeconds)
    .slice(0, 4);
  
  statsContainer.innerHTML = topSubjects.map(subject => `
    <div class="stat-item" style="border-left: 4px solid ${subject.color};">
      <div class="stat-label">${escapeHtml(subject.name)}</div>
      <div class="stat-value">${formatTime(subject.todaySeconds)}</div>
    </div>
  `).join('');
  
  if (topSubjects.length === 0) {
    statsContainer.innerHTML = '<div style="text-align:center;color:#b5e8c8;padding:20px;">Start studying to see stats!</div>';
  }
}



// ========== Task Functions ==========

function loadTasks() {
  const saved = localStorage.getItem('learningTasks');
  if (saved) {
    tasks = JSON.parse(saved);
  }
}

function saveTasks() {
  localStorage.setItem('learningTasks', JSON.stringify(tasks));
}

function renderTasks() {
  const container = document.getElementById('taskList');
  if (!container) return;
  
  let filteredTasks = tasks;
  if (currentFilter === 'pending') {
    filteredTasks = tasks.filter(t => !t.completed);
  } else if (currentFilter === 'completed') {
    filteredTasks = tasks.filter(t => t.completed);
  }
  
  if (filteredTasks.length === 0) {
    container.innerHTML = '<div style="text-align:center;color:#b5e8c8;padding:40px;">No tasks yet!</div>';
    return;
  }
  
  container.innerHTML = filteredTasks.map(task => {
    const subject = subjects.find(s => s.id === task.subjectId);
    const subjectColor = subject ? subject.color : '#4a90e2';
    const subjectName = subject ? subject.name : 'General';
    
    return `
      <div class="task-item ${task.completed ? 'completed' : ''}">
        <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} 
               onchange="toggleTask(${task.id})">
        <div class="task-content">
          <div class="task-text">${escapeHtml(task.text)}</div>
          ${task.subjectId ? `<span class="task-subject-tag" style="background: ${subjectColor};">${escapeHtml(subjectName)}</span>` : ''}
        </div>
        <button class="task-delete" onclick="deleteTask(${task.id})">🗑️</button>
      </div>
    `;
  }).join('');
}

function addTask() {
  const input = document.getElementById('newTaskInput');
  const subjectSelect = document.getElementById('taskSubject');
  
  const text = input.value.trim();
  if (!text) {
    alert('Please enter a task!');
    return;
  }
  
  const newTask = {
    id: Date.now(),
    text: text,
    subjectId: subjectSelect.value ? parseInt(subjectSelect.value) : null,
    completed: false,
    createdAt: new Date().toISOString()
  };
  
  tasks.unshift(newTask);
  saveTasks();
  renderTasks();
  updateTaskStats();
  
  input.value = '';
  subjectSelect.value = '';
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
    renderTasks();
    updateTaskStats();
  }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
  updateTaskStats();
}

function filterTasks(filter) {
  currentFilter = filter;
  
  // Update button states
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-filter') === filter) {
      btn.classList.add('active');
    }
  });
  
  renderTasks();
}

function updateTaskStats() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;
  
  document.getElementById('totalTasks').textContent = total;
  document.getElementById('pendingTasks').textContent = pending;
  document.getElementById('completedTasks').textContent = completed;
}

function updateTaskSubjectDropdown() {
  const select = document.getElementById('taskSubject');
  if (!select) return;
  
  select.innerHTML = '<option value="">All</option>' + 
    subjects.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
}

// Allow Enter key in task input
document.addEventListener('DOMContentLoaded', function() {
  const taskInput = document.getElementById('newTaskInput');
  if (taskInput) {
    taskInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        addTask();
      }
    });
  }
});

