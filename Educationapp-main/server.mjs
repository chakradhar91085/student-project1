// server.mjs
import express from 'express';
import fetch from 'node-fetch';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// API Configuration
// This application supports multiple AI providers:
// - Gemini API (https://makersuite.google.com/app/apikey)
// - Grok API (https://grok.x.ai/)
// The API provider and key will be passed directly in the request headers

app.post('/explain', async (req, res) => {
  console.log('Received request to /explain endpoint');
  const question = req.body.question;
  if (!question) {
    console.log('No question provided');
    return res.status(400).json({ error: 'No question provided' });
  }

  const prompt = `You are a helpful teaching assistant. For the following question, always start your answer with 'Definition:', then give a direct, textbook-style definition, followed by a step-by-step explanation, and finally a real-world example. Do NOT just give a breakdown, list, or formula—give a full answer as if teaching a beginner.\n\nQuestion: ${question}`;
  console.log('Processing question:', question);
  try {
    // Check which API provider to use
    const apiProvider = req.headers['x-api-provider'] || 'gemini';
    console.log('Using API provider:', apiProvider);
    // Check if API key is provided in the request headers
    const apiKey = req.headers['x-api-key'];
    if (!apiKey) {
      console.log('Warning: No API key provided in request headers');
      return res.status(400).json({ 
        error: 'API key not provided',
        message: 'Please provide your API key in the X-API-Key header' 
      });
    }
    let apiUrl, headers, body;
    // Only Gemini is supported
    apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
    headers = { 
      'Content-Type': 'application/json',
      'X-goog-api-key': apiKey  // Gemini API expects the key in this header
    };
    body = JSON.stringify({ 
      contents: [{
        parts: [{
          text: prompt
        }]
      }],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 1024,
      },
    });
    console.log('API URL:', apiUrl);
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: headers,
      body: body
    });
    console.log('Response status:', response.status);
    let rawText = await response.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch (e) {
      console.error('API response is not valid JSON:', rawText);
      return res.status(502).json({
        error: 'API response is not valid JSON',
        details: rawText
      });
    }
    if (!response.ok) {
      console.error(`${apiProvider} API error:`, JSON.stringify(data, null, 2));
      return res.status(response.status).json({
        error: `API request failed with status ${response.status}`,
        details: data
      });
    }
    console.log(`${apiProvider} API response:`, JSON.stringify(data, null, 2));
    let explanation = '';
    if (!data.candidates || !data.candidates[0]?.content?.parts) {
      console.error('Unexpected response format:', data);
      return res.status(500).json({
        error: 'Unexpected response format from API',
        response: data
      });
    }
    // Log Gemini raw response for debugging
    console.log('Gemini raw response:', JSON.stringify(data, null, 2));
    explanation = data.candidates[0].content.parts
      .map(part => part.text)
      .filter(Boolean)
      .join('\n');
    console.log('Extracted explanation:', explanation);
    // --- Stronger fallback logic for Gemini only ---
    function isGenericOrIncomplete(ans) {
      if (!ans) return true;
      const text = ans.toLowerCase();
      return (
        ans.length < 60 ||
        !text.includes('definition') ||
        text.startsWith("here's") ||
        text.includes('imagine') ||
        text.includes('here is a breakdown') ||
        text.includes('here is how it works') ||
        text.includes('step-by-step') ||
        text.match(/^here('|'’|’)s|^this is|^let's|^in summary|^the concept of/i)
      );
    }
    let retryCount = 0;
    let maxRetries = 3;
    let lastRawData = data;
    // Prompts for retrying
    const retryPrompts = [
      `You are a helpful teaching assistant. ALWAYS start your answer with 'Definition:' and give a direct, textbook-style definition, then a step-by-step explanation, and a real-world example. Do NOT give just a breakdown, list, or formula. Give a full, detailed answer as if teaching a beginner.\n\nQuestion: ${question}`,
      `Explain in detail: ${question}`,
      `Provide a detailed educational explanation for students: ${question}`
    ];
    while (isGenericOrIncomplete(explanation) && retryCount < maxRetries) {
      const retryPrompt = retryPrompts[retryCount] || retryPrompts[retryPrompts.length-1];
      retryCount++;
      console.log(`Attempt ${retryCount}: Retrying with prompt:`, retryPrompt);
      body = JSON.stringify({
        contents: [{ parts: [{ text: retryPrompt }] }],
        generationConfig: { temperature: 0.7, topK: 40, topP: 0.95, maxOutputTokens: 1024 }
      });
      const retryResponse = await fetch(apiUrl, { method: 'POST', headers, body });
      const retryData = await retryResponse.json();
      lastRawData = retryData;
      explanation = retryData.candidates && retryData.candidates[0]?.content?.parts
        .map(part => part.text)
        .filter(Boolean)
        .join('\n') || explanation;
    }
    if (isGenericOrIncomplete(explanation)) {
      return res.status(200).json({ 
        explanation: 'Sorry, the AI did not provide a full answer. Please try rephrasing your question or try again later.',
        raw: lastRawData,
        geminiDebug: JSON.stringify(lastRawData, null, 2)
      });
    }
    res.json({ explanation });
  } catch (err) {
    console.error('Server error:', err);
    res.status(500).json({ 
      error: 'Internal server error',
      message: err.message 
    });
  }
});

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Start the server

