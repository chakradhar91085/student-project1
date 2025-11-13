// AI Feedback Generator JavaScript

let currentQuiz = null;
let userAnswers = {};
// Timer state (learning session)
let timerInterval = null;
let timerElapsedSeconds = 0; // accumulated seconds
let timerRunning = false;

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
  initPage();
  setupEventListeners();
});

function initPage() {
  const apiKeyInput = document.getElementById("apiKey");
  if (apiKeyInput) {
    // Load saved Gemini key from local storage
    const savedKey = localStorage.getItem("geminiApiKey") || "";
    apiKeyInput.value = savedKey;
  }
  // initialize timer display
  updateTimerDisplay();
}

function setupEventListeners() {
  // Auto-save API key
  const apiKeyInput = document.getElementById('apiKey');
  if (apiKeyInput) {
    apiKeyInput.addEventListener('change', function() {
      localStorage.setItem('geminiApiKey', this.value);
    });
  }

  // Allow Enter key to generate quiz
  const topicInput = document.getElementById('topic');
  if (topicInput) {
    topicInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        generateQuiz();
      }
    });
  }

  // Timer for quiz duration will be auto-started when the quiz begins
}

async function generateQuiz() {
  const topic = document.getElementById("topic").value.trim();
  const numQuestions = parseInt(document.getElementById("numQuestions").value);
  const subject = document.getElementById("subject").value.trim();
  const grade = document.getElementById("grade").value.trim();
  const syllabus = document.getElementById("syllabus").value;
  const apiKey = document.getElementById("apiKey").value.trim();
  const button = document.getElementById("generateBtn");

  // Validation
  if (!topic) {
    showError("Please enter a quiz topic.");
    return;
  }
  if (!apiKey) {
    showError("Please enter your Gemini API key.");
    return;
  }

  // Save API key
  localStorage.setItem('geminiApiKey', apiKey);

  // Reset state
  currentQuiz = null;
  userAnswers = {};
  
  // UI updates
  button.disabled = true;
  button.innerHTML = '<span class="loading-spinner"></span> Generating Quiz...';

  try {
    const response = await fetch("http://localhost:3000/generate-quiz", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey
      },
      body: JSON.stringify({ 
        topic,
        subject: subject || 'not specified',
        numQuestions,
        grade: grade || 'not specified',
        syllabus: syllabus || 'not specified'
      })
    });

    const rawText = await response.text();
    console.log('Server response status:', response.status, response.statusText);
    console.log('Server raw response text:', rawText);

    let data;
    try {
      data = JSON.parse(rawText);
    } catch (e) {
      data = null;
    }

    if (!response.ok) {
      showError(`Server error ${response.status}: ${response.statusText}<br><pre>${rawText}</pre>`);
      return;
    }

    if (!data) {
      showError(`Unexpected response (not JSON). See console for raw response.<br><pre>${rawText}</pre>`);
      return;
    }

    console.log('Quiz generation response:', data);

    if (data.questions && data.questions.length > 0) {
      currentQuiz = data;
      displayQuiz(data.questions);
      
      // Hide setup section and show quiz section
      document.getElementById('setupSection').style.display = 'none';
      document.getElementById('quizSection').classList.add('show');
      updateProgress(0, data.questions.length);
      // reset and start quiz timer
      timerElapsedSeconds = 0;
      updateTimerDisplay();
      startTimer();
    } else {
      showError("Failed to generate quiz questions. Please try again.");
    }

  } catch (error) {
    console.error('Error generating quiz:', error);
    showError("Network error: " + error.message);
  } finally {
    button.disabled = false;
    button.innerHTML = 'Generate Quiz';
  }
}

// Timer helpers
function formatTime(seconds) {
  const h = Math.floor(seconds / 3600).toString().padStart(2,'0');
  const m = Math.floor((seconds % 3600) / 60).toString().padStart(2,'0');
  const s = Math.floor(seconds % 60).toString().padStart(2,'0');
  return `${h}:${m}:${s}`;
}

