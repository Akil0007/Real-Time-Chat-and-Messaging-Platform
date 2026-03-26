const jwt = require('jsonwebtoken');

module.exports = (io) => {
  // Authentication Middleware
  io.use((socket, next) => {
    // Extract jwt from cookie string
    let token = null;
    const cookieHeader = socket.handshake.headers.cookie;

    if (cookieHeader) {
      const match = cookieHeader.match(/jwt=([^;]+)/);
      if (match) token = match[1];
    }
    
    if (!token) return next(new Error('Authentication error'));
    
    jwt.verify(token, process.env.JWT_SECRET || 'supersecret', (err, decoded) => {
      if (err) return next(new Error('Authentication error'));
      socket.user = decoded; // attaching decoded token to socket
      next();
    });
  });

  const onlineUsers = new Map();

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.username} (${socket.id})`);
    
    onlineUsers.set(socket.user.id, socket.id);
    io.emit('online_users', Array.from(onlineUsers.keys()));

    socket.on('join_channel', (channelId) => {
      socket.join(`channel_${channelId}`);
      console.log(`User ${socket.user.username} joined channel_${channelId}`);
    });

    socket.on('leave_channel', (channelId) => {
      socket.leave(`channel_${channelId}`);
      console.log(`User ${socket.user.username} left channel_${channelId}`);
    });

    socket.on('typing_start', (data) => {
      const { channelId, receiverId } = data;
      if (channelId) {
        socket.to(`channel_${channelId}`).emit('typing_start', { userId: socket.user.id, username: socket.user.username, channelId });
      } else if (receiverId) {
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('typing_start', { userId: socket.user.id, username: socket.user.username });
        }
      }
    });

    socket.on('typing_stop', (data) => {
      const { channelId, receiverId } = data;
      if (channelId) {
        socket.to(`channel_${channelId}`).emit('typing_stop', { userId: socket.user.id, username: socket.user.username, channelId });
      } else if (receiverId) {
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('typing_stop', { userId: socket.user.id, username: socket.user.username });
        }
      }
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.username} (${socket.id})`);
      onlineUsers.delete(socket.user.id);
      io.emit('online_users', Array.from(onlineUsers.keys()));
    });
  });
};
