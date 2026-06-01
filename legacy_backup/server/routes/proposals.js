// server/routes/proposals.js
const express = require('express');
const router = express.Router();
const Proposal = require('../models/Proposal');
const Project = require('../models/Project');
const verifyToken = require('../middleware/verifyToken');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const sanitizeFilename = (name) =>
  String(name || '').replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_\-\.]/g, '').slice(0, 40);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path.basename(file.originalname, ext);
    const safeBase = sanitizeFilename(base) || 'resume';
    const filename = `${safeBase}-${Date.now()}${ext}`;
    cb(null, filename);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = /\.(pdf|doc|docx)$/i;
  const extOk = allowed.test(file.originalname);
  const mimeOk = /pdf|msword|officedocument.wordprocessingml/.test(file.mimetype);
  if (extOk && mimeOk) return cb(null, true);
  cb(new Error('Only PDF, DOC or DOCX files are allowed'));
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter
});

function safeUnlink(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (e) {
    console.warn('Failed to unlink file:', filePath, e.message);
  }
}

// submit proposal
router.post('/', verifyToken, upload.single('resume'), async (req, res) => {
  try {
    if (req.user.role !== 'freelancer') {
      safeUnlink(req.file && req.file.path);
      return res.status(403).json({ message: 'Only freelancers can submit proposals' });
    }

    const { projectId, bidAmount } = req.body;
    const resumeFilePath = req.file ? `/uploads/${req.file.filename}` : null;

    if (!projectId || !bidAmount || !resumeFilePath) {
      safeUnlink(req.file && req.file.path);
      return res.status(400).json({ message: 'Missing fields or resume' });
    }
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      safeUnlink(req.file && req.file.path);
      return res.status(400).json({ message: 'Invalid project id' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      safeUnlink(req.file && req.file.path);
      return res.status(404).json({ message: 'Project not found' });
    }
    if (project.status !== 'open') {
      safeUnlink(req.file && req.file.path);
      return res.status(400).json({ message: 'Project not open' });
    }

    const exists = await Proposal.findOne({ projectId, freelancerId: req.user.id });
    if (exists) {
      safeUnlink(req.file && req.file.path);
      return res.status(409).json({ message: 'You already submitted a proposal for this project' });
    }

    const proposal = new Proposal({
      projectId,
      freelancerId: req.user.id,
      bidAmount: parseFloat(bidAmount),
      resumeFilePath
    });

    const saved = await proposal.save();
    project.proposals = project.proposals || [];
    project.proposals.push(saved._id);
    await project.save();

    res.status(201).json({ message: 'Proposal submitted', proposal: saved });
  } catch (err) {
    console.error('Submit proposal error:', err);
    safeUnlink(req.file && req.file.path);
    if (err instanceof multer.MulterError) return res.status(400).json({ message: err.message });
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// get project + proposals (client or freelancer view)
router.get('/project/:projectId', verifyToken, async (req, res) => {
  try {
    const { projectId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({ message: 'Invalid project id' });
    }

    const project = await Project.findById(projectId)
      .populate({
        path: 'proposals',
        populate: { path: 'freelancerId', select: 'username email name' },
        options: { sort: { createdAt: -1 } }
      })
      .lean();

    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (req.user.role === 'client') {
      if (project.clientId.toString() !== req.user.id) return res.status(403).json({ message: 'Not authorized' });
      return res.json({ project, proposals: project.proposals || [] });
    }

    if (req.user.role === 'freelancer') {
      const myProposals = (project.proposals || []).filter(
        (p) => p.freelancerId && String(p.freelancerId._id || p.freelancerId).toString() === req.user.id
      );
      return res.json({ project: { ...project, proposals: myProposals }, proposals: myProposals });
    }

    return res.status(403).json({ message: 'Not authorized' });
  } catch (err) {
    console.error('Get project proposals error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update proposal status and get proposals/me below (unchanged)
router.put('/:id/status', verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    const { action } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid proposal id' });
    if (!['accept', 'reject'].includes(action)) return res.status(400).json({ message: 'Invalid action' });

    const proposal = await Proposal.findById(id).populate('projectId');
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });

    const project = proposal.projectId;
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (req.user.role !== 'client' || project.clientId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (action === 'accept') {
      if (project.status !== 'open') return res.status(400).json({ message: 'Project not open' });

      proposal.status = 'accepted';
      await proposal.save();

      project.status = 'in-progress';
      project.assignedFreelancer = proposal.freelancerId;
      await project.save();

      await Proposal.updateMany(
        { projectId: project._id, _id: { $ne: proposal._id }, status: 'pending' },
        { $set: { status: 'rejected' } }
      );

      return res.json({ message: 'Proposal accepted', proposal, project });
    } else {
      if (proposal.status !== 'pending') return res.status(400).json({ message: 'Proposal not pending' });
      proposal.status = 'rejected';
      await proposal.save();
      return res.json({ message: 'Proposal rejected', proposal });
    }
  } catch (err) {
    console.error('Update proposal status error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get('/me', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'freelancer') return res.status(403).json({ message: 'Only freelancers can view their proposals' });
    const proposals = await Proposal.find({ freelancerId: req.user.id }).populate('projectId', 'title budget status');
    res.json(proposals);
  } catch (err) {
    console.error('Get my proposals error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