function updateTimerDisplay() {
  const display = document.getElementById('quizTimerDisplay');
  if (display) display.textContent = formatTime(timerElapsedSeconds);
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  timerInterval = setInterval(() => {
    timerElapsedSeconds += 1;
    updateTimerDisplay();
  }, 1000);
}

function pauseTimer() {
  if (!timerRunning) return;
  timerRunning = false;
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function resetTimer() {
  pauseTimer();
  timerElapsedSeconds = 0;
  updateTimerDisplay();
}

function displayQuiz(questions) {
  const quizContent = document.getElementById('quizContent');
  quizContent.innerHTML = '';

  questions.forEach((question, index) => {
    const questionCard = document.createElement('div');
    questionCard.className = 'question-card';
    questionCard.innerHTML = `
      <div class="question-number">Question ${index + 1}</div>
      <div class="question-text">${question.question}</div>
      <div class="options">
        ${question.options.map((option, optIndex) => `
          <div class="option">
            <input type="radio" id="q${index}_opt${optIndex}" name="question_${index}" value="${optIndex}" onchange="updateProgress()">
            <label for="q${index}_opt${optIndex}">${option}</label>
          </div>
        `).join('')}
      </div>
    `;
    quizContent.appendChild(questionCard);
  });
}

function updateProgress(answered = null, total = null) {
  if (answered === null) {
    // Count answered questions
    answered = 0;
    const totalQuestions = currentQuiz ? currentQuiz.questions.length : 0;
    
    for (let i = 0; i < totalQuestions; i++) {
      const radios = document.querySelectorAll(`input[name="question_${i}"]`);
      for (let radio of radios) {
        if (radio.checked) {
          answered++;
          break;
        }
      }
    }
    total = totalQuestions;
  }

  const progressFill = document.getElementById('progressFill');
  const percentage = total > 0 ? (answered / total) * 100 : 0;
  progressFill.style.width = percentage + '%';

  // Enable/disable submit button
  const submitBtn = document.getElementById('submitBtn');
  if (answered === total && total > 0) {
    submitBtn.disabled = false;
    submitBtn.style.background = 'linear-gradient(135deg, #4a90e2, #6fd6ff)';
  } else {
    submitBtn.disabled = true;
    submitBtn.style.background = '#666';
  }
}

async function submitQuiz() {
  if (!currentQuiz) return;

  // Collect user answers
  userAnswers = {};
  currentQuiz.questions.forEach((question, index) => {
    const radios = document.querySelectorAll(`input[name="question_${index}"]`);
    for (let radio of radios) {
      if (radio.checked) {
        userAnswers[index] = parseInt(radio.value);
        break;
      }
    }
  });

  const submitBtn = document.getElementById('submitBtn');
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="loading-spinner"></span> Calculating Results...';

  // Capture elapsed learning time in seconds
  const elapsedSeconds = timerElapsedSeconds;
  // Stop the quiz timer immediately when submitting
  pauseTimer();


  try {
    const response = await fetch("http://localhost:3000/submit-quiz", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": document.getElementById("apiKey").value.trim()
      },
      body: JSON.stringify({
        questions: currentQuiz.questions,
        // include elapsedSeconds so the server can record it if desired
        timeSpentSeconds: elapsedSeconds,
        userAnswers: userAnswers
      })
    });

    const data = await response.json();
    console.log('Quiz results:', data);

    if (data.results) {
      // include elapsedSeconds for client-side efficiency calculation
      data.results.timeSpentSeconds = elapsedSeconds;
      displayResults(data.results);
      
      // Hide quiz section and show results section
      document.getElementById('quizSection').classList.remove('show');
      document.getElementById('resultsSection').classList.add('show');
    } else {
      showError("Failed to calculate results. Please try again.");
    }

  } catch (error) {
    console.error('Error submitting quiz:', error);
    showError("Network error: " + error.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Submit Quiz';
  }
}

