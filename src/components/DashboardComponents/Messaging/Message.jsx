import { IoAlertCircleOutline, IoCheckmark, IoCheckmarkDone, IoTimeOutline } from "react-icons/io5";
import formatDate from "~/utilities/fomartDate";
import { classNames } from "~/utilities/classNames";

const STATUS = {
  sending: { icon: <IoTimeOutline />, label: "Sending", className: "text-gray" },
  sent: { icon: <IoCheckmark />, label: "Sent", className: "text-gray" },
  delivered: { icon: <IoCheckmarkDone />, label: "Delivered", className: "text-gray" },
  read: { icon: <IoCheckmarkDone />, label: "Read", className: "text-[#34B7F1]" },
  failed: { icon: <IoAlertCircleOutline />, label: "Not sent", className: "text-error" },
};

const Message = ({ content, timestamp, isSender, status }) => {
  const tick = isSender && status ? STATUS[status] : null;
  return (
    <div className={`flex my-2 mx-2 ${isSender ? "justify-end" : "justify-start"}`}>
      <div>
        <p
          className={`${isSender ? "bg-primary text-white" : "bg-white black"} text-sm w-max max-w-[290px] py-2 px-4 rounded-xl text-left shadow whitespace-pre-wrap break-words`}
        >
          {content}
        </p>

        <p
          className={classNames(
            "flex items-center gap-1 text-[10px] text-gray mt-1",
            isSender ? "justify-end" : "justify-start"
          )}
        >
          <span>{formatDate(timestamp).dateTime}</span>
          {tick ? (
            <span className={classNames("text-sm leading-none", tick.className)} title={tick.label}>
              <span aria-hidden="true">{tick.icon}</span>
              <span className="sr-only">{tick.label}</span>
            </span>
          ) : null}
        </p>
      </div>
    </div>
  );
};

/** Three bouncing dots shown while the other person is typing. */
export const TypingBubble = () => (
  <div className="flex my-2 mx-2 justify-start" aria-live="polite">
    <div className="bg-white shadow rounded-xl px-4 py-3 flex items-center gap-1" aria-label="Typing">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-2 rounded-full bg-gray animate-bounce"
          style={{ animationDelay: `${delay}ms` }}
          aria-hidden="true"
        />
      ))}
    </div>
  </div>
);

export default Message;
