const mongoose = require('mongoose');
const Grade = require('./models/Grade');
const BlockchainGrade = require('./models/BlockchainGrade');

async function cleanup() {
  try {
    await mongoose.connect('mongodb://localhost:27017/grade_management');
    console.log('Connected to MongoDB');

    // Find grades without components
    const gradesWithoutComponents = await Grade.find({
      $or: [
        { componentScores: { $exists: false } },
        { componentScores: { $size: 0 } },
        { finalExamScore: { $exists: false } },
        { finalExamScore: null }
      ]
    });

    console.log('\nFound', gradesWithoutComponents.length, 'grades without components:');
    for (let g of gradesWithoutComponents) {
      console.log('- Student:', g.studentId, 'Subject:', g.subjectName, 'Score:', g.finalScore);
    }

    // Delete from both collections
    const deletedGrades = await Grade.deleteMany({
      $or: [
        { componentScores: { $exists: false } },
        { componentScores: { $size: 0 } },
        { finalExamScore: { $exists: false } },
        { finalExamScore: null }
      ]
    });

    const deletedCache = await BlockchainGrade.deleteMany({
      $or: [
        { componentScores: { $exists: false } },
        { componentScores: { $size: 0 } },
        { finalExamScore: { $exists: false } },
        { finalExamScore: null }
      ]
    });

    console.log('\n✅ Deleted', deletedGrades.deletedCount, 'grades from database');
    console.log('✅ Deleted', deletedCache.deletedCount, 'grades from cache');
    console.log('\nCleanup completed successfully!');

    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

cleanup();
