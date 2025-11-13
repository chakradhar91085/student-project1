// Visual Aid Generator JavaScript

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
  // Ensure external links container is hidden on load
  const externalLinks = document.getElementById('externalLinks');
  if (externalLinks) {
    externalLinks.style.display = 'none';
    externalLinks.setAttribute('aria-hidden', 'true');
  }
}

function setupEventListeners() {
  // Allow Enter key to submit in content textarea
  const contentInput = document.getElementById('content');
  if (contentInput) {
    contentInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && e.ctrlKey) {
        e.preventDefault();
        generateVisualAid();
      }
    });
  }

  // Auto-save API key
  const apiKeyInput = document.getElementById('apiKey');
  if (apiKeyInput) {
    apiKeyInput.addEventListener('change', function() {
      localStorage.setItem('geminiApiKey', this.value);
    });
  }
}

async function generateVisualAid() {
  const content = document.getElementById("content").value.trim();
  const language = "English"; // Default language set to English
  const visualType = document.getElementById("visualType").value;
  const apiKey = document.getElementById("apiKey").value.trim();
  const button = document.getElementById("generateBtn");
  const outputSection = document.getElementById("outputSection");
  const promptText = document.getElementById("promptText");
  const explanationText = document.getElementById("explanationText");
  const imageStatus = document.getElementById("imageStatus");
  const generatedImage = document.getElementById("generatedImage");

  // Validation
  if (!content) {
    showError("Please enter a topic or textbook paragraph.");
    return;
  }
  if (!apiKey) {
    showError("Please enter your Gemini API key.");
    return;
  }

  // Save API key
  localStorage.setItem('geminiApiKey', apiKey);

  // Reset UI
  button.disabled = true;
  button.innerHTML = '<span class="loading-spinner"></span> Generating...';
  outputSection.classList.remove('show');
  generatedImage.style.display = 'none';
  imageStatus.innerHTML = '';

  try {
    // Call the visual aid generation endpoint
    const response = await fetch("http://localhost:3000/visual-aid", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey
      },
      body: JSON.stringify({ 
        content,
        language: language || 'English',
        visualType 
      })
    });

    // Read raw response for debugging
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

    console.log('Visual aid response (parsed):', data);

    // Display the generated prompt and explanation
    if (data.imagePrompt) {
      promptText.textContent = data.imagePrompt;
      outputSection.classList.add('show');
      // Reveal external generator links so user can open any image-tool
      const externalLinks = document.getElementById('externalLinks');
      if (externalLinks) {
        externalLinks.style.display = 'flex';
        externalLinks.setAttribute('aria-hidden', 'false');
      }
      
      // Show character count if available
      if (data.charCount !== undefined) {
        const promptDisplay = document.getElementById('promptDisplay');
        const charCountEl = promptDisplay.querySelector('.char-count');
        if (charCountEl) {
          charCountEl.remove();
        }
        const charCountDiv = document.createElement('div');
        charCountDiv.className = 'char-count';
        charCountDiv.style.cssText = 'font-size: 0.9em; color: #b5e8c8; margin-top: 8px;';
        charCountDiv.textContent = `Character count: ${data.charCount}/750`;
        promptDisplay.appendChild(charCountDiv);
      }
    }

    if (data.explanation) {
      explanationText.textContent = data.explanation;
    }

    // Handle image generation
    if (data.imageUrl) {
      imageStatus.innerHTML = '<p style="color: #b5e8c8;">✓ Image generated successfully!</p>';
      generatedImage.src = data.imageUrl;
      generatedImage.style.display = 'block';
    } else if (data.imagePrompt) {
      // Show the prompt even if no image was generated
      imageStatus.innerHTML = `
        <div style="background: #2b2515; border: 2px solid #e6b655; padding: 16px; border-radius: 10px; margin-top: 16px;">
          <p style="color: #fff; margin: 0;">
            <strong>Image Prompt Ready!</strong><br>
            You can use this prompt with any text-to-image AI tool like DALL-E, Midjourney, or Stable Diffusion to generate the visual.
          </p>
        </div>
      `;
      // Also reveal the external links here
      const externalLinks = document.getElementById('externalLinks');
      if (externalLinks) {
        externalLinks.style.display = 'flex';
        externalLinks.setAttribute('aria-hidden', 'false');
      }
    }

  } catch (error) {
    console.error('Error generating visual aid:', error);
    showError("Network error: " + error.message);
  } finally {
    button.disabled = false;
    button.innerHTML = 'Generate Visual Aid';
  }
}

function showError(message) {
  const outputSection = document.getElementById("outputSection");
  const imageStatus = document.getElementById("imageStatus");
  
  outputSection.classList.add('show');
  imageStatus.innerHTML = `<div class="error-message">${message}</div>`;
  // Hide external links on error
  const externalLinks = document.getElementById('externalLinks');
  if (externalLinks) {
    externalLinks.style.display = 'none';
    externalLinks.setAttribute('aria-hidden', 'true');
  }
}

// Helper function to copy prompt to clipboard
function copyPrompt() {
  const promptText = document.getElementById("promptText").textContent;
  if (promptText) {
    navigator.clipboard.writeText(promptText).then(() => {
      alert('Prompt copied to clipboard!');
    }).catch(err => {
      console.error('Failed to copy text:', err);
    });
  }
}