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

  socket.on("join-room", ({ roomId, peerId }) => {

    socket.join(roomId);

    if (!rooms[roomId]) rooms[roomId] = [];

    // send existing users
    rooms[roomId].forEach(id => {
      socket.emit("user-connected", id);
    });

    // add user
    if (!rooms[roomId].includes(peerId)) {
      rooms[roomId].push(peerId);
    }

    socket.roomId = roomId;
    socket.peerId = peerId;

    // notify others
    socket.to(roomId).emit("user-connected", peerId);

    emitParticipants(roomId);
  });

  function leaveRoom() {
    const roomId = socket.roomId;
    const peerId = socket.peerId;

    if (roomId && rooms[roomId]) {
      rooms[roomId] = rooms[roomId].filter(id => id !== peerId);

      socket.to(roomId).emit("user-disconnected", peerId);

      emitParticipants(roomId);
    }
  }

  socket.on("leave-room", leaveRoom);
  socket.on("disconnect", leaveRoom);

  function emitParticipants(roomId) {
    const count = rooms[roomId] ? rooms[roomId].length : 0;
    io.to(roomId).emit("participants-count", count);
  }
});