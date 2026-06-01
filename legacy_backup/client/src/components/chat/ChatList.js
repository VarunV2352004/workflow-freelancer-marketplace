// client/src/components/chat/ChatList.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * ChatList
 * - Shows a small list of recent rooms saved in localStorage
 * - Allows entering a room id manually and opening it
 * - For convenience, you can construct room ids as:
 *   project_<projectId>_client_<clientId>_freelancer_<freelancerId>
 */

const RECENT_ROOMS_KEY = 'recent_chat_rooms';

const ChatList = () => {
  const navigate = useNavigate();
  const [recent, setRecent] = useState(() => {
    try { return JSON.parse(localStorage.getItem(RECENT_ROOMS_KEY)) || []; } catch { return []; }
  });
  const [room, setRoom] = useState('');

  useEffect(() => {
    // no-op
  }, []);

  const openRoom = (roomId) => {
    if (!roomId) return;
    // save to recent (dedupe & keep max 10)
    const next = [roomId, ...recent.filter(r => r !== roomId)].slice(0, 10);
    localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(next));
    setRecent(next);
    navigate(`/chat/${encodeURIComponent(roomId)}`);
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!room.trim()) return;
    openRoom(room.trim());
    setRoom('');
  };

  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <h2 className="text-2xl font-semibold mb-4">Messages</h2>

      <form onSubmit={handleCreate} className="mb-4 flex gap-2">
        <input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Enter room id or paste project room id..." className="flex-1 px-3 py-2 border rounded" />
        <button className="px-4 py-2 bg-blue-600 text-white rounded">Open</button>
      </form>

      <div>
        <h3 className="font-medium mb-2">Recent Rooms</h3>
        {recent.length === 0 && <p className="text-gray-500">No recent rooms. Create or open one above.</p>}
        <ul className="space-y-2">
          {recent.map(r => (
            <li key={r} className="flex justify-between items-center p-3 bg-white rounded shadow-sm">
              <div>
                <div className="font-medium">{r}</div>
                <div className="text-sm text-gray-500">Room ID</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openRoom(r)} className="px-3 py-1 bg-green-600 text-white rounded">Open</button>
                <button onClick={() => {
                  const next = recent.filter(x => x !== r);
                  setRecent(next);
                  localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(next));
                }} className="px-3 py-1 bg-red-100 text-red-700 rounded">Remove</button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default ChatList;
