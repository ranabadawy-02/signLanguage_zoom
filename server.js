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

  console.log("Connected:", socket.id);

  socket.on("join-room", ({ roomId, peerId }) => {

    socket.join(roomId); // 🔥🔥 THIS WAS MISSING

    socket.roomId = roomId;
    socket.peerId = peerId;

    if (!rooms[roomId]) rooms[roomId] = [];

    if (!rooms[roomId].includes(peerId)) {
      rooms[roomId].push(peerId);
    }

    // notify others
    socket.to(roomId).emit("user-connected", peerId);

    // send existing users to new one
    rooms[roomId].forEach(id => {
      if (id !== peerId) {
        socket.emit("user-connected", id);
      }
    });

    emitCount(roomId);
  });

  socket.on("disconnect", () => {

    const { roomId, peerId } = socket;

    if (roomId && rooms[roomId]) {

      rooms[roomId] = rooms[roomId].filter(id => id !== peerId);

      socket.to(roomId).emit("user-disconnected", peerId);

      emitCount(roomId);
    }

    console.log("Disconnected:", peerId);
  });

  function emitCount(roomId) {
    const count = rooms[roomId] ? rooms[roomId].length : 0;
    io.to(roomId).emit("participants-count", count);
  }
});