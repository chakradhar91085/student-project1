// src/components/CourseList.js - displays list of courses and lessons
import React from 'react';

export default function CourseList({ courses = [] }) {
  return (
    <div>
      {courses.length === 0 && <div>No courses yet. Ask the instructor to seed sample courses using the backend seed endpoint.</div>}
      {courses.map(c => (
        <div key={c._id} style={{ marginBottom: 10 }} className="card">
          <h4>{c.title}</h4>
          <div>{c.description}</div>
          <ul>
            {(c.lessons || []).map((l, idx) => (
              <li key={idx}>{l.title}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
