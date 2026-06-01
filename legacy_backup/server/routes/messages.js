// server/routes/messages.js
const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const Message = require('../models/Message');

// send message (persist)
router.post('/', verifyToken, async (req, res) => {
  try {
    const { roomId, recipientId, messageText, senderUsername } = req.body;
    if (!roomId || !messageText) return res.status(400).json({ message: 'Missing fields' });

    const msg = new Message({
      roomId,
      senderId: req.user.id,
      senderUsername: senderUsername || req.user.username || 'Unknown',
      messageText
    });
    const saved = await msg.save();
    res.status(201).json(saved);
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// get messages for a room
router.get('/room/:roomId', verifyToken, async (req, res) => {
  try {
    const { roomId } = req.params;
    const messages = await Message.find({ roomId }).sort('createdAt');
    res.json(messages);
  } catch (err) {
    console.error('Get room messages error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
