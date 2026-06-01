// client/src/contexts/SocketContext.js
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const token = localStorage.getItem('auth_token') || null;
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  // create socket instance once
  const socketInstance = useMemo(() => {
    if (typeof window === 'undefined') return null;
    if (window.__GLOBAL_SOCKET__) return window.__GLOBAL_SOCKET__;

    const opts = { transports: ['websocket', 'polling'] };
    if (token) opts.auth = { token: `Bearer ${token}` }; // server can inspect handshake.auth

    try {
      const inst = io(SOCKET_URL, opts);
      window.__GLOBAL_SOCKET__ = inst;
      return inst;
    } catch (e) {
      console.error('Socket init failed', e);
      return null;
    }
  }, [token]);

  useEffect(() => {
    if (!socketInstance) return;
    setSocket(socketInstance);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    socketInstance.on('connect', onConnect);
    socketInstance.on('disconnect', onDisconnect);
    socketInstance.on('connect_error', (err) => {
      console.warn('Socket connect_error', err);
    });

    return () => {
      socketInstance.off('connect', onConnect);
      socketInstance.off('disconnect', onDisconnect);
      socketInstance.off('connect_error');
      // don't disconnect global socket on unmount (reuse across navigation)
    };
  }, [socketInstance]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside a SocketProvider');
  return ctx;
};
