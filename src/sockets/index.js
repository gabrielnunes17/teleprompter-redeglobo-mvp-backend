import { Server } from "socket.io";

export function attachSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN?.split(",") ?? "*",
    },
  });

  io.on("connection", (socket) => {
    socket.on("script:join", ({ scriptId } = {}) => {
      if (typeof scriptId === "string" && scriptId.length > 0) {
        socket.join(`script:${scriptId}`);
      }
    });

    socket.on("script:content:change", ({ scriptId, content } = {}) => {
      if (typeof scriptId !== "string" || typeof content !== "string") {
        return;
      }

      socket.to(`script:${scriptId}`).emit("script:content:updated", {
        scriptId,
        content,
        updatedAt: new Date().toISOString(),
      });
    });
  });

  return io;
}
