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

  /* ---------------- JOIN ROOM ---------------- */
  socket.on("join-room", ({ roomId, peerId }) => {

    socket.join(roomId); // ✅ VERY IMPORTANT

    if (!rooms[roomId]) rooms[roomId] = [];

    // Send existing users to new user
    rooms[roomId].forEach(id => {
      socket.emit("user-connected", id);
    });

    // Add new user
    if (!rooms[roomId].includes(peerId)) {
      rooms[roomId].push(peerId);
    }

    socket.roomId = roomId;
    socket.peerId = peerId;

    // Notify others
    socket.to(roomId).emit("user-connected", peerId);

    emitParticipants(roomId);

    console.log(`${peerId} joined ${roomId}`);
  });

  /* ---------------- LEAVE ROOM ---------------- */
  function leaveRoom(socket) {
    const roomId = socket.roomId;
    const peerId = socket.peerId;

    if (roomId && rooms[roomId]) {
      rooms[roomId] = rooms[roomId].filter(id => id !== peerId);

      socket.to(roomId).emit("user-disconnected", peerId);

      emitParticipants(roomId);
    }

    console.log(`${peerId} left ${roomId}`);
  }

  socket.on("leave-room", () => {
    leaveRoom(socket);
  });

  socket.on("disconnect", () => {
    leaveRoom(socket);
  });

  function emitParticipants(roomId) {
    const count = rooms[roomId] ? rooms[roomId].length : 0;
    io.to(roomId).emit("participants-count", count);
  }
});