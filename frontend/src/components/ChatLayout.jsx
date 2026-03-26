import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

const ChatLayout = () => {
  const { currentUser, logout } = useAuth();
  const [channels, setChannels] = useState([]);
  const [users, setUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [activeUser, setActiveUser] = useState(null);
  const [inputMessage, setInputMessage] = useState('');
  
  // Modals / forms state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  
  const [editingChannel, setEditingChannel] = useState(null);
  const [editChannelName, setEditChannelName] = useState('');

  const socketRef = useRef();
  const messagesEndRef = useRef(null);
  const activeChatRef = useRef({ type: null, id: null });

  useEffect(() => {
    socketRef.current = io('http://localhost:5000', {
      withCredentials: true
    });

    socketRef.current.on('online_users', (users) => {
      setOnlineUsers(users);
    });

    fetchData();

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [currentUser]);

  const fetchData = async () => {
    try {
      const [channelsRes, usersRes] = await Promise.all([
        axios.get('/channels'),
        axios.get('/users')
      ]);
      setChannels(channelsRes.data);
      setUsers(usersRes.data.filter(u => u.id !== currentUser.id));
      
      if (channelsRes.data.length > 0 && !activeChatRef.current.id) {
        handleSelectChannel(channelsRes.data[0]);
      }
    } catch (err) {
      console.error('Failed to fetch data', err);
    }
  };

  useEffect(() => {
    if (!socketRef.current) return;

    const handleRecv = (msg) => {
      if (activeChatRef.current.type === 'channel' && msg.channelId === activeChatRef.current.id) {
        setMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, msg]);
      } else if (activeChatRef.current.type === 'user' && 
                (msg.senderId === activeChatRef.current.id || msg.receiverId === activeChatRef.current.id)) {
        setMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, msg]);
      }
    };
    
    socketRef.current.on('receive_message', handleRecv);
    socketRef.current.on(`receive_message_${currentUser.id}`, handleRecv);
    
    return () => {
      socketRef.current.off('receive_message', handleRecv);
      socketRef.current.off(`receive_message_${currentUser.id}`, handleRecv);
    };
  }, [currentUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSelectChannel = (channel) => {
    if (activeChatRef.current.type === 'channel' && activeChatRef.current.id === channel.id) return;
    
    if (activeChatRef.current.type === 'channel' && activeChatRef.current.id) {
      socketRef.current.emit('leave_channel', activeChatRef.current.id);
    }
    
    setActiveChannel(channel);
    setActiveUser(null);
    activeChatRef.current = { type: 'channel', id: channel.id };
    
    socketRef.current.emit('join_channel', channel.id);
    loadMessages(channel.id, null);
  };

  const handleSelectUser = (user) => {
    if (activeChatRef.current.type === 'user' && activeChatRef.current.id === user.id) return;
    
    if (activeChatRef.current.type === 'channel' && activeChatRef.current.id) {
      socketRef.current.emit('leave_channel', activeChatRef.current.id);
    }
    
    setActiveUser(user);
    setActiveChannel(null);
    activeChatRef.current = { type: 'user', id: user.id };
    
    loadMessages(null, user.id);
  };

  const loadMessages = async (channelId, receiverId) => {
    try {
      const params = channelId ? { channelId } : { receiverId };
      const res = await axios.get('/messages', { params });
      setMessages(res.data);
      scrollToBottom();
    } catch (err) {
      console.error('Failed to load messages', err);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;
    
    const payload = {
      content: inputMessage,
      channelId: activeChannel ? activeChannel.id : null,
      receiverId: activeUser ? activeUser.id : null
    };

    setInputMessage('');
    
    try {
      const res = await axios.post('/messages', payload);
      // Optimistic update without refresh
      setMessages(prev => prev.some(m => m.id === res.data.id) ? prev : [...prev, res.data]);
    } catch (err) {
      console.error('Send failed', err);
    }
  };

  const handleCreateChannel = async (e) => {
    e.preventDefault();
    if(!newChannelName.trim()) return;
    try {
      const res = await axios.post('/channels', { name: newChannelName, type: 'public' });
      setChannels([...channels, res.data]);
      setShowCreateModal(false);
      setNewChannelName('');
      handleSelectChannel(res.data);
    } catch(err) {
      console.error(err);
    }
  };

  const handleUpdateChannel = async (e) => {
    e.preventDefault();
    if(!editChannelName.trim() || !editingChannel) return;
    try {
      const res = await axios.put(`/channels/${editingChannel.id}`, { name: editChannelName });
      setChannels(channels.map(c => c.id === editingChannel.id ? res.data : c));
      if(activeChannel?.id === editingChannel.id) setActiveChannel(res.data);
      setEditingChannel(null);
      setEditChannelName('');
    } catch(err) {
      console.error(err);
    }
  };

  const handleDeleteChannel = async (channelId) => {
    if(!window.confirm('Are you sure you want to delete this channel?')) return;
    try {
      await axios.delete(`/channels/${channelId}`);
      setChannels(channels.filter(c => c.id !== channelId));
      if(activeChannel?.id === channelId) {
        setActiveChannel(null);
        activeChatRef.current = { type: null, id: null };
        setMessages([]);
      }
    } catch(err) {
      console.error(err);
    }
  };

  const handleJoinChannel = async () => {
    if(!activeChannel) return;
    try {
      await axios.post(`/channels/${activeChannel.id}/join`);
      alert('Joined channel successfully');
    } catch(err) {
      console.error(err);
    }
  };

  const handleLeaveChannel = async () => {
    if(!activeChannel) return;
    try {
      await axios.post(`/channels/${activeChannel.id}/leave`);
      alert('Left channel successfully');
    } catch(err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post('/auth/logout');
      logout();
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">ChatVerse</div>
        </div>
        
        <div className="sidebar-content">
          <div className="section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Channels</span>
            <button 
              onClick={() => setShowCreateModal(true)}
              style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '1.2rem'}}
            >
              +
            </button>
          </div>
          
          {showCreateModal && (
            <form onSubmit={handleCreateChannel} style={{ marginBottom: '1rem' }}>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Channel name..." 
                value={newChannelName}
                onChange={e => setNewChannelName(e.target.value)}
                autoFocus
                style={{ padding: '0.4rem', fontSize: '0.9rem' }}
              />
              <div style={{ display: 'flex', gap: '5px', marginTop: '5px' }}>
                <button type="submit" className="btn-primary" style={{ padding: '0.3rem', fontSize: '0.8rem' }}>Create</button>
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-primary" style={{ padding: '0.3rem', fontSize: '0.8rem', background: 'gray' }}>Cancel</button>
              </div>
            </form>
          )}

          {channels.map(channel => (
            <div key={channel.id}>
              {editingChannel?.id === channel.id ? (
                <form onSubmit={handleUpdateChannel} style={{ padding: '0.5rem' }}>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={editChannelName}
                    onChange={e => setEditChannelName(e.target.value)}
                    autoFocus
                    style={{ padding: '0.4rem', fontSize: '0.9rem', marginBottom:'5px' }}
                  />
                  <div style={{ display: 'flex', gap: '5px' }}>
                    <button type="submit" className="btn-primary" style={{ padding: '0.2rem', fontSize: '0.8rem' }}>Save</button>
                    <button type="button" onClick={() => setEditingChannel(null)} className="btn-primary" style={{ padding: '0.2rem', fontSize: '0.8rem', background: 'gray' }}>Cancel</button>
                  </div>
                </form>
              ) : (
                <div 
                  className={`channel-item ${activeChannel?.id === channel.id ? 'active' : ''}`}
                  onClick={() => handleSelectChannel(channel)}
                  style={{ display: 'flex', justifyContent: 'space-between' }}
                >
                  <span># {channel.name}</span>
                  {currentUser.id === channel.createdBy && (
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <span onClick={(e) => { e.stopPropagation(); setEditingChannel(channel); setEditChannelName(channel.name); }} style={{ fontSize: '0.8rem', cursor: 'pointer' }}>✎</span>
                      <span onClick={(e) => { e.stopPropagation(); handleDeleteChannel(channel.id); }} style={{ fontSize: '0.8rem', cursor: 'pointer', color: '#ef4444' }}>×</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          <div className="section-title" style={{ marginTop: '1.5rem' }}>Direct Messages</div>
          {users.map(user => (
            <div 
              key={user.id}
              className={`user-item ${activeUser?.id === user.id ? 'active' : ''}`}
              onClick={() => handleSelectUser(user)}
            >
              <div className={`status-indicator ${onlineUsers.includes(user.id) ? 'online' : ''}`}></div>
              {user.username}
            </div>
          ))}
        </div>
        
        <div className="user-profile">
          <div style={{ fontWeight: 600 }}>{currentUser.username}</div>
          <button onClick={handleLogout} className="logout-btn">
            Logout
          </button>
        </div>
      </div>

      <div className="chat-area">
        {activeChannel || activeUser ? (
          <>
            <div className="chat-header" style={{ justifyContent: 'space-between' }}>
              <div>
                {activeChannel && `# ${activeChannel.name}`}
                {activeUser && `@ ${activeUser.username}`}
              </div>
              {activeChannel && (
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={handleJoinChannel} className="btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', width: 'auto' }}>Join</button>
                  <button onClick={handleLeaveChannel} className="btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', width: 'auto', background: 'transparent', border: '1px solid var(--border)' }}>Leave</button>
                </div>
              )}
            </div>
            
            <div className="messages-list">
              {messages.map((msg, idx) => {
                const isOwn = msg.sender?.id === currentUser.id || msg.senderId === currentUser.id;
                return (
                  <div key={msg.id || idx} className={`message-item ${isOwn ? 'own' : ''}`}>
                    <div className="message-info">
                      <span className="message-author">{isOwn ? 'You' : msg.sender?.username}</span>
                      <span className="message-time">
                        {msg.createdAt && new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                    <div className="message-bubble">{msg.content}</div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
            
            <div className="message-input-container">
              <form className="message-form" onSubmit={handleSend}>
                <input 
                  type="text" 
                  className="message-input"
                  placeholder={`Message ${activeChannel ? '#' + activeChannel.name : activeUser ? '@' + activeUser.username : ''}`}
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                />
                <button type="submit" className="send-btn">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"></line>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                  </svg>
                </button>
              </form>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', flex: 1, justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)' }}>
            Select a channel or user to start chatting
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatLayout;
