// server/models/Project.js
const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 200
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000
    },
    budget: {
      type: Number,
      required: true,
      min: 0
    },
    skillsRequired: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ['open', 'in-progress', 'completed', 'cancelled'],
      default: 'open'
    },
    proposals: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Proposal'
      }
    ],
    assignedFreelancer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    completionDate: { type: Date, default: null },
    clientRating: { type: Number, min: 1, max: 5, default: null },
    clientFeedback: { type: String, trim: true, maxlength: 1000, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', ProjectSchema);
