import { Server } from "socket.io";

const MIN_SPEED = 0.5;
const MAX_SPEED = 3;

function isValidSessionId(sessionId) {
  return typeof sessionId === "string" && /^[\w-]{1,80}$/.test(sessionId);
}

function isValidScriptId(scriptId) {
  return typeof scriptId === "string" && scriptId.trim().length > 0;
}

function getSessionKey(scriptId, sessionId) {
  return `${scriptId}:${sessionId}`;
}

function createPlaybackState(scriptId, sessionId) {
  return {
    scriptId,
    sessionId,
    playing: false,
    speed: 1,
    updatedAt: new Date().toISOString(),
  };
}

function acknowledge(callback, result) {
  if (typeof callback === "function") {
    callback(result);
  }
}

export function attachSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN?.split(",") ?? "*",
    },
  });
  const playbackSessions = new Map();

  io.on("connection", (socket) => {
    socket.on("script:join", ({ scriptId } = {}) => {
      if (isValidScriptId(scriptId)) {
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

    socket.on("teleprompter:join", (payload = {}, callback) => {
      const { scriptId, sessionId, role } = payload;

      if (
        !isValidScriptId(scriptId) ||
        !isValidSessionId(sessionId) ||
        !["emitter", "receiver"].includes(role)
      ) {
        acknowledge(callback, {
          ok: false,
          error:
            "scriptId, valid sessionId and role (emitter or receiver) are required",
        });
        return;
      }

      const key = getSessionKey(scriptId, sessionId);
      let session = playbackSessions.get(key);

      if (!session) {
        session = {
          state: createPlaybackState(scriptId, sessionId),
          emitterSocketId: null,
        };
        playbackSessions.set(key, session);
      }

      if (
        role === "emitter" &&
        session.emitterSocketId &&
        io.sockets.sockets.has(session.emitterSocketId)
      ) {
        acknowledge(callback, {
          ok: false,
          error: "An emitter is already connected to this session",
        });
        return;
      }

      const previousSession = socket.data.playbackSession;
      if (previousSession) {
        socket.leave(previousSession.room);
        socket.leave(previousSession.roleRoom);
        if (
          previousSession.role === "emitter" &&
          playbackSessions.get(previousSession.key)?.emitterSocketId ===
            socket.id
        ) {
          playbackSessions.get(previousSession.key).emitterSocketId = null;
        }
      }

      const room = `teleprompter:${key}`;
      const roleRoom = `${room}:${role}s`;
      socket.join(room);
      socket.join(roleRoom);
      socket.data.playbackSession = {
        key,
        room,
        roleRoom,
        scriptId,
        sessionId,
        role,
      };

      if (role === "emitter") {
        session.emitterSocketId = socket.id;
      }

      const initialState = { ...session.state };
      socket.emit("teleprompter:state", initialState);
      acknowledge(callback, { ok: true, state: initialState });
      socket.to(room).emit("teleprompter:peer:joined", { role });
    });

    socket.on("teleprompter:command", (payload = {}, callback) => {
      const currentSession = socket.data.playbackSession;
      const { scriptId, sessionId, commandId, command, speed } = payload;

      if (!currentSession || currentSession.role !== "emitter") {
        acknowledge(callback, {
          ok: false,
          error: "Only an emitter joined to a session can send commands",
        });
        return;
      }

      if (
        scriptId !== currentSession.scriptId ||
        sessionId !== currentSession.sessionId ||
        typeof commandId !== "string" ||
        commandId.trim().length === 0 ||
        commandId.length > 100
      ) {
        acknowledge(callback, {
          ok: false,
          error:
            "Command must include the joined scriptId, sessionId and a valid commandId",
        });
        return;
      }

      if (!["play", "pause", "set-speed"].includes(command)) {
        acknowledge(callback, { ok: false, error: "Unsupported command" });
        return;
      }

      if (
        command === "set-speed" &&
        (typeof speed !== "number" || speed < MIN_SPEED || speed > MAX_SPEED)
      ) {
        acknowledge(callback, {
          ok: false,
          error: `Speed must be a number between ${MIN_SPEED} and ${MAX_SPEED}`,
        });
        return;
      }

      const session = playbackSessions.get(currentSession.key);
      if (command === "play") session.state.playing = true;
      if (command === "pause") session.state.playing = false;
      if (command === "set-speed") session.state.speed = speed;
      session.state.updatedAt = new Date().toISOString();

      const event = {
        scriptId,
        sessionId,
        commandId,
        command,
        ...(command === "set-speed" ? { speed } : {}),
        issuedAt: session.state.updatedAt,
        state: { ...session.state },
      };

      io.to(`${currentSession.room}:receivers`).emit(
        "teleprompter:command:received",
        event,
      );
      acknowledge(callback, {
        ok: true,
        commandId,
        state: { ...session.state },
      });
    });

    socket.on("disconnect", () => {
      const currentSession = socket.data.playbackSession;
      if (
        currentSession?.role === "emitter" &&
        playbackSessions.get(currentSession.key)?.emitterSocketId === socket.id
      ) {
        playbackSessions.get(currentSession.key).emitterSocketId = null;
      }
    });
  });

  return io;
}