// Visual Aid Generator Route
app.post('/visual-aid', async (req, res) => {
  console.log('Received request to /visual-aid endpoint');
  const apiKey = req.headers['x-api-key'];
  const { content, grade, language, visualType } = req.body;
  
  if (!apiKey) {
    return res.status(400).json({ error: 'API key not provided' });
  }
  if (!content) {
    return res.status(400).json({ error: 'Content (topic or paragraph) is required' });
  }

  console.log('Processing visual aid request:', { content: content.substring(0, 100) + '...', grade, language, visualType });

  // Create specialized prompt based on visual type
  let visualTypeInstruction = '';
  switch (visualType) {
    case 'mindmap':
      visualTypeInstruction = 'Create a mind map or concept map showing the main concept in the center with branches for related subtopics, connections, and relationships.';
      break;
    case 'flowchart':
      visualTypeInstruction = 'Create a flowchart or process diagram showing step-by-step progression, decision points, and sequential flow with arrows.';
      break;
    case 'infographic':
      visualTypeInstruction = 'Create an infographic with icons, statistics, bullet points, and visual elements arranged in an engaging layout.';
      break;
    default: // diagram
      visualTypeInstruction = 'Create a clear diagram or illustration with labeled parts, arrows showing relationships, and visual representations of the concepts.';
  }

  const prompt = `You are an AI teaching assistant that creates concise visual aids for Indian school students.

Content to visualize: "${content}"
Grade level: ${grade || 'not specified'}
Language: ${language || 'English'}
Visual type: ${visualType}

Task: ${visualTypeInstruction}

IMPORTANT: Keep the image prompt under 750 characters total. Be very concise and focused.

Please provide exactly two outputs separated by the token [SEPARATOR]:

1) IMAGE_PROMPT: A very concise prompt for text-to-image AI (MAX 750 characters). Include only the most essential:
   - Core visual elements and layout
   - Key colors and labels
   - Important arrows/connections
   - Age-appropriate style for ${grade || 'school students'}
   - Cultural context for Indian classrooms

2) EXPLANATION: A brief 2-3 sentence explanation of how this visual helps students.

Format your response exactly as:
IMAGE_PROMPT: [very concise prompt here - max 750 characters]
[SEPARATOR]
EXPLANATION: [2-3 sentences here]`;

  try {
    const apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
    const headers = {
      'Content-Type': 'application/json',
      'X-goog-api-key': apiKey
    };
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.8,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 1024
      }
    });

    const response = await fetch(apiUrl, { method: 'POST', headers, body });
    let rawText = await response.text();
    let data;
    
    try {
      data = JSON.parse(rawText);
    } catch (e) {
      console.error('API response is not valid JSON:', rawText);
      return res.status(502).json({
        error: 'API response is not valid JSON',
        details: rawText
      });
    }

    if (!response.ok) {
      return res.status(response.status).json({ error: 'API request failed', details: data });
    }

    if (!data.candidates || !data.candidates[0]?.content?.parts) {
      return res.status(500).json({ error: 'Unexpected response format from Gemini', response: data });
    }

    const fullResponse = data.candidates[0].content.parts.map(part => part.text).filter(Boolean).join('\n');
    console.log('Raw Gemini response for visual aid:', fullResponse);

    // Parse the response
    let imagePrompt = '';
    let explanation = '';

    // Try to parse using [SEPARATOR] token
    if (fullResponse.includes('[SEPARATOR]')) {
      const parts = fullResponse.split('[SEPARATOR]');
      const beforeSep = parts[0].trim();
      const afterSep = parts[1].trim();

      // Extract IMAGE_PROMPT
      const imgMatch = beforeSep.match(/IMAGE_PROMPT:\s*([\s\S]*)/i);
      imagePrompt = imgMatch ? imgMatch[1].trim() : beforeSep.trim();

      // Extract EXPLANATION
      const expMatch = afterSep.match(/EXPLANATION:\s*([\s\S]*)/i);
      explanation = expMatch ? expMatch[1].trim() : afterSep.trim();
    } else {
      // Fallback parsing - look for the patterns anywhere in the response
      const imgMatch = fullResponse.match(/IMAGE_PROMPT:\s*(.*?)(?=EXPLANATION:|$)/is);
      const expMatch = fullResponse.match(/EXPLANATION:\s*([\s\S]*)/i);
      
      if (imgMatch) {
        imagePrompt = imgMatch[1].trim();
      }
      if (expMatch) {
        explanation = expMatch[1].trim();
      }
      
      // If still no matches, split by lines and take first as prompt, rest as explanation
      if (!imagePrompt && !explanation) {
        const lines = fullResponse.split('\n').map(l => l.trim()).filter(Boolean);
        imagePrompt = lines[0] || 'Unable to generate image prompt';
        explanation = lines.slice(1).join(' ') || 'This visual aid will help students understand the concept better.';
      }
    }

    // Validate and truncate image prompt to 750 characters
    if (imagePrompt) {
      const charCount = imagePrompt.trim().length;
      if (charCount > 750) {
        console.log(`Image prompt too long (${charCount} characters), truncating to 750 characters`);
        imagePrompt = imagePrompt.trim().substring(0, 747) + '...';
      }
      console.log(`Final image prompt: ${imagePrompt.trim().length} characters`);
    }

    console.log('Parsed image prompt:', imagePrompt);
    console.log('Parsed explanation:', explanation);

    // Return the validated prompt and explanation
    res.json({ 
      imagePrompt: imagePrompt || 'Unable to generate image prompt',
      explanation: explanation || 'This visual aid will help students understand the concept better.',
      charCount: imagePrompt ? imagePrompt.trim().length : 0,
      raw: data 
    });

  } catch (err) {
    console.error('Server error in visual-aid endpoint:', err);
    res.status(500).json({ 
      error: 'Server error', 
      message: err.message 
    });
  }
});

