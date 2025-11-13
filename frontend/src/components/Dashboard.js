// src/components/Dashboard.js - main student dashboard showing courses, progress, and AI assistant
import React, { useEffect, useState } from 'react';
import CourseList from './CourseList';
import Chatbot from './Chatbot';
import ProgressTracker from './ProgressTracker';

export default function Dashboard() {
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    // fetch courses from backend
    fetch('http://localhost:5000/api/courses')
      .then(r => r.json())
      .then(setCourses)
      .catch(err => console.error('Failed to load courses', err));
  }, []);

  return (
    <div>
      <div className="header">
        <h2>Dashboard</h2>
        <div>
          <button className="button" onClick={() => { localStorage.removeItem('token'); window.location.href = '/'; }}>Logout</button>
        </div>
      </div>

      <div className="card">
        <h3>Your Courses</h3>
        <CourseList courses={courses} />
      </div>

      <div className="card">
        <h3>Progress Tracker</h3>
        <ProgressTracker />
      </div>

      <div className="card">
        <h3>AI Learning Assistant (placeholder)</h3>
        <Chatbot />
      </div>
    </div>
  );
}
