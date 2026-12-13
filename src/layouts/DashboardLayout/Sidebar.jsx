import { Link, useLocation } from "react-router-dom";
import Logo from "~/components/Global/Logo/Logo";
import { isNavActive } from "~/constants/navigation";
import { classNames } from "~/utilities/classNames";

/**
 * Desktop rail: the mobile app's five tabs, stacked, in the same style as the phone tab bar
 * (outline icons when idle, filled purple icon on a soft pill when active). Phones use the bottom bar.
 */
const Sidebar = ({ navLinks = [] }) => {
  const { pathname } = useLocation();

  return (
    <aside className="hidden md:block p-4 pt-safe-header pb-safe-area fixed inset-y-0 left-0 w-60 bg-white border-r border-gray-light overflow-y-auto z-30">
      <Link to="/dashboard" className="block rounded-xl p-2 mb-6" aria-label="CMDA Nigeria home">
        <Logo className="w-auto h-11 mx-auto" />
      </Link>
      <nav aria-label="Main navigation">
        <ul className="space-y-1">
          {navLinks.map((item) => {
            const active = isNavActive(item, pathname);
            return (
              <li key={item.title}>
                <Link
                  to={item.link}
                  aria-current={active ? "page" : undefined}
                  data-tutorial={`nav-${item.tutorial}`}
                  className={classNames(
                    "flex items-center gap-3 px-4 py-3 text-sm rounded-full transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                    active
                      ? "bg-primary/10 text-primary font-bold"
                      : "text-gray-dark font-medium hover:bg-primary/5 hover:text-primary"
                  )}
                >
                  <span className="text-[22px] leading-none" aria-hidden="true">
                    {active ? item.activeIcon || item.icon : item.icon}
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