// Quiz Generation Route
app.post('/generate-quiz', async (req, res) => {
  console.log('Received request to /generate-quiz endpoint');
  const apiKey = req.headers['x-api-key'];
  const { topic, numQuestions, grade } = req.body;
  
  if (!apiKey) {
    return res.status(400).json({ error: 'API key not provided' });
  }
  if (!topic || !numQuestions) {
    return res.status(400).json({ error: 'Topic and number of questions required' });
  }

  console.log('Generating quiz:', { topic, numQuestions, grade });

  const prompt = `Generate ${numQuestions} multiple choice questions for a quiz on "${topic}" suitable for ${grade || 'students'}.

For each question, provide:
1. A clear, specific question
2. Four answer options (A, B, C, D)
3. The correct answer (0=A, 1=B, 2=C, 3=D)
4. A brief explanation for why the correct answer is right

Format your response as valid JSON:
{
  "questions": [
    {
      "question": "Question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Brief explanation here"
    }
  ]
}

Make sure the JSON is properly formatted and contains exactly ${numQuestions} questions.`;

  try {
    const apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
    const headers = {
      'Content-Type': 'application/json',
      'X-goog-api-key': apiKey
    };
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048
      }
    });

    const response = await fetch(apiUrl, { method: 'POST', headers, body });
    let rawText = await response.text();
    let data;
    
    try {
      data = JSON.parse(rawText);
    } catch (e) {
      console.error('API response is not valid JSON:', rawText);
      return res.status(502).json({
        error: 'API response is not valid JSON',
        details: rawText
      });
    }

    if (!response.ok) {
      return res.status(response.status).json({ error: 'API request failed', details: data });
    }

    if (!data.candidates || !data.candidates[0]?.content?.parts) {
      return res.status(500).json({ error: 'Unexpected response format from Gemini', response: data });
    }

    const quizContent = data.candidates[0].content.parts.map(part => part.text).filter(Boolean).join('\n');
    console.log('Raw quiz content:', quizContent);

    // Try to parse the JSON from the response
    let quizData;
    try {
      // Look for JSON content in the response
      const jsonMatch = quizContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        quizData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.error('Failed to parse quiz JSON:', parseError);
      return res.status(500).json({ 
        error: 'Failed to parse quiz data', 
        details: quizContent,
        parseError: parseError.message 
      });
    }

    // Validate quiz structure
    if (!quizData.questions || !Array.isArray(quizData.questions)) {
      return res.status(500).json({ error: 'Invalid quiz format - no questions array' });
    }

    // Validate each question
    for (let i = 0; i < quizData.questions.length; i++) {
      const q = quizData.questions[i];
      if (!q.question || !q.options || !Array.isArray(q.options) || q.options.length !== 4) {
        return res.status(500).json({ error: `Invalid question format at index ${i}` });
      }
      if (typeof q.correctAnswer !== 'number' || q.correctAnswer < 0 || q.correctAnswer > 3) {
        return res.status(500).json({ error: `Invalid correct answer at index ${i}` });
      }
    }

    console.log(`Generated ${quizData.questions.length} questions successfully`);
    res.json(quizData);

  } catch (err) {
    console.error('Server error in generate-quiz:', err);
    res.status(500).json({ error: 'Server error', message: err.message });
  }
});

