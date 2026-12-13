import { useCallback, useEffect, useRef } from "react";

/** sending → clock; sent → one grey tick; delivered → two grey ticks; read → two blue ticks. */
export const messageStatus = (message) => {
  if (message.failed) return "failed";
  if (String(message._id || "").startsWith("temp_")) return "sending";
  if (message.read || message.readAt) return "read";
  if (message.deliveredAt) return "delivered";
  return "sent";
};

/** True when `message` belongs to the conversation between `me` and `other`. */
export const isInConversation = (message, me, other) =>
  (String(message.sender) === String(me) && String(message.receiver) === String(other)) ||
  (String(message.sender) === String(other) && String(message.receiver) === String(me));

/**
 * Adds or updates one message. A server copy replaces the matching optimistic one
 * (same clientMessageId), and a repeat of the same _id updates it in place.
 */
export const upsertMessage = (list, message) => {
  const withoutTemp = message.clientMessageId
    ? list.filter((m) => !(String(m._id).startsWith("temp_") && m.clientMessageId === message.clientMessageId))
    : list;
  const index = withoutTemp.findIndex((m) => m._id === message._id);
  if (index === -1) return [...withoutTemp, message];
  const next = [...withoutTemp];
  next[index] = { ...next[index], ...message };
  return next;
};

/** Applies a delivered/read update from the server to the matching messages. */
export const applyStatus = (list, { messageIds = [], status, at }) => {
  const ids = new Set(messageIds.map(String));
  return list.map((m) => {
    if (!ids.has(String(m._id))) return m;
    if (status === "read") return { ...m, read: true, readAt: at, deliveredAt: m.deliveredAt || at };
    return { ...m, deliveredAt: m.deliveredAt || at };
  });
};

const TYPING_REPEAT_MS = 2500;
const TYPING_IDLE_MS = 3000;

/**
 * Sends "typing" to the other person while the member types: at most every 2.5 s,
 * and "stopped" after 3 s without a keystroke, on send, and when leaving the chat.
 */
export const useTypingEmitter = (socket, to) => {
  const lastSent = useRef(0);
  const idleTimer = useRef(null);
  const typing = useRef(false);

  const stop = useCallback(() => {
    clearTimeout(idleTimer.current);
    if (typing.current && socket && to) socket.emit("typing", { to, isTyping: false });
    typing.current = false;
    lastSent.current = 0;
  }, [socket, to]);

  const onKeystroke = useCallback(() => {
    if (!socket || !to) return;
    const now = Date.now();
    if (now - lastSent.current > TYPING_REPEAT_MS) {
      socket.emit("typing", { to, isTyping: true });
      lastSent.current = now;
      typing.current = true;
    }
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(stop, TYPING_IDLE_MS);
  }, [socket, to, stop]);

  useEffect(() => stop, [stop]);

  return { onKeystroke, stop };
};
