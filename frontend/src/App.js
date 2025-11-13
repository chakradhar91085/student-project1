// src/App.js - top-level React component with routes and simple layout
import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import Login from './components/Login';
import Signup from './components/Signup';
import Dashboard from './components/Dashboard';

// Simple helper to get token from localStorage
const getToken = () => localStorage.getItem('token');

export default function App() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const token = getToken();
    if (token) {
      // In a real app we would verify token and fetch user info
      setUser({});
      navigate('/dashboard');
    }
  }, []);

  return (
    <div className="app-root">
      <Routes>
        <Route path="/" element={<Login onLogin={() => setUser({})} />} />
        <Route path="/signup" element={<Signup onSignup={() => setUser({})} />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </div>
  );
}
