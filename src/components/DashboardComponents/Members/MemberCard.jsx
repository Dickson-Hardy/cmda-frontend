import { Link, useNavigate } from "react-router-dom";
import MemberAvatar from "~/components/Global/MemberAvatar/MemberAvatar";
import { classNames } from "~/utilities/classNames";
import convertToCapitalizedWords from "~/utilities/convertToCapitalizedWords";

const MemberCard = ({ width = 240, fullName, id, memId, avatar, role, region, statusText, className }) => {
  const navigate = useNavigate();

  return (
    <div
      className={classNames("bg-white border rounded-xl hover:shadow pt-4 flex flex-col", className)}
      style={{ width }}
    >
      <div className="flex justify-center">
        <MemberAvatar src={avatar} name={fullName} role={role} className="size-20" iconClassName="text-4xl" />
      </div>

      <div className="text-center px-2 mt-2 flex-1">
        <h2 className="text-sm font-bold mb-1.5 truncate">{fullName}</h2>
        {statusText ? (
          <p className="text-xs text-muted italic line-clamp-2 mb-1.5" title={statusText}>
            &ldquo;{statusText}&rdquo;
          </p>
        ) : null}
        <span
          className={classNames(
            "px-2 py-1 capitalize text-xs font-semibold rounded-3xl",
            role === "Doctor"
              ? "bg-onPrimary text-primary"
              : role?.includes("Global")
                ? "bg-onTertiary text-tertiary"
                : "bg-onSecondary text-secondary"
          )}
        >
          {convertToCapitalizedWords(role)}
        </span>
        <p className="text-gray-dark text-xs mt-2 capitalize truncate">{region}</p>
      </div>
      <hr className="mt-3" />
      <div className="flex bg-gray-light/40 rounded-b-xl">
        <Link
          to={`/dashboard/members/${memId}`}
          className="text-center w-1/2 py-2 px-2 text-xs text-primary hover:bg-onPrimary hover:underline font-semibold"
        >
          View Profile
        </Link>
        <div className="border"></div>
        <button
          type="button"
          onClick={() => navigate(`/dashboard/messaging?id=${id}`)}
          className="text-center w-1/2 py-2 px-2 text-xs text-primary hover:bg-onPrimary hover:underline font-semibold"
        >
          Message
        </button>
      </div>
    </div>
  );
};

export default MemberCard;
