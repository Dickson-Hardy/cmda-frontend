import SearchBar from "~/components/Global/SearchBar/SearchBar";
import ContactListItem from "./ContactListItem";
import { useGetAllContactsQuery } from "~/redux/api/chats/chatsApi";
import { useSearchParams } from "react-router-dom";
import Loading from "~/components/Global/Loading/Loading";
import { useEffect, useRef, useState } from "react";
import { useSocket } from "~/utilities/socket";

const TYPING_TIMEOUT_MS = 6000;

const ContactList = () => {
  const [, setSearchParams] = useSearchParams();
  const {
    data: { contacts: allContacts, adminUnreadCount, adminLastMessage } = { contacts: [] },
    isLoading: loadingChats,
    refetch,
  } = useGetAllContactsQuery(null, {
    refetchOnMountOrArgChange: true,
  });
  const { socket } = useSocket();
  const [typingFrom, setTypingFrom] = useState({});
  const typingTimers = useRef({});
  const refetchTimer = useRef(null);

  // Keep the list live: new messages move conversations up and update unread counts.
  useEffect(() => {
    if (!socket) return undefined;
    const refreshSoon = () => {
      clearTimeout(refetchTimer.current);
      refetchTimer.current = setTimeout(refetch, 400);
    };
    const onTyping = ({ from, isTyping }) => {
      clearTimeout(typingTimers.current[from]);
      setTypingFrom((current) => ({ ...current, [from]: Boolean(isTyping) }));
      if (isTyping) {
        typingTimers.current[from] = setTimeout(
          () => setTypingFrom((current) => ({ ...current, [from]: false })),
          TYPING_TIMEOUT_MS
        );
      }
    };
    const onNewMessage = (message) => {
      setTypingFrom((current) => ({ ...current, [message.sender]: false }));
      refreshSoon();
    };
    socket.on("message:new", onNewMessage);
    socket.on("conversation:read", refreshSoon);
    socket.on("connect", refreshSoon);
    socket.on("typing", onTyping);
    const timers = typingTimers.current;
    return () => {
      socket.off("message:new", onNewMessage);
      socket.off("conversation:read", refreshSoon);
      socket.off("connect", refreshSoon);
      socket.off("typing", onTyping);
      clearTimeout(refetchTimer.current);
      Object.values(timers).forEach(clearTimeout);
    };
  }, [socket, refetch]);

  return (
    <div className="w-full lg:w-2/5 border-r p-1">
      <SearchBar className="mr-2 mb-4" />

      <div className="mt-4 h-[calc(100%-160px)] overflow-y-auto">
        <h4 className="text-sm font-semibold mb-1 sticky top-0 pb-1 bg-background">Recent Messages</h4>

        <ContactListItem
          name="Admin"
          image=""
          subText={typingFrom.admin ? "typing…" : adminLastMessage || "--"}
          onClick={() => setSearchParams({ id: "admin" })}
          unreadCount={adminUnreadCount || 0}
        />

        <div className="flex flex-col gap-1">
          {loadingChats ? (
            <div className="w-full h-full justify-center flex items-center">
              <Loading />
            </div>
          ) : (
            allContacts?.map((contact) => {
              return (
                <ContactListItem
                  key={contact._id}
                  name={contact.chatWith?.fullName}
                  image={contact.chatWith?.avatarUrl}
                  subText={typingFrom[contact.chatWith?._id] ? "typing…" : contact.lastMessage}
                  onClick={() => setSearchParams({ id: contact.chatWith?._id })}
                  unreadCount={contact?.unreadCount}
                />
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default ContactList;
