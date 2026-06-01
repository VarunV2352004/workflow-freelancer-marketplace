// server/routes/projects.js
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const verifyToken = require('../middleware/verifyToken');

const Project = require('../models/Project');
const Proposal = require('../models/Proposal');

// GET /api/projects
router.get('/', verifyToken, async (req, res) => {
  try {
    if (req.user && req.user.role === 'client') {
      const projects = await Project.find({ clientId: req.user.id })
        .select('-__v')
        .sort({ createdAt: -1 })
        .lean();
      return res.json({ projects });
    }

    const projects = await Project.find({ status: 'open' })
      .select('-__v')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ projects });
  } catch (err) {
    console.error('GET /projects error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/projects
router.post('/', verifyToken, async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'client') return res.status(403).json({ message: 'Only clients can create projects' });

    const { title, description, budget, skillsRequired = [] } = req.body;
    if (!title || !description || budget == null) return res.status(400).json({ message: 'Missing fields' });

    const project = new Project({
      clientId: req.user.id,
      title,
      description,
      budget,
      skillsRequired
    });

    const saved = await project.save();
    console.log(`Project created by ${req.user.id}: ${saved._id}`);
    res.status(201).json({ project: saved });
  } catch (err) {
    console.error('POST /projects error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/projects/:id
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid project id' });

    const project = await Project.findById(id)
      .populate({
        path: 'proposals',
        model: 'Proposal',
        populate: {
          path: 'freelancerId',
          model: 'User',
          select: 'username email'
        }
      })
      .lean();

    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (req.user.role === 'client' && project.clientId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this project' });
    }

    res.json({ project });
  } catch (err) {
    console.error('GET /projects/:id error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