function displayResults(results) {
  // Display score
  const scoreDisplay = document.getElementById('scoreDisplay');
  const scoreText = document.getElementById('scoreText');
  
  scoreDisplay.textContent = `${results.correct}/${results.total}`;
  const percentage = Math.round((results.correct / results.total) * 100);
  scoreText.textContent = `${percentage}% Correct`;

  // Compute learning efficiency E = (S * Q) / (T^1.5)
  // New normalized efficiency computation (range 0..1)
  // Formula: E = S^2.5 where S = score (0..1)
  // This creates strong differentiation based purely on accuracy
  // 40% → 0.10, 50% → 0.18, 60% → 0.28, 70% → 0.42, 80% → 0.57, 90% → 0.77, 100% → 1.0
  const S = percentage / 100; // 0..1
  let E_norm = Math.pow(S, 2.5);
  
  // Clamp to [0, 1]
  if (!isFinite(E_norm) || E_norm < 0) E_norm = 0;
  if (E_norm > 1) E_norm = 1;

  // Performance label thresholds on normalized score
  let perfLabel = '';
  if (E_norm < 0.3) perfLabel = 'Needs Improvement';
  else if (E_norm < 0.6) perfLabel = 'Good';
  else perfLabel = 'Excellent';

  // Add efficiency display under score (show as 0..1 and percent)
  const existingEff = document.getElementById('efficiencyDisplay');
  if (existingEff) existingEff.remove();
  const effDiv = document.createElement('div');
  effDiv.id = 'efficiencyDisplay';
  effDiv.style.cssText = 'text-align:center;margin-top:8px;color:#b5e8c8;';
  effDiv.innerHTML = `<div style="font-size:1.05em;font-weight:600;">Efficiency: ${E_norm.toFixed(2)} (${(E_norm*100).toFixed(0)}%) — ${perfLabel}</div><div style="font-size:0.95em;color:#dcdcdc;margin-top:6px;">(Based on ${percentage}% accuracy across ${results.total} questions)</div>`;
  const resultsHeader = document.querySelector('.results-header');
  if (resultsHeader) resultsHeader.appendChild(effDiv);

  // Save session to localStorage for statistics
  try {
    const sessions = JSON.parse(localStorage.getItem('learnSessions') || '[]');
    const sessionRecord = {
      topic: (document.getElementById('topic')||{}).value || '',
      subject: (document.getElementById('subject')||{}).value || '',
      syllabus: (document.getElementById('syllabus')||{}).value || '',
      grade: (document.getElementById('grade')||{}).value || '',
      timestamp: (new Date()).toISOString(),
      timeSpentSeconds: results.timeSpentSeconds || 0,
      scorePercent: percentage,
      numQuestions: Q,
      efficiency: E_norm
    };
    sessions.push(sessionRecord);
    // keep last 100
    while (sessions.length > 100) sessions.shift();
    localStorage.setItem('learnSessions', JSON.stringify(sessions));
  } catch (e) {
    console.warn('Failed to save session:', e);
  }

  // Re-render statistics
  renderStats();

  // Create pie chart
  createResultsChart(results.correct, results.incorrect);

  // Display detailed feedback
  displayFeedback(results.feedback);
}

function createResultsChart(correct, incorrect) {
  const ctx = document.getElementById('resultsChart').getContext('2d');
  
  // Destroy existing chart if it exists
  if (window.resultsChartInstance) {
    window.resultsChartInstance.destroy();
  }

  window.resultsChartInstance = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Correct', 'Incorrect'],
      datasets: [{
        data: [correct, incorrect],
        backgroundColor: ['#98c379', '#e06c75'],
        borderColor: ['#98c379', '#e06c75'],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#fff',
            font: {
              family: 'Poppins',
              size: 14
            }
          }
        }
      }
    }
  });
}

