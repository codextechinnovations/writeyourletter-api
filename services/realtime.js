const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io = null;

/**
 * Initialize Socket.io on the given HTTP server.
 * Sets up authentication and core namespaces/events.
 * @param {http.Server} server
 * @returns {SocketIO.Server}
 */
function init(server) {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  // Global authentication middleware
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        return next(new Error('Authentication error: token missing'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch (error) {
      next(new Error('Authentication error: invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id} - user: ${socket.userId}`);

    // Join a personal room for targeted events
    socket.join(socket.userId.toString());

    // Clipboard sync event - broadcast to user's other devices
    socket.on('clipboard_sync', (data) => {
      socket.to(socket.userId.toString()).emit('clipboard_sync', {
        ...data,
        syncedAt: new Date().toISOString(),
      });
    });

    // Chat message real-time event
    socket.on('chat_message', (data) => {
      socket.to(socket.userId.toString()).emit('chat_message', {
        ...data,
        receivedAt: new Date().toISOString(),
      });
    });

    // History update event
    socket.on('history_update', (data) => {
      socket.to(socket.userId.toString()).emit('history_update', {
        ...data,
        updatedAt: new Date().toISOString(),
      });
    });

    // Notification event
    socket.on('notification', (data) => {
      socket.to(socket.userId.toString()).emit('notification', {
        ...data,
        receivedAt: new Date().toISOString(),
      });
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

/**
 * Get the initialized Socket.io instance.
 * @returns {SocketIO.Server|null}
 */
function getIO() {
  return io;
}

/**
 * Emit an event to a specific user room.
 * @param {string} userId
 * @param {string} event
 * @param {*} data
 */
function emitToUser(userId, event, data) {
  if (io) {
    io.to(userId.toString()).emit(event, data);
  }
}

module.exports = { init, getIO, emitToUser };
