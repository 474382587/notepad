import { createServer } from "http";
import { Server } from "socket.io";

const port = Number(process.env.COLLAB_PORT || 3001);

const httpServer = createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("notepad collab ok");
});

const io = new Server(httpServer, {
  cors: {
    origin: process.env.COLLAB_CORS_ORIGIN || "*",
    methods: ["GET", "POST"],
  },
});

const roomCounts = new Map<string, number>();

io.on("connection", (socket) => {
  let joined: string | null = null;

  socket.on("join", ({ room }: { room: string }) => {
    if (!room) return;
    if (joined) {
      socket.leave(joined);
      roomCounts.set(joined, Math.max(0, (roomCounts.get(joined) || 1) - 1));
      io.to(joined).emit("peers", roomCounts.get(joined) || 0);
    }
    joined = room;
    socket.join(room);
    roomCounts.set(room, (roomCounts.get(room) || 0) + 1);
    io.to(room).emit("peers", roomCounts.get(room) || 0);
  });

  socket.on("scene-update", ({ room, data }: { room: string; data: unknown }) => {
    if (!room) return;
    socket.to(room).emit("scene-update", data);
  });

  socket.on("disconnect", () => {
    if (!joined) return;
    roomCounts.set(joined, Math.max(0, (roomCounts.get(joined) || 1) - 1));
    io.to(joined).emit("peers", roomCounts.get(joined) || 0);
  });
});

httpServer.listen(port, () => {
  console.log(`Collab server on :${port}`);
});
