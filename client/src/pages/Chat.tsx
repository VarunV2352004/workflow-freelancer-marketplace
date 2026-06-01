import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, MessageCircle, Loader2, Check, CheckCheck, Circle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { io, Socket } from 'socket.io-client';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { BackButton } from '../components/BackButton';

interface Message {
    id: string;
    content: string;
    senderId: string;
    projectId: string;
    sender: {
        profile: {
            firstName: string;
            lastName: string;
        } | null;
        email: string;
    };
    senderRole?: 'CLIENT' | 'FREELANCER' | 'ADMIN';
    createdAt: string;
    isRead?: boolean;
    attachments?: string[];
}

const Chat = () => {
    const { projectId } = useParams<{ projectId: string }>();
    const { user, token } = useAuthStore();
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [socket, setSocket] = useState<Socket | null>(null);
    const [typingUser, setTypingUser] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [otherUserOnline, setOtherUserOnline] = useState(false);
    const [lastSeen, setLastSeen] = useState<Date | null>(null);
    const typingTimeoutRef = useRef<any>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        // Connect to Socket.IO
        const baseUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';

        const newSocket = io(baseUrl, {
            auth: {
                token: token
            }
        });

        setSocket(newSocket);

        return () => {
            newSocket.disconnect();
        };
    }, [token]);

    useEffect(() => {
        if (!projectId) return;

        const fetchMessages = async () => {
            try {
                setIsLoading(true);
                const res = await api.get(`/messages/${projectId}`);
                const fetchedMessages = res.data;
                setMessages(fetchedMessages);

                // Mark as read
                await api.put(`/messages/${projectId}/read`);

                // Estimate other user's online status based on recent messages
                const recentMessages = res.data.filter((msg: Message) => msg.senderId !== user?.id);
                if (recentMessages.length > 0) {
                    const lastMessage = recentMessages[recentMessages.length - 1];
                    const lastMessageTime = new Date(lastMessage.createdAt);
                    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

                    if (lastMessageTime > fiveMinutesAgo) {
                        setOtherUserOnline(true);
                    } else {
                        setOtherUserOnline(false);
                        setLastSeen(lastMessageTime);
                    }
                }
            } catch (error) {
                console.error('Failed to fetch messages', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchMessages();
    }, [projectId, user?.id]);

    // Fetch project details for the title
    const { data: project } = useQuery({
        queryKey: ['project', projectId],
        queryFn: async () => {
            const { data } = await api.get(`/projects/${projectId}`);
            return data;
        },
        enabled: Boolean(projectId),
    });

    useEffect(() => {
        if (!socket || !projectId) return;

        socket.emit('joinProject', projectId);

        socket.on('receiveMessage', (message: Message) => {
            if (message.projectId === projectId) {
                // Trust the isRead status from the backend
                setMessages((prev) => [...prev, message]);

                // If we receive a message that is NOT from us, we should mark it as read
                if (message.senderId !== user?.id) {
                    api.put(`/messages/${projectId}/read`);
                }

                // Update online status when receiving message
                setOtherUserOnline(true);
                setLastSeen(null);
            }
        });

        // Listen for read receipts
        socket.on('messages:read', ({ projectId: readProjectId, userId }) => {
            if (readProjectId === projectId && userId !== user?.id) {
                // Someone else read the messages in this project
                setMessages(prev => prev.map(msg =>
                    msg.senderId === user?.id ? { ...msg, isRead: true } : msg
                ));
            }
        });

        socket.on('userTyping', (typingUserData: any) => {
            if (typingUserData.id !== user?.id) {
                setTypingUser(typingUserData.profile?.firstName || typingUserData.email);
                setOtherUserOnline(true);
                setLastSeen(null);
            }
        });

        socket.on('userStoppedTyping', () => {
            setTypingUser(null);
        });

        return () => {
            socket.off('receiveMessage');
            socket.off('messages:read');
            socket.off('userTyping');
            socket.off('userStoppedTyping');
        };
    }, [socket, projectId, user]);

    const handleTyping = () => {
        if (!socket || !projectId) return;

        socket.emit('typing', { projectId, user });

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        typingTimeoutRef.current = setTimeout(() => {
            socket.emit('stopTyping', { projectId, user });
        }, 2000);
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !projectId) return;

        try {
            await api.post('/messages', {
                projectId,
                content: newMessage
            });

            setNewMessage('');
            socket?.emit('stopTyping', { projectId, user });
        } catch (error) {
            console.error('Failed to send message', error);
        }
    };

    const messageVariants = {
        hidden: { opacity: 0, y: 20, scale: 0.8 },
        visible: { opacity: 1, y: 0, scale: 1 }
    };

    const formatLastSeen = (date: Date) => {
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays === 1) return 'Yesterday';
        return date.toLocaleDateString();
    };

    return (
        <div className="max-w-5xl mx-auto h-[calc(100vh-12rem)] flex flex-col">
            <div className="mb-4">
                <BackButton />
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="card flex-1 flex flex-col overflow-hidden"
            >
                {/* Header */}
                <div className="px-6 py-4 border-b border-border bg-muted/30">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 dark:bg-primary/20 rounded-lg">
                                <MessageCircle className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <h2 className="font-semibold text-foreground">{project?.title || 'Project Chat'}</h2>
                                <div className="flex items-center gap-2 text-sm">
                                    {otherUserOnline ? (
                                        <>
                                            <Circle className="w-2 h-2 fill-green-500 text-green-500" />
                                            <span className="text-green-600 dark:text-green-400">Online</span>
                                        </>
                                    ) : lastSeen ? (
                                        <>
                                            <Circle className="w-2 h-2 fill-muted-foreground text-muted-foreground" />
                                            <span className="text-muted-foreground">
                                                Last seen {formatLastSeen(lastSeen)}
                                            </span>
                                        </>
                                    ) : (
                                        <span className="text-muted-foreground">Real-time messaging</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-muted/10">
                    {isLoading ? (
                        <div className="flex items-center justify-center h-full">
                            <Loader2 className="w-8 h-8 text-primary animate-spin" />
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center">
                            <div className="p-4 bg-muted rounded-full mb-4">
                                <MessageCircle className="w-12 h-12 text-muted-foreground" />
                            </div>
                            <p className="text-muted-foreground text-lg">No messages yet</p>
                            <p className="text-muted-foreground text-sm mt-1">Start the conversation!</p>
                        </div>
                    ) : (
                        <AnimatePresence>
                            {messages.map((msg, index) => {
                                const isMe = msg.senderId === user?.id || (!!msg.senderRole && !!user?.role && msg.senderRole === user.role);
                                return (
                                    <motion.div
                                        key={msg.id}
                                        variants={messageVariants}
                                        initial="hidden"
                                        animate="visible"
                                        transition={{ delay: index * 0.05 }}
                                        className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                                    >
                                        <div className={`max-w-[70%] ${isMe ? 'order-1' : 'order-2'}`}>
                                            <div
                                                className={`px-4 py-3 rounded-2xl shadow-sm ${isMe
                                                    ? 'bg-primary text-primary-foreground rounded-br-sm'
                                                    : 'bg-card border border-border text-foreground rounded-bl-sm'
                                                    }`}
                                            >
                                                {!isMe && (
                                                    <p className="text-xs font-semibold mb-1 opacity-70">
                                                        {msg.sender.profile?.firstName || msg.sender.email}
                                                    </p>
                                                )}
                                                <p className="text-sm leading-relaxed break-words">{msg.content}</p>

                                                {/* Attachments */}
                                                {msg.attachments && msg.attachments.length > 0 && (
                                                    <div className="mt-2 space-y-1">
                                                        {msg.attachments.map((url, i) => (
                                                            <a
                                                                key={i}
                                                                href={url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="flex items-center gap-2 text-xs underline opacity-90 hover:opacity-100"
                                                            >
                                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                                                                Attachment {i + 1}
                                                            </a>
                                                        ))}
                                                    </div>
                                                )}

                                                <div className="flex items-center justify-between mt-1.5 gap-2">
                                                    <p
                                                        className={`text-xs ${isMe ? 'text-primary-foreground/70' : 'text-muted-foreground'
                                                            }`}
                                                    >
                                                        {new Date(msg.createdAt).toLocaleTimeString('en-US', {
                                                            hour: 'numeric',
                                                            minute: '2-digit',
                                                            hour12: true
                                                        })}
                                                    </p>
                                                    {isMe && (
                                                        <div className="flex items-center">
                                                            {msg.isRead ? (
                                                                <CheckCheck className="w-4 h-4 text-blue-400 dark:text-blue-300" />
                                                            ) : (
                                                                <Check className="w-4 h-4 text-gray-400 dark:text-gray-300" />
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    )}

                    {/* Typing Indicator */}
                    <AnimatePresence>
                        {typingUser && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                className="flex justify-start"
                            >
                                <div className="bg-card border border-border px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm">
                                    <div className="flex items-center gap-2">
                                        <div className="flex gap-1">
                                            <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                            <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                            <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                                        </div>
                                        <span className="text-xs text-muted-foreground">{typingUser} is typing</span>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-border bg-card">
                    <form onSubmit={handleSendMessage} className="flex gap-3">
                        <Input
                            value={newMessage}
                            onChange={(e) => {
                                setNewMessage(e.target.value);
                                handleTyping();
                            }}
                            placeholder="Type a message..."
                            className="flex-1"
                            autoComplete="off"
                        />
                        <Button
                            type="submit"
                            disabled={!newMessage.trim()}
                            className="btn-primary flex items-center gap-2"
                        >
                            <Send className="w-4 h-4" />
                            Send
                        </Button>
                    </form>
                </div>
            </motion.div>
        </div>
    );
};

export default Chat;
