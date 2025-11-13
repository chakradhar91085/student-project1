const db = require('../db');
const Course = require('../models/Course');
const User = require('../models/User');

async function run() {
  const res = await db.connect();
  if (!res.connected) {
    console.error('Cannot seed database because DB is not connected. Check MONGO_URI and that MongoDB is running.');
    process.exit(1);
  }

  try {
    console.log('Clearing existing courses and users...');
    await Course.deleteMany({});
    await User.deleteMany({});

    console.log('Creating sample courses...');
    const courses = await Course.insertMany([
      {
        title: 'Introduction to Algebra',
        description: 'Basics of algebra: variables, equations and problem solving.',
        lessons: [
          { title: 'Variables and Expressions', content: 'Learn what variables are and how expressions are formed.' },
          { title: 'Solving Simple Equations', content: 'Isolate variables and solve one-step equations.' }
        ]
      },
      {
        title: 'Introduction to Biology',
        description: 'Cell structure, basic genetics, and ecosystems overview.',
        lessons: [
          { title: 'Cells and Organelles', content: 'Explore the building blocks of life.' },
          { title: 'Basics of Genetics', content: 'DNA, genes, and inheritance patterns.' }
        ]
      }
    ]);

    console.log(`Inserted ${courses.length} courses.`);

    console.log('Creating demo user (password: password123)...');
    const demo = new User({ name: 'Demo Student', email: 'demo@example.com', password: 'password123' });
    await demo.save();

    console.log('Seeding complete.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

run();