function displayFeedback(feedback) {
  const feedbackContent = document.getElementById('feedbackContent');
  feedbackContent.innerHTML = '';

  feedback.forEach((item, index) => {
    const feedbackItem = document.createElement('div');
    feedbackItem.className = `feedback-item ${item.correct ? 'correct' : ''}`;
    
    feedbackItem.innerHTML = `
      <div class="feedback-question">Q${index + 1}: ${item.question}</div>
      <div class="feedback-answer">
        <strong>Your answer:</strong> ${item.userAnswer}<br>
        <strong>Correct answer:</strong> ${item.correctAnswer}
      </div>
      <div class="feedback-explanation">${item.explanation}</div>
    `;
    
    feedbackContent.appendChild(feedbackItem);
  });
}

function restartQuiz() {
  // Reset all sections
  document.getElementById('setupSection').style.display = 'block';
  document.getElementById('quizSection').classList.remove('show');
  document.getElementById('resultsSection').classList.remove('show');

  // Clear form
  document.getElementById('topic').value = '';
  document.getElementById('grade').value = '';
  
  // Reset state
  currentQuiz = null;
  userAnswers = {};

  // Destroy chart if exists
  if (window.resultsChartInstance) {
    window.resultsChartInstance.destroy();
    window.resultsChartInstance = null;
  }
}

function showError(message) {
  const setupSection = document.getElementById("setupSection");
  let errorDiv = setupSection.querySelector('.error-message');
  
  if (errorDiv) {
    errorDiv.remove();
  }
  
  errorDiv = document.createElement('div');
  errorDiv.className = 'error-message';
  errorDiv.innerHTML = message;
  setupSection.appendChild(errorDiv);
  
  // Auto-remove error after 5 seconds
  setTimeout(() => {
    if (errorDiv && errorDiv.parentNode) {
      errorDiv.remove();
    }
  }, 5000);
}

// Statistics rendering (reads from localStorage key 'learnSessions')
function renderStats() {
  const statCount = document.getElementById('statCount');
  const statAvg = document.getElementById('statAvg');
  const statBest = document.getElementById('statBest');
  const effCanvas = document.getElementById('effChart');
  let sessions = [];
  try {
    sessions = JSON.parse(localStorage.getItem('learnSessions') || '[]');
  } catch (e) {
    sessions = [];
  }

  // Use only last 10 sessions for efficiency calculations
  const last10 = sessions.slice(-10);
  const count = last10.length;
  const avg = count ? (last10.reduce((s,a)=>s+a.efficiency,0)/count) : 0;
  const best = count ? Math.max(...last10.map(s=>s.efficiency)) : 0;

  if (statCount) statCount.textContent = `Sessions: ${count}`;
  if (statAvg) statAvg.textContent = `Average Efficiency: ${(avg*100).toFixed(0)}%`;
  if (statBest) statBest.textContent = `Best Efficiency: ${(best*100).toFixed(0)}%`;

  // Draw chart of last 10 sessions only
  const labels = last10.map(s => new Date(s.timestamp).toLocaleString());
  const data = last10.map(s => Math.round(s.efficiency*100));

  if (effCanvas) {
    const ctx = effCanvas.getContext('2d');
    if (window.effChartInstance) window.effChartInstance.destroy();
    window.effChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Efficiency (%)',
          data,
          borderColor: '#6fd6ff',
          backgroundColor: 'rgba(111,214,255,0.15)',
          fill: true,
          tension: 0.2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, max: 100, ticks: { color: '#fff' } },
          x: { ticks: { color: '#fff' } }
        },
        plugins: { legend: { display: false } }
      }
    });
  }
}

// render stats on page load
document.addEventListener('DOMContentLoaded', function() {
  // existing DOMContentLoaded listener already calls initPage() and setupEventListeners();
  // schedule renderStats after a small delay to ensure Chart.js is ready
  setTimeout(renderStats, 300);
});