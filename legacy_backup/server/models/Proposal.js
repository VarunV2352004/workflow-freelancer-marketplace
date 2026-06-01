// server/models/Proposal.js
const mongoose = require('mongoose');

const ProposalSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  freelancerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  bidAmount: { type: Number, required: true },
  coverLetter: { type: String, trim: true, maxlength: 5000, default: '' },
  resumeFilePath: { type: String, default: null },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' }
}, { timestamps: true });

module.exports = mongoose.model('Proposal', ProposalSchema);
