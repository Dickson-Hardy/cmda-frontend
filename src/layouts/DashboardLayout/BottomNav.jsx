import { Link, useLocation } from "react-router-dom";
import { isNavActive } from "~/constants/navigation";
import { classNames } from "~/utilities/classNames";

/** Phone tab bar: the same five tabs as the mobile app. */
const BottomNav = ({ navLinks }) => {
  const { pathname } = useLocation();

  return (
    <div className="block md:hidden fixed bottom-0 left-0 z-20 w-full bg-primary shadow-lg pb-safe-area">
      <nav className="flex h-16 w-full items-stretch font-medium" aria-label="Main navigation">
        {navLinks.map((item) => {
          const active = isNavActive(item, pathname);
          return (
            <Link
              key={item.title}
              to={item.link}
              aria-current={active ? "page" : undefined}
              data-tutorial={`bottomnav-${item.tutorial}`}
              className={classNames(
                "inline-flex min-w-0 flex-1 basis-0 flex-col items-center justify-center gap-1 px-1 transition-all",
                "hover:bg-white hover:text-primary focus-visible:ring-2 focus-visible:ring-white/70",
                active ? "bg-white text-primary" : "text-white"
              )}
            >
              <span className="text-xl leading-none" aria-hidden="true">
                {item.icon}
              </span>
              <span className="block w-full truncate text-center text-[11px] font-semibold leading-tight sm:text-xs">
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
