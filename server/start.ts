import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";

const port = Number(process.env.PORT || 3000);
// Do NOT use HOSTNAME — Railway/Next reserve it for the container hostname
const host = process.env.HOST || "0.0.0.0";
const dev = process.env.NODE_ENV !== "production";

console.log(`[start] preparing next (dev=${dev}) on ${host}:${port}`);

const app = next({ dev, hostname: host, port, dir: process.cwd() });
const handle = app.getRequestHandler();

const roomCounts = new Map<string, number>();

app
  .prepare()
  .then(() => {
    const httpServer = createServer((req, res) => {
      const parsedUrl = parse(req.url || "", true);
      handle(req, res, parsedUrl);
    });

    const io = new Server(httpServer, {
      path: "/socket.io",
      cors: {
        origin: process.env.COLLAB_CORS_ORIGIN || "*",
        methods: ["GET", "POST"],
      },
    });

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

      socket.on(
        "scene-update",
        ({ room, data }: { room: string; data: unknown }) => {
          if (!room) return;
          socket.to(room).emit("scene-update", data);
        },
      );

      socket.on("disconnect", () => {
        if (!joined) return;
        roomCounts.set(joined, Math.max(0, (roomCounts.get(joined) || 1) - 1));
        io.to(joined).emit("peers", roomCounts.get(joined) || 0);
      });
    });

    httpServer.listen(port, host, () => {
      console.log(`[start] Notepad ready on http://${host}:${port}`);
    });
  })
  .catch((err) => {
    console.error("[start] failed to prepare next", err);
    process.exit(1);
  });
