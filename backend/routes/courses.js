// routes/courses.js - Simple course listing and progress endpoints

const express = require('express');
const Course = require('../models/Course');
const auth = require('../middleware/auth');

const router = express.Router();
// GET /api/courses - list all courses (public for this starter)
router.get('/', async (req, res) => {
  try {
    const courses = await Course.find().lean();
    res.json(courses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/courses/seed - quick endpoint to add sample courses (dev only)
router.post('/seed', async (req, res) => {
  try {
    // Simple sample data
    const sample = [
      {
        title: 'Introduction to Smart Learning',
        description: 'Basics of studying with digital tools.',
        lessons: [
          { title: 'What is Smart Education?', content: 'Smart education uses technology to personalize learning.' },
          { title: 'Study tips', content: 'Pomodoro, active recall, spaced repetition.' }
        ]
      },
      {
        title: 'Basic Math Refresher',
        description: 'Short modules to brush up math skills.',
        lessons: [
          { title: 'Algebra basics', content: 'Variables, expressions, equations.' },
          { title: 'Practice problems', content: 'Short problems to solve.' }
        ]
      }
    ];

    await Course.deleteMany({});
    const created = await Course.insertMany(sample);
    res.json({ created });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/courses/progress - mark a lesson complete for the logged in user
// Expects { courseId, lessonId }
router.post('/progress', auth, async (req, res) => {
  try {
    const { courseId, lessonId } = req.body;
    if (!courseId || !lessonId) return res.status(400).json({ message: 'Missing courseId or lessonId' });

    // Find existing progress entry
    const existing = req.user.progress.find(p => p.courseId && p.courseId.toString() === courseId && p.lessonId === lessonId);
    if (existing) {
      existing.completed = true;
    } else {
      req.user.progress.push({ courseId, lessonId, completed: true });
    }

    // req.user here is a Mongoose document loaded by middleware; save and return
    await req.user.save();
    res.json({ message: 'Progress updated', progress: req.user.progress });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/courses/progress - get current user's progress
router.get('/progress', auth, async (req, res) => {
  try {
    res.json({ progress: req.user.progress || [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
