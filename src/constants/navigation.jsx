import {
  IoBook,
  IoBookOutline,
  IoCalendar,
  IoCalendarOutline,
  IoGrid,
  IoGridOutline,
  IoHome,
  IoHomeOutline,
  IoWallet,
  IoWalletOutline,
} from "react-icons/io5";

// One icon family for every tab: outline when idle, filled when active (same set as the mobile app).

/**
 * Main navigation, matching the mobile app's five tabs.
 * `match` lists the pages that belong to each tab, so the tab stays highlighted inside them
 * (like the app's tab stacks: members, messages, volunteering and faith entries live under Home).
 */
export const NAV_LINKS = [
  {
    title: "Home",
    link: "/dashboard",
    icon: <IoHomeOutline />,
    activeIcon: <IoHome />,
    tutorial: "home",
    match: [
      "/dashboard/members",
      "/dashboard/messaging",
      "/dashboard/jobs",
      "/dashboard/faith-entry",
      "/dashboard/notifications",
    ],
  },
  {
    title: "Events",
    link: "/dashboard/events",
    icon: <IoCalendarOutline />,
    activeIcon: <IoCalendar />,
    tutorial: "events",
    match: ["/dashboard/conferences"],
  },
  {
    title: "Resources",
    link: "/dashboard/resources",
    icon: <IoBookOutline />,
    activeIcon: <IoBook />,
    tutorial: "resources",
    match: [],
  },
  {
    title: "Payment",
    link: "/dashboard/payments",
    icon: <IoWalletOutline />,
    activeIcon: <IoWallet />,
    tutorial: "payments",
    match: [],
  },
  {
    title: "More",
    link: "/dashboard/more",
    icon: <IoGridOutline />,
    activeIcon: <IoGrid />,
    tutorial: "more",
    match: [
      "/dashboard/profile",
      "/dashboard/edit-profile",
      "/dashboard/store",
      "/dashboard/settings",
      "/dashboard/update-password",
    ],
  },
];

/** True when `pathname` belongs to the tab. */
export const isNavActive = (item, pathname) => {
  const within = (base) => pathname === base || pathname.startsWith(`${base}/`);
  if (item.link === "/dashboard")
    return pathname === "/dashboard" || pathname === "/dashboard/" || item.match.some(within);
  return within(item.link) || item.match.some(within);
};
