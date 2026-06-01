// client/src/components/chat/ChatRoom.js
import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Send } from 'lucide-react';
import { useSocket } from '../../contexts/SocketContext';
import { messages as messagesApi } from '../../utils/api';
import '../../styles/ChatRoom.css';

const ChatRoom = () => {
  const { projectId, roomId: paramRoomId } = useParams();
  const { socket, connected } = useSocket();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const messagesEndRef = useRef(null);

  // decide room id (projectId or paramRoomId)
  const roomId = paramRoomId || projectId || 'global-room';

  // load persisted messages on mount (REST fallback)
  useEffect(() => {
    let mounted = true;
    async function loadHistory() {
      try {
        const res = await messagesApi.getRoomMessages(roomId);
        if (mounted && Array.isArray(res)) {
          setMessages(res);
        }
      } catch (err) {
        console.warn('Could not load room history', err);
      }
    }
    loadHistory();
    return () => { mounted = false; };
  }, [roomId]);

  // socket join + receive
  useEffect(() => {
    if (!socket) return;

    socket.emit('joinRoom', roomId);

    const onReceive = (message) => {
      setMessages(prev => [...prev, message]);
    };
    socket.on('receiveMessage', onReceive);

    return () => {
      socket.emit('leaveRoom', roomId);
      socket.off('receiveMessage', onReceive);
    };
  }, [socket, roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !socket) return;

    const senderId = localStorage.getItem('user_id') || null;
    const senderUsername = localStorage.getItem('username') || 'Anonymous';
    const payload = {
      roomId,
      senderId,
      senderUsername,
      messageText: trimmed,
      timestamp: Date.now()
    };

    // send via socket with ack
    socket.emit('sendMessage', payload, (ack) => {
      if (ack && ack.success && ack.message) {
        // server returned saved message
        setMessages(prev => [...prev, ack.message]);
      } else {
        // fallback: attempt REST send (if socket ack failed)
        console.warn('Socket ack failed, trying REST', ack && ack.error);
        messagesApi.sendMessage({ roomId, messageText: trimmed, senderUsername })
          .then(saved => setMessages(prev => [...prev, saved]))
          .catch(err => console.error('Fallback send failed', err));
      }
    });

    setText('');
  };

  return (
    <div className="chatroom-container">
      <header className="chatroom-header">
        <h2>Chat — Room: {roomId}</h2>
        <div className="chatroom-status">{connected ? 'Connected' : 'Disconnected'}</div>
      </header>

      <div className="chatroom-messages" style={{ minHeight: 300, maxHeight: '60vh', overflowY: 'auto', padding: 12 }}>
        {messages.map((m) => (
          <div key={m._id ? m._id : `${m.timestamp}-${Math.random()}`} className="chat-message">
            <div className="chat-message-meta">
              <strong>{m.senderUsername}</strong>
              <span className="chat-timestamp">{new Date(m.timestamp).toLocaleTimeString()}</span>
            </div>
            <div className="chat-message-text">{m.messageText}</div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form className="chatroom-input" onSubmit={handleSend} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <input
          type="text"
          placeholder="Type a message..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{ flex: 1, padding: '10px 12px', borderRadius: 8, border: '1px solid #ddd' }}
        />
        <button type="submit" disabled={!connected} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 8 }}>
          <Send size={16} /> Send
        </button>
      </form>
    </div>
  );
};

export default ChatRoom;
