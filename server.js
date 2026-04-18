const express = require("express");
const app = express();

app.use(express.static(__dirname));

app.get("/:room", (req, res) => {
  res.sendFile(__dirname + "/index.html");
});

/* ---------------- IMPORTANT FIX FOR RENDER ---------------- */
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

    if (!rooms[roomId]) rooms[roomId] = [];

    // send existing users
    rooms[roomId].forEach(id => {
      socket.emit("user-connected", id);
    });

    // add new user (prevent duplicates)
    if (!rooms[roomId].includes(peerId)) {
      rooms[roomId].push(peerId);
    }

    socket.roomId = roomId;
    socket.peerId = peerId;

    console.log(`${peerId} joined ${roomId}`);

    emitParticipants(roomId);
  });

  /* ---------------- LEAVE ROOM ---------------- */
  socket.on("leave-room", ({ roomId, peerId }) => {

    if (rooms[roomId]) {
      rooms[roomId] = rooms[roomId].filter(id => id !== peerId);

      socket.to(roomId).emit("user-disconnected", peerId);

      emitParticipants(roomId);
    }

    console.log(`${peerId} left ${roomId}`);
  });

  /* ---------------- DISCONNECT SAFETY ---------------- */
  socket.on("disconnect", () => {

    const roomId = socket.roomId;
    const peerId = socket.peerId;

    if (roomId && rooms[roomId]) {

      rooms[roomId] = rooms[roomId].filter(id => id !== peerId);

      socket.to(roomId).emit("user-disconnected", peerId);

      emitParticipants(roomId);
    }

    console.log("Disconnected:", peerId);
  });

  /* ---------------- PARTICIPANTS ---------------- */
  socket.on("get-participants", roomId => {
    emitParticipants(roomId);
  });

  function emitParticipants(roomId) {
    const count = rooms[roomId] ? rooms[roomId].length : 0;
    io.to(roomId).emit("participants-count", count);
  }
});