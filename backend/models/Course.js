// models/Course.js - Simple course and lessons schema

const mongoose = require('mongoose');

const LessonSchema = new mongoose.Schema({
  title: String,
  content: String // In a real app this could be rich text, markdown, or a reference to video
});

const CourseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  lessons: [LessonSchema]
}, { timestamps: true });

module.exports = mongoose.model('Course', CourseSchema);
