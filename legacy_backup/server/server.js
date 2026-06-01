// server/server.js
const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

dotenv.config();

const authRoute = require('./routes/auth');
const protectedRoute = require('./routes/protected');
const projectRoute = require('./routes/projects');
const proposalRoute = require('./routes/proposals');
const messageRoute = require('./routes/messages');

const Message = require('./models/Message'); // optional

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || '*',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoute);
app.use('/api/protected', protectedRoute);
app.use('/api/projects', projectRoute);
app.use('/api/proposals', proposalRoute);
app.use('/api/messages', messageRoute);

// health
app.get('/', (req, res) => res.send('API is running...'));

// connect to DB
const MONGO = process.env.MONGO_URL || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/freelancer';
mongoose.connect(MONGO)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// socket handlers
io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('joinRoom', (roomId) => {
    socket.join(roomId);
    socket.to(roomId).emit('userJoined', { userId: socket.id });
  });

  socket.on('sendMessage', async (data, ack) => {
    try {
      const { roomId, senderId, senderUsername, messageText, timestamp } = data;
      if (roomId && senderId && messageText) {
        const msg = new Message({
          roomId,
          senderId,
          senderUsername,
          messageText,
          timestamp: timestamp ? new Date(timestamp) : Date.now()
        });
        const saved = await msg.save();
        const payload = {
          _id: saved._id,
          roomId: saved.roomId,
          senderId: saved.senderId,
          senderUsername: saved.senderUsername,
          messageText: saved.messageText,
          timestamp: saved.timestamp
        };
        io.to(roomId).emit('receiveMessage', payload);
        if (typeof ack === 'function') ack({ success: true, message: payload });
      } else {
        if (typeof ack === 'function') ack({ success: false, error: 'Invalid message payload' });
      }
    } catch (err) {
      console.error('Error saving/sending message:', err);
      if (typeof ack === 'function') ack({ success: false, error: err.message });
    }
  });

  socket.on('leaveRoom', (roomId) => {
    socket.leave(roomId);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', socket.id, reason);
  });

  socket.on('error', (err) => {
    console.error('Socket error:', err);
  });
});

// start server (default 5000)
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
