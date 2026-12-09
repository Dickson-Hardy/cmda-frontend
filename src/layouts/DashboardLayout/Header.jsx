import { useState } from "react";
import { useSelector } from "react-redux";
import { NavLink, useNavigate } from "react-router-dom";
import { BsGlobe } from "react-icons/bs";
import { FaUserDoctor, FaUserGraduate } from "react-icons/fa6";
import icons from "~/assets/js/icons";
import ConfirmationModal from "~/components/Global/ConfirmationModal/ConfirmationModal";
import Dropdown from "~/components/Global/Dropdown/DropDown";
import StatusEditorModal from "~/components/Global/StatusEditor/StatusEditor";
import { useMyStatus } from "~/components/Global/StatusEditor/statusUtils";
import { useLogout } from "~/hooks/useLogout";
import { classNames } from "~/utilities/classNames";

const iconButtonClass =
  "relative inline-flex items-center justify-center min-h-11 min-w-11 text-2xl text-primary rounded-lg hover:bg-onPrimary focus-visible:ring-2 focus-visible:ring-primary/40";

const badgeClass =
  "absolute inline-flex items-center justify-center min-w-5 h-5 px-1 text-[10px] font-bold text-white bg-primary border-2 border-white rounded-full top-0.5 end-0.5";

const roleIcon = (role) =>
  role === "Student" ? <FaUserGraduate /> : role === "Doctor" ? <FaUserDoctor /> : <BsGlobe />;

const roleLabel = (role) => (role === "GlobalNetwork" ? "Global Network" : role);

const menuItemClass = ({ isActive }) =>
  classNames(
    "flex items-center gap-3 px-5 py-2.5 border-t font-medium transition-all",
    isActive ? "bg-onPrimary text-primary" : "text-ink hover:bg-onPrimary"
  );

/** Same layout as the mobile app header: you on the left, messages and notifications on the right. */
const Header = ({ unreadMessagesCount, unreadNotificationCount }) => {
  const navigate = useNavigate();
  const logout = useLogout();
  const user = useSelector((state) => state.auth.user);
  const { cartItems } = useSelector((state) => state.cart);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const { statusText } = useMyStatus();

  const fullName = user?.fullName || [user?.firstName, user?.middleName, user?.lastName].filter(Boolean).join(" ");

  return (
    <header className="bg-white fixed left-0 right-0 md:left-60 top-safe z-50 shadow">
      <nav className="flex items-center gap-1 md:gap-2 px-3 md:px-6 py-2.5" aria-label="Account and alerts">
        <Dropdown
          className="!left-0 !right-auto"
          toggleElement={
            <button
              type="button"
              aria-label="Account menu"
              data-tutorial="nav-profile"
              className="flex items-center gap-2.5 min-w-0 max-w-full rounded-xl pr-2 text-left hover:bg-onPrimary focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  className="bg-onPrimary object-cover rounded-full h-12 w-12 flex-shrink-0"
                />
              ) : (
                <span className="h-12 w-12 flex-shrink-0 bg-onPrimary rounded-full inline-flex items-center justify-center text-3xl text-primary">
                  {icons.person}
                </span>
              )}
              <span className="min-w-0">
                <span className="block font-semibold text-ink capitalize truncate">{fullName || "Member"}</span>
                <span className="flex items-center gap-1.5 text-sm text-gray-dark">
                  <span className="text-primary" aria-hidden="true">
                    {roleIcon(user?.role)}
                  </span>
                  {roleLabel(user?.role)}
                </span>
              </span>
            </button>
          }
        >
          <ul className="w-64 rounded-2xl text-sm pt-2 pb-2 bg-white shadow-lg border border-gray/20">
            <li className="py-2 px-5">
              <p className="font-semibold truncate">{fullName || "Member"}</p>
              <p className="text-xs text-gray truncate">{user?.email || "----"}</p>
            </li>
            <li>
              <NavLink to="/dashboard/profile" className={menuItemClass}>
                <span className="text-lg" aria-hidden="true">
                  {icons.person}
                </span>
                View profile
              </NavLink>
            </li>
            <li>
              <button
                type="button"
                className="flex w-full gap-3 items-center text-left text-ink border-t px-5 py-2.5 hover:bg-onPrimary transition-all"
                onClick={() => setStatusOpen(true)}
              >
                <span className="text-lg" aria-hidden="true">
                  {icons.message}
                </span>
                <span className="min-w-0">
                  <span className="block font-medium">{statusText ? "Edit status" : "Set a status"}</span>
                  {statusText ? <span className="block text-xs text-gray truncate">{statusText}</span> : null}
                </span>
              </button>
            </li>
            <li>
              <NavLink to="/dashboard/settings" className={menuItemClass}>
                <span className="text-lg" aria-hidden="true">
                  {icons.settings}
                </span>
                Settings
              </NavLink>
            </li>
            <li>
              <button
                type="button"
                className="flex w-full gap-3 items-center text-error border-t px-5 py-2.5 hover:bg-onPrimary transition-all"
                onClick={() => setLogoutOpen(true)}
              >
                <span className="text-lg" aria-hidden="true">
                  {icons.logout}
                </span>
                Logout
              </button>
            </li>
          </ul>
        </Dropdown>

        <div className="flex-1" />

        {cartItems.length ? (
          <button
            type="button"
            aria-label={`Shopping cart, ${cartItems.length} items`}
            className={iconButtonClass}
            onClick={() => navigate("/dashboard/store/cart")}
          >
            {icons.cart}
            <span className={classNames(badgeClass, "bg-secondary")}>{cartItems.length}</span>
          </button>
        ) : null}
        <button
          type="button"
          aria-label={unreadMessagesCount ? `Messages, ${unreadMessagesCount} unread` : "Messages"}
          data-tutorial="nav-messaging"
          className={iconButtonClass}
          onClick={() => navigate("/dashboard/messaging")}
        >
          {icons.message}
          {unreadMessagesCount ? <span className={badgeClass}>{unreadMessagesCount}</span> : null}
        </button>
        <button
          type="button"
          aria-label={unreadNotificationCount ? `Notifications, ${unreadNotificationCount} unread` : "Notifications"}
          className={iconButtonClass}
          onClick={() => navigate("/dashboard/notifications")}
        >
          {icons.bell}
          {unreadNotificationCount ? <span className={badgeClass}>{unreadNotificationCount}</span> : null}
        </button>
      </nav>

      <StatusEditorModal isOpen={statusOpen} onClose={() => setStatusOpen(false)} />

      <ConfirmationModal
        isOpen={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        icon={<span>{icons.logout}</span>}
        title="Log out of CMDA?"
        subtitle="You'll need to sign in again to access your account."
        mainAction={async () => {
          await logout();
          setLogoutOpen(false);
        }}
        mainActionText="Log out"
      />
    </header>
  );
};

export default Header;
