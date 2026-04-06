const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let waitingUser = null;
let users = 0; // 👥 user count

io.on("connection", (socket) => {

  // ✅ Increase users
  users++;
  io.emit("userCount", users);

  // 🔄 Matching logic
  if (waitingUser) {
    socket.partner = waitingUser;
    waitingUser.partner = socket;

    socket.emit("matched");
    waitingUser.emit("matched");

    waitingUser = null;
  } else {
    waitingUser = socket;
  }

  // 💬 Message
  socket.on("message", (msg) => {
    if (socket.partner) {
      socket.partner.emit("message", msg);
    }
  });

  // 🔄 Next user
  socket.on("next", () => {
    if (socket.partner) {
      socket.partner.emit("disconnected");
      socket.partner.partner = null;
    }
    socket.partner = null;
    waitingUser = socket;
  });

  // ❌ Disconnect
  socket.on("disconnect", () => {

    // ✅ Decrease users
    users--;
    io.emit("userCount", users);

    if (socket.partner) {
      socket.partner.emit("disconnected");
      socket.partner.partner = null;
    }

    // ✅ Fix waiting user bug
    if (waitingUser === socket) {
      waitingUser = null;
    }
  });

});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("Server running"));