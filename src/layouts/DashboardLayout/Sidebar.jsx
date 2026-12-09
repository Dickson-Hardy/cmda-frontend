import { Link, useLocation } from "react-router-dom";
import Logo from "~/components/Global/Logo/Logo";
import { isNavActive } from "~/constants/navigation";
import { classNames } from "~/utilities/classNames";

/** Desktop rail: the mobile app's five tabs, stacked. Phones use the bottom tab bar instead. */
const Sidebar = ({ navLinks = [] }) => {
  const { pathname } = useLocation();

  return (
    <aside className="hidden md:block shadow-md p-4 pt-safe-header pb-safe-area fixed inset-y-0 left-0 w-60 bg-primary overflow-y-auto z-30">
      <Link to="/dashboard" className="block bg-white rounded-xl p-2 mb-6" aria-label="CMDA Nigeria home">
        <Logo className="w-auto h-11 mx-auto" />
      </Link>
      <nav aria-label="Main navigation">
        <ul className="space-y-2">
          {navLinks.map((item) => {
            const active = isNavActive(item, pathname);
            return (
              <li key={item.title}>
                <Link
                  to={item.link}
                  aria-current={active ? "page" : undefined}
                  data-tutorial={`nav-${item.tutorial}`}
                  className={classNames(
                    "flex items-center gap-4 px-4 py-3 text-sm font-semibold rounded-lg transition-all focus-visible:ring-2 focus-visible:ring-white/70",
                    active ? "bg-white text-primary" : "text-white hover:bg-onPrimary/20"
                  )}
                >
                  <span className="text-xl" aria-hidden="true">
                    {item.icon}
                  </span>
                  {item.title}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;
