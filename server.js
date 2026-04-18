const express = require("express");
const app = express();

app.use(express.static(__dirname));

app.get("/:room", (req, res) => {
  res.sendFile(__dirname + "/index.html");
});

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

const io = require("socket.io")(server, {
  cors: { origin: "*" }
});

const rooms = {};

io.on("connection", socket => {

  console.log("Socket connected:", socket.id);

  // JOIN ROOM
  socket.on("join-room", ({ roomId, peerId }) => {

    if (!rooms[roomId]) rooms[roomId] = [];

    socket.roomId = roomId;
    socket.peerId = peerId;

    // prevent duplicates
    if (!rooms[roomId].includes(peerId)) {
      rooms[roomId].push(peerId);
    }

    // send existing users to new user
    rooms[roomId].forEach(id => {
      if (id !== peerId) {
        socket.emit("user-connected", id);
      }
    });

    emitParticipants(roomId);

    console.log(`${peerId} joined ${roomId}`);
  });

  // LEAVE ROOM (manual leave button)
  socket.on("leave-room", () => {
    removeUser(socket);
    socket.disconnect(true);
  });

  // DISCONNECT (tab close / crash)
  socket.on("disconnect", () => {
    removeUser(socket);
  });

  function removeUser(socket) {

    const roomId = socket.roomId;
    const peerId = socket.peerId;

    if (!roomId || !peerId || !rooms[roomId]) return;

    rooms[roomId] = rooms[roomId].filter(id => id !== peerId);

    socket.to(roomId).emit("user-disconnected", peerId);

    emitParticipants(roomId);

    console.log(`${peerId} removed from ${roomId}`);
  }

  function emitParticipants(roomId) {
    const count = rooms[roomId] ? rooms[roomId].length : 0;
    io.to(roomId).emit("participants-count", count);
  }
});