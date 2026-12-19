// Lets services send socket events without importing the whole socket server
let io = null;

export function setIo(server) {
  io = server;
}

export function emitTo(rooms, event, data) {
  io?.to(rooms).emit(event, data);
}

export const userRoom = (userId) => `user:${userId}`;
export const conversationRoom = (conversationId) => `conversation:${conversationId}`;
