import { useCallback, useEffect, useRef, useState } from "react";
import icons from "~/assets/js/icons";
import { useNavigate } from "react-router-dom";
import { classNames } from "~/utilities/classNames";
import ContactListItem from "./ContactListItem";
import { useGetChatHistoryQuery, useSendMessageMutation } from "~/redux/api/chats/chatsApi";
import { useGetSingleUserQuery } from "~/redux/api/user/userApi";
import Loading from "~/components/Global/Loading/Loading";
import Message, { TypingBubble } from "./Message";
import { useSocket } from "~/utilities/socket";
import { getApiErrorMessage } from "~/utilities/getApiErrorMessage";
import { applyStatus, isInConversation, messageStatus, upsertMessage, useTypingEmitter } from "./chatUtils";

const TYPING_TIMEOUT_MS = 6000;

const ChatBox = ({ userId, recipientId }) => {
  const [inputValue, setInputValue] = useState("");
  const [sendError, setSendError] = useState("");
  const [inputHeight, setInputHeight] = useState(48);
  const [page, setPage] = useState(1);
  const [allMessages, setAllMessages] = useState([]);
  const [otherTyping, setOtherTyping] = useState(false);
  const typingTimer = useRef(null);
  const navigate = useNavigate();
  const maxInputHeight = 160;

  const {
    data: chatData,
    isLoading,
    isError: historyError,
    isFetching,
    refetch: refetchHistory,
  } = useGetChatHistoryQuery({ id: recipientId, page, limit: 50 }, { refetchOnMountOrArgChange: true });
  const { data: recipientData, isLoading: loadingRecipientData } = useGetSingleUserQuery(recipientId, {
    skip: recipientId === "admin",
  });

  const { socket } = useSocket();
  const [sendMessage] = useSendMessageMutation();
  const { onKeystroke, stop: stopTyping } = useTypingEmitter(socket, recipientId);

  // A new conversation starts clean.
  useEffect(() => {
    setPage(1);
    setAllMessages([]);
    setOtherTyping(false);
  }, [recipientId]);

  // Merge each loaded page: page 1 is the newest messages, later pages are older ones added on top.
  useEffect(() => {
    const incoming = chatData?.messages;
    if (!incoming) return;
    setAllMessages((current) => {
      if (page === 1) {
        // Keep anything still sending; take the server's copy of everything else.
        const pending = current.filter((m) => String(m._id).startsWith("temp_"));
        return pending.reduce(upsertMessage, incoming);
      }
      const seen = new Set(current.map((m) => m._id));
      return [...incoming.filter((m) => !seen.has(m._id)), ...current];
    });
  }, [chatData, page]);

  /** Tells the server this member has seen the conversation (blue ticks for the other person). */
  const markRead = useCallback(() => {
    if (socket?.connected && document.visibilityState === "visible") {
      socket.emit("message:read", { with: recipientId });
    }
  }, [socket, recipientId]);

  useEffect(() => {
    if (!socket) return undefined;

    const onNewMessage = (message) => {
      if (!isInConversation(message, userId, recipientId)) return;
      setAllMessages((previous) => upsertMessage(previous, message));
      if (String(message.sender) === String(recipientId)) {
        setOtherTyping(false);
        markRead();
      }
    };
    const onStatus = (update) => {
      if (String(update.with) !== String(recipientId)) return;
      setAllMessages((previous) => applyStatus(previous, update));
    };
    const onTyping = ({ from, isTyping }) => {
      if (String(from) !== String(recipientId)) return;
      clearTimeout(typingTimer.current);
      setOtherTyping(Boolean(isTyping));
      if (isTyping) typingTimer.current = setTimeout(() => setOtherTyping(false), TYPING_TIMEOUT_MS);
    };
    // After a reconnect, catch up on anything missed while offline.
    const onReconnect = () => {
      if (page !== 1) setPage(1);
      else refetchHistory();
    };

    socket.on("message:new", onNewMessage);
    socket.on("message:status", onStatus);
    socket.on("typing", onTyping);
    socket.on("connect", onReconnect);
    return () => {
      socket.off("message:new", onNewMessage);
      socket.off("message:status", onStatus);
      socket.off("typing", onTyping);
      socket.off("connect", onReconnect);
      clearTimeout(typingTimer.current);
    };
  }, [socket, recipientId, userId, page, refetchHistory, markRead]);

  // Coming back to the tab reads whatever arrived meanwhile.
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && markRead();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [markRead]);

  const handleInputChange = (e) => {
    setInputValue(e.target.value);
    setSendError("");
    setInputHeight(Math.min(e.target.scrollHeight, maxInputHeight));
    if (e.target.value.trim()) onKeystroke();
    else stopTyping();
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    const content = inputValue.trim();
    if (!content) return;

    setSendError("");
    stopTyping();
    const clientMessageId = crypto.randomUUID();
    const tempId = `temp_${clientMessageId}`;
    setAllMessages((previous) => [
      ...previous,
      {
        _id: tempId,
        clientMessageId,
        sender: userId,
        receiver: recipientId,
        content,
        createdAt: new Date().toISOString(),
      },
    ]);
    setInputValue("");
    setInputHeight(48);

    try {
      const savedMessage = await sendMessage({ receiver: recipientId, content, clientMessageId }).unwrap();
      setAllMessages((previous) => upsertMessage(previous, { ...savedMessage, clientMessageId }));
    } catch (error) {
      setAllMessages((previous) => previous.filter((m) => m._id !== tempId));
      setInputValue((current) => current || content);
      setSendError(getApiErrorMessage(error, "Your message wasn’t sent. Your draft is safe—please try again."));
    }
  };

  // Enter sends, Shift+Enter makes a new line.
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) handleSend(e);
  };

  const scrollRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const nearBottom = useRef(true);
  const lastSeenId = useRef(null);
  const lastMessage = allMessages[allMessages.length - 1];

  // Follow the conversation only when something new lands at the bottom, and only by scrolling the
  // message list itself: scrollIntoView also scrolled the whole page, so ticks and typing made it jump.
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container || !lastMessage) return;
    const firstLoad = lastSeenId.current === null;
    const isNew = lastMessage._id !== lastSeenId.current;
    lastSeenId.current = lastMessage._id;
    const mine = String(lastMessage.sender) === String(userId);
    if (firstLoad || (isNew && (mine || nearBottom.current))) {
      container.scrollTo({ top: container.scrollHeight, behavior: firstLoad ? "auto" : "smooth" });
    }
  }, [lastMessage, userId]);

  // The typing dots only nudge the list when the member is already at the bottom.
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container && otherTyping && nearBottom.current) container.scrollTop = container.scrollHeight;
  }, [otherTyping]);

  useEffect(() => {
    lastSeenId.current = null;
    nearBottom.current = true;
  }, [recipientId]);

  const handleLoadMore = () => {
    if (chatData?.pagination?.hasMore && !isFetching) setPage((prev) => prev + 1);
  };

  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (container) nearBottom.current = container.scrollHeight - container.scrollTop - container.clientHeight < 80;
    if (container && container.scrollTop < 50 && chatData?.pagination?.hasMore && !isFetching) {
      setPage((prev) => prev + 1);
    }
  };

  const baseSubText = recipientId === "admin" ? "CMDA Nigeria" : recipientData?.membershipId || "CMDA Member";

  return (
    <div className="w-full lg:w-3/5 flex flex-col rounded-xl">
      {/* back button mobile screen */}
      <div className="lg:hidden">
        <div
          className="flex items-center text-ink gap-x-2 mt-1 mb-4 cursor-pointer"
          onClick={() => navigate("/dashboard/messaging")}
        >
          <span className="text-lg">{icons.arrowLeft}</span> <span>Back</span>
        </div>
      </div>

      <div className="bg-white shadow rounded-t-xl max-md:pt-4">
        {loadingRecipientData ? (
          <div className="flex justify-center items-center w-full h-full">
            <Loading />
          </div>
        ) : (
          <ContactListItem
            asHeader={true}
            name={recipientId === "admin" ? "Admin" : recipientData?.fullName}
            image={recipientId === "admin" ? null : recipientData?.avatarUrl}
            subText={otherTyping ? "typing…" : baseSubText}
          />
        )}
      </div>
      <div className="w-full bg-onPrimary h-[calc(100vh-400px)] md:h-[calc(100vh-320px)]">
        {isLoading ? (
          <div className="w-full h-full flex items-center justify-center">
            <Loading className="text-primary h-16 w-16" />
          </div>
        ) : (
          <div
            ref={messagesContainerRef}
            className="w-full h-full overflow-y-auto flex flex-col"
            onScroll={handleScroll}
          >
            {chatData?.pagination?.hasMore && (
              <div className="flex justify-center py-3">
                <button
                  onClick={handleLoadMore}
                  disabled={isFetching}
                  className="text-sm text-primary hover:text-primary/80 font-medium px-4 py-2 rounded-lg hover:bg-primary/10 transition-colors disabled:opacity-50"
                >
                  {isFetching ? "Loading..." : "Load older messages"}
                </button>
              </div>
            )}
            {allMessages.map(
              (item) =>
                item.content && (
                  <Message
                    key={item._id}
                    content={item.content}
                    timestamp={item.createdAt}
                    isSender={String(item.sender) === String(userId)}
                    status={messageStatus(item)}
                  />
                )
            )}
            {otherTyping ? <TypingBubble /> : null}
            <div ref={scrollRef} />
          </div>
        )}
      </div>
      <div className="bg-white rounded-b-xl p-4 shadow">
        {historyError ? (
          <p role="alert" className="text-sm text-red-700 mb-3">
            Messages couldn’t be loaded.{" "}
            <button type="button" className="underline" onClick={refetchHistory}>
              Try again
            </button>
          </p>
        ) : null}
        {sendError ? (
          <p id="chat-send-error" role="alert" className="text-sm text-red-700 mb-3">
            {sendError}
          </p>
        ) : null}
        <form onSubmit={handleSend} className="flex gap-4">
          <textarea
            className={classNames(
              "bg-white border border-gray placeholder:text-[gray] rounded-lg block w-full text-sm p-3",
              "focus:ring focus:ring-primary/25 focus:outline-none focus:bg-white focus:border-transparent transition-all",
              inputHeight >= maxInputHeight && "overflow-auto"
            )}
            style={{ height: `${inputHeight}px` }}
            placeholder="Your message..."
            aria-label="Your message"
            aria-describedby={sendError ? "chat-send-error" : undefined}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onBlur={stopTyping}
            value={inputValue}
            required
          />
          <button
            type="submit"
            disabled={!inputValue.trim()}
            aria-label="Send message"
            className={classNames(
              "bg-primary text-white hover:bg-primaryContainer h-12 w-12 shrink-0 p-4 rounded-full shadow-lg disabled:opacity-50",
              "inline-flex justify-center items-center text-2xl cursor-pointer",
              "focus:ring focus:ring-primary/25 focus:outline-none focus:border-transparent transition-all"
            )}
          >
            {icons.send}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatBox;