// Quiz Submission and Evaluation Route
app.post('/submit-quiz', async (req, res) => {
  console.log('Received request to /submit-quiz endpoint');
  const apiKey = req.headers['x-api-key'];
  const { questions, userAnswers } = req.body;
  
  if (!apiKey) {
    return res.status(400).json({ error: 'API key not provided' });
  }
  if (!questions || !userAnswers) {
    return res.status(400).json({ error: 'Questions and user answers required' });
  }

  console.log('Evaluating quiz with', questions.length, 'questions');

  try {
    // Calculate basic results
    let correct = 0;
    let incorrect = 0;
    const feedback = [];

    questions.forEach((question, index) => {
      const userAnswer = userAnswers[index];
      const isCorrect = userAnswer === question.correctAnswer;
      
      if (isCorrect) {
        correct++;
      } else {
        incorrect++;
      }

      feedback.push({
        question: question.question,
        userAnswer: question.options[userAnswer] || 'No answer',
        correctAnswer: question.options[question.correctAnswer],
        explanation: question.explanation,
        correct: isCorrect
      });
    });

    const results = {
      total: questions.length,
      correct: correct,
      incorrect: incorrect,
      percentage: Math.round((correct / questions.length) * 100),
      feedback: feedback
    };

    console.log('Quiz results calculated:', { correct, incorrect, total: questions.length });
    res.json({ results });

  } catch (err) {
    console.error('Server error in submit-quiz:', err);
    res.status(500).json({ error: 'Server error', message: err.message });
  }
});

// Worksheet Generator Route
app.post('/worksheet', async (req, res) => {
  const apiKey = req.headers['x-api-key'];
  const { topic, numQuestions } = req.body;
  if (!apiKey) {
    return res.status(400).json({ error: 'API key not provided' });
  }
  if (!topic || !numQuestions) {
    return res.status(400).json({ error: 'Topic and number of questions required' });
  }
  const prompt = `Generate ${numQuestions} multiple choice questions (MCQs) on the topic '${topic}'. For each question, provide:
1. The question (start with Q1., Q2., etc.)
2. Four options labeled A), B), C), D)
3. The correct answer (e.g., Answer: B)
4. A brief explanation for the answer
Format:
Q1. ...\nA) ...\nB) ...\nC) ...\nD) ...\nAnswer: ...\nExplanation: ...\n\nRepeat for all questions.`;
  try {
    const apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
    const headers = {
      'Content-Type': 'application/json',
      'X-goog-api-key': apiKey
    };
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048
      }
    });
    const response = await fetch(apiUrl, { method: 'POST', headers, body });
    let rawText = await response.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch (e) {
      console.error('API response is not valid JSON:', rawText);
      return res.status(502).json({
        error: 'API response is not valid JSON',
        details: rawText
      });
    }
    if (!response.ok) {
      return res.status(response.status).json({ error: 'API request failed', details: data });
    }
    if (!data.candidates || !data.candidates[0]?.content?.parts) {
      return res.status(500).json({ error: 'Unexpected response format from Gemini', response: data });
    }
    const worksheet = data.candidates[0].content.parts.map(part => part.text).filter(Boolean).join('\n');
    res.json({ worksheet });
  } catch (err) {
    res.status(500).json({ error: 'Server error', message: err.message });
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
  console.log('Press Ctrl+C to stop the server');
});