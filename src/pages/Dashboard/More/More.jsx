import { useState } from "react";
import { Link } from "react-router-dom";
import {
  MdChevronRight,
  MdLockOutline,
  MdOutlineFeedback,
  MdOutlineSettings,
  MdPersonOutline,
  MdStorefront,
} from "react-icons/md";
import icons from "~/assets/js/icons";
import ConfirmationModal from "~/components/Global/ConfirmationModal/ConfirmationModal";
import { useLogout } from "~/hooks/useLogout";

// Same options, order and wording as the mobile app's "More Options" screen.
const OPTIONS = [
  { title: "My Profile", to: "/dashboard/profile", icon: <MdPersonOutline /> },
  { title: "Store", to: "/dashboard/store", icon: <MdStorefront />, tutorial: "nav-store" },
  { title: "Settings", to: "/dashboard/settings", icon: <MdOutlineSettings /> },
  { title: "Security", to: "/dashboard/update-password", icon: <MdLockOutline /> },
  { title: "Complaints & feedback", to: "/support", icon: <MdOutlineFeedback /> },
];

const rowClass =
  "flex items-center gap-4 w-full rounded-xl bg-white px-4 py-4 shadow-sm border border-gray/10 text-left transition hover:bg-onPrimary focus-visible:ring-2 focus-visible:ring-primary/40";

const DashboardMorePage = () => {
  const logout = useLogout();
  const [logoutOpen, setLogoutOpen] = useState(false);

  return (
    <div className="max-w-2xl pb-6">
      <h1 className="text-2xl font-bold text-ink mb-4">More Options</h1>
      <ul className="flex flex-col gap-3">
        {OPTIONS.map((option) => (
          <li key={option.title}>
            <Link to={option.to} className={rowClass} data-tutorial={option.tutorial}>
              <span className="text-2xl text-primary" aria-hidden="true">
                {option.icon}
              </span>
              <span className="flex-1 text-base font-medium text-gray-dark">{option.title}</span>
              <span className="text-xl text-gray" aria-hidden="true">
                <MdChevronRight />
              </span>
            </Link>
          </li>
        ))}
        <li>
          <button type="button" className={rowClass} onClick={() => setLogoutOpen(true)}>
            <span className="text-2xl text-error" aria-hidden="true">
              {icons.logout}
            </span>
            <span className="flex-1 text-base font-medium text-error">Logout</span>
          </button>
        </li>
      </ul>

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
    </div>
  );
};

export default DashboardMorePage;
