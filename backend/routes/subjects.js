const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');
const { auth, authorize } = require('../middleware/auth');

// Get all subjects
router.get('/', auth, async (req, res) => {
  try {
    const { isActive } = req.query;
    const filter = {};
    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }
    
    const subjects = await Subject.find(filter).sort({ subjectCode: 1 });
    res.json({ success: true, data: subjects });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get subject by code
router.get('/:code', auth, async (req, res) => {
  try {
    const subject = await Subject.findOne({ subjectCode: req.params.code.toUpperCase() });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Môn học không tồn tại' });
    }
    res.json({ success: true, data: subject });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create subject (teacher only)
router.post('/', auth, authorize('teacher'), async (req, res) => {
  try {
    const { subjectCode, subjectName, credits, coefficient, description } = req.body;
    
    // Check if subject already exists
    const existingSubject = await Subject.findOne({ subjectCode: subjectCode.toUpperCase() });
    if (existingSubject) {
      return res.status(400).json({ success: false, message: 'Mã môn học đã tồn tại' });
    }
    
    const subject = await Subject.create({
      subjectCode: subjectCode.toUpperCase(),
      subjectName,
      credits,
      coefficient: coefficient || 1,
      description
    });
    
    res.status(201).json({ success: true, data: subject });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Update subject (teacher only)
router.put('/:code', auth, authorize('teacher'), async (req, res) => {
  try {
    const { subjectName, credits, coefficient, description, isActive } = req.body;
    
    const subject = await Subject.findOneAndUpdate(
      { subjectCode: req.params.code.toUpperCase() },
      { subjectName, credits, coefficient, description, isActive },
      { new: true, runValidators: true }
    );
    
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Môn học không tồn tại' });
    }
    
    res.json({ success: true, data: subject });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Delete subject (teacher only)
router.delete('/:code', auth, authorize('teacher'), async (req, res) => {
  try {
    const subject = await Subject.findOneAndDelete({ subjectCode: req.params.code.toUpperCase() });
    
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Môn học không tồn tại' });
    }
    
    res.json({ success: true, message: 'Xóa môn học thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
