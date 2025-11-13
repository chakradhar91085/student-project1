// src/components/ProgressTracker.js - view and mark lessons complete
import React, { useEffect, useState } from 'react';

export default function ProgressTracker() {
  const [progress, setProgress] = useState([]);
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) return;
    fetch('http://localhost:5000/api/courses/progress', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => setProgress(data.progress || []))
      .catch(err => console.error(err));
  }, [token]);

  // For the starter, provide a form to mark a lesson complete by entering courseId and lessonId
  const [courseId, setCourseId] = useState('');
  const [lessonId, setLessonId] = useState('');

  const markComplete = async e => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/courses/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ courseId, lessonId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed');
      setProgress(data.progress);
      setCourseId(''); setLessonId('');
    } catch (err) {
      console.error(err);
      alert('Failed to mark progress: ' + err.message);
    }
  };

  return (
    <div>
      <div>Completed items: {progress.filter(p => p.completed).length}</div>
      <form onSubmit={markComplete} style={{ marginTop: 8 }}>
        <input className="input" placeholder="courseId" value={courseId} onChange={e => setCourseId(e.target.value)} />
        <input className="input" placeholder="lessonId" value={lessonId} onChange={e => setLessonId(e.target.value)} />
        <button className="button" type="submit">Mark complete</button>
      </form>

      <ul>
        {progress.map((p, idx) => (
          <li key={idx}>{p.courseId} / {p.lessonId} — {p.completed ? '✓' : '✗'}</li>
        ))}
      </ul>
    </div>
  );
}
