import { Link, useLocation } from "react-router-dom";
import { isNavActive } from "~/constants/navigation";
import { classNames } from "~/utilities/classNames";

/**
 * Phone tab bar, docked at the bottom: the same five tabs as the mobile app.
 * Idle tabs show an outline icon in grey; the active tab shows the filled icon in purple on a soft pill.
 */
const BottomNav = ({ navLinks }) => {
  const { pathname } = useLocation();

  return (
    <div className="block md:hidden fixed bottom-0 left-0 z-20 w-full bg-white border-t border-gray-light shadow-[0_-2px_12px_rgba(0,0,0,0.04)] pb-safe-area">
      <nav className="flex h-16 w-full items-stretch" aria-label="Main navigation">
        {navLinks.map((item) => {
          const active = isNavActive(item, pathname);
          return (
            <Link
              key={item.title}
              to={item.link}
              aria-current={active ? "page" : undefined}
              data-tutorial={`bottomnav-${item.tutorial}`}
              className={classNames(
                "group inline-flex min-w-0 flex-1 basis-0 flex-col items-center justify-center gap-1 px-1",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-inset",
                active ? "text-primary" : "text-gray-dark hover:text-primary"
              )}
            >
              <span
                className={classNames(
                  "flex h-8 w-14 items-center justify-center rounded-full text-[22px] leading-none transition-colors",
                  active ? "bg-primary/10" : "group-hover:bg-primary/5"
                )}
                aria-hidden="true"
              >
                {active ? item.activeIcon || item.icon : item.icon}
              </span>
              <span
                className={classNames(
                  "block w-full truncate text-center text-[11px] leading-tight",
                  active ? "font-bold" : "font-medium"
                )}
              >
                {item.title}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default BottomNav;
