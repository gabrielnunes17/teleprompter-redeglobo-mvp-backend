import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { io as createClient } from "socket.io-client";
import { attachSocketServer } from "../src/sockets/index.js";

let httpServer;
let ioServer;
let serverUrl;
const clients = new Set();

function connectClient() {
  const client = createClient(serverUrl, {
    forceNew: true,
    reconnection: false,
  });
  clients.add(client);

  return new Promise((resolve, reject) => {
    client.once("connect", () => resolve(client));
    client.once("connect_error", reject);
  });
}

function joinSession(client, scriptId, sessionId, role) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Join timed out")), 1000);
    client.emit(
      "teleprompter:join",
      { scriptId, sessionId, role },
      (result) => {
        clearTimeout(timeout);
        if (!result.ok) {
          reject(new Error(result.error));
          return;
        }
        resolve(result.state);
      },
    );
  });
}

function sendCommand(client, payload) {
  return new Promise((resolve) => {
    client.emit("teleprompter:command", payload, resolve);
  });
}

function receiveEvent(client, eventName) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error(`${eventName} was not received`)),
      1000,
    );
    client.once(eventName, (payload) => {
      clearTimeout(timeout);
      resolve(payload);
    });
  });
}

before(async () => {
  httpServer = createServer();
  ioServer = attachSocketServer(httpServer);
  await new Promise((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  serverUrl = `http://127.0.0.1:${httpServer.address().port}`;
});

after(async () => {
  for (const client of clients) client.disconnect();
  await new Promise((resolve) => ioServer.close(resolve));
});

test("emitter sends playback commands only to receivers in its session", async () => {
  const emitter = await connectClient();
  const receiver = await connectClient();
  const unrelatedReceiver = await connectClient();
  const scriptId = "script-test";

  await joinSession(emitter, scriptId, "session-a", "emitter");
  await joinSession(receiver, scriptId, "session-a", "receiver");
  await joinSession(unrelatedReceiver, scriptId, "session-b", "receiver");

  const playReceived = receiveEvent(receiver, "teleprompter:command:received");
  const playNotReceived = receiveEvent(
    unrelatedReceiver,
    "teleprompter:command:received",
  ).then(
    () => true,
    () => false,
  );
  const playAck = await sendCommand(emitter, {
    scriptId,
    sessionId: "session-a",
    commandId: "command-play-1",
    command: "play",
  });

  assert.equal(playAck.ok, true);
  assert.equal(playAck.state.playing, true);
  assert.equal((await playReceived).commandId, "command-play-1");
  assert.equal(await playNotReceived, false);

  const pauseReceived = receiveEvent(receiver, "teleprompter:command:received");
  const pauseAck = await sendCommand(emitter, {
    scriptId,
    sessionId: "session-a",
    commandId: "command-pause-1",
    command: "pause",
  });

  assert.equal(pauseAck.ok, true);
  assert.equal(pauseAck.state.playing, false);
  assert.equal((await pauseReceived).command, "pause");

  const speedReceived = receiveEvent(receiver, "teleprompter:command:received");
  const speedAck = await sendCommand(emitter, {
    scriptId,
    sessionId: "session-a",
    commandId: "command-speed-1",
    command: "set-speed",
    speed: 1.5,
  });

  assert.equal(speedAck.ok, true);
  assert.equal(speedAck.state.speed, 1.5);
  assert.equal((await speedReceived).speed, 1.5);
});

test("new receivers get the current playback state and invalid commands are rejected", async () => {
  const emitter = await connectClient();
  const firstReceiver = await connectClient();
  const scriptId = "script-state-test";

  await joinSession(emitter, scriptId, "session-state", "emitter");
  await joinSession(firstReceiver, scriptId, "session-state", "receiver");
  await sendCommand(emitter, {
    scriptId,
    sessionId: "session-state",
    commandId: "command-speed-state",
    command: "set-speed",
    speed: 1.75,
  });
  await sendCommand(emitter, {
    scriptId,
    sessionId: "session-state",
    commandId: "command-play-state",
    command: "play",
  });

  const nextReceiver = await connectClient();
  const initialState = await joinSession(
    nextReceiver,
    scriptId,
    "session-state",
    "receiver",
  );

  assert.equal(initialState.playing, true);
  assert.equal(initialState.speed, 1.75);

  const receiverCommand = await sendCommand(firstReceiver, {
    scriptId,
    sessionId: "session-state",
    commandId: "receiver-command",
    command: "pause",
  });
  assert.equal(receiverCommand.ok, false);

  const invalidSpeed = await sendCommand(emitter, {
    scriptId,
    sessionId: "session-state",
    commandId: "invalid-speed",
    command: "set-speed",
    speed: 10,
  });
  assert.equal(invalidSpeed.ok, false);
});

test("only one emitter can join a session at a time", async () => {
  const firstEmitter = await connectClient();
  const secondEmitter = await connectClient();

  await joinSession(
    firstEmitter,
    "script-emitter-test",
    "same-session",
    "emitter",
  );

  const result = await new Promise((resolve) => {
    secondEmitter.emit(
      "teleprompter:join",
      {
        scriptId: "script-emitter-test",
        sessionId: "same-session",
        role: "emitter",
      },
      resolve,
    );
  });

  assert.equal(result.ok, false);
  assert.match(result.error, /emitter is already connected/);
});
