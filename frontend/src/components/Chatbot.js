// src/components/Chatbot.js - placeholder AI assistant UI
// For now this component responds with canned replies. Later it can connect to a real AI service.
import React, { useState } from 'react';

const cannedResponses = {
  'what is smart education': 'Smart Education uses technology to personalize learning, improve flexibility, and track progress.',
  'study tips': 'Try active recall, spaced repetition, regular breaks (e.g., Pomodoro), and practice tests.'
};

export default function Chatbot() {
  const [messages, setMessages] = useState([{ from: 'bot', text: 'Hi! Ask me about a topic or type "study tips".' }]);
  const [input, setInput] = useState('');

  const send = e => {
    e.preventDefault();
    if (!input.trim()) return;
    const userMsg = { from: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);

    // naive matching for canned responses
    const key = input.toLowerCase();
    const botText = cannedResponses[key] || "I'm a placeholder assistant. In a full app I could answer questions or explain topics using AI.";
    setTimeout(() => setMessages(prev => [...prev, { from: 'bot', text: botText }]), 400);
    setInput('');
  };

  return (
    <div>
      <div style={{ maxHeight: 200, overflow: 'auto', marginBottom: 8 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ textAlign: m.from === 'bot' ? 'left' : 'right', margin: '6px 0' }}>
            <div style={{ display: 'inline-block', padding: '8px', borderRadius: 6, background: m.from === 'bot' ? '#eee' : '#0078d4', color: m.from === 'bot' ? 'black' : 'white' }}>{m.text}</div>
          </div>
        ))}
      </div>
      <form onSubmit={send}>
        <input className="input" placeholder="Ask a question..." value={input} onChange={e => setInput(e.target.value)} />
        <button className="button" type="submit">Send</button>
      </form>
    </div>
  );
}
