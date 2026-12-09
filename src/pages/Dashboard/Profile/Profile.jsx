import icons from "~/assets/js/icons";
import Button from "~/components/Global/Button/Button";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import ProfileImageUpdate from "~/components/DashboardComponents/ProfileTabContents/ProfileImageUpdate";
import Chip from "~/components/Global/Chip/Chip";
import { useEffect, useState } from "react";
import formatDate from "~/utilities/fomartDate";
import { selectAuth, setUser } from "~/redux/features/auth/authSlice";
import { useGetAllTrainingsQuery, useGetRegisteredEventsQuery } from "~/redux/api/events/eventsApi";
import StatusChip from "~/components/Global/StatusChip/StatusChip";
import Table from "~/components/Global/Table/Table";
import TransitionModal from "~/components/DashboardComponents/Members/TransitionModal";
import PaymentIntents from "~/components/DashboardComponents/Payments/PaymentIntents";
import {
  useCreateUpdateTransitionMutation,
  useGetProfileQuery,
  useGetTransitionQuery,
} from "~/redux/api/profile/profileApi";
import { toast } from "react-toastify";
import { useTutorial } from "~/components/Tutorial/TutorialContext";
import LifetimeMemberStatus from "~/components/Global/LifetimeMemberStatus/LifetimeMemberStatus";
import { getApiErrorMessage } from "~/utilities/getApiErrorMessage";
import { useGetSubscriptionStatusQuery } from "~/redux/api/payments/subscriptionApi";
import { formatCurrency } from "~/utilities/formatCurrency";
import { ProfileStatus } from "~/components/Global/StatusEditor/StatusEditor";

const DashboardProfilePage = () => {
  const { user } = useSelector(selectAuth);
  const isGlobalMember = user?.role === "GlobalNetwork";
  const { data: subscriptionStatus, isLoading: isLoadingSubscriptionStatus } = useGetSubscriptionStatusQuery(
    undefined,
    {
      skip: user?.role !== "GlobalNetwork",
    }
  );
  const subscriptionComplete =
    user?.role === "GlobalNetwork" && !user?.hasLifetimeMembership ? subscriptionStatus?.isFullyPaid : user?.subscribed;
  const isSubscriptionActionDisabled = Boolean(subscriptionComplete || (isGlobalMember && isLoadingSubscriptionStatus));
  const { restartTutorial } = useTutorial();
  const socialLinks = Array.isArray(user?.socials)
    ? user.socials
    : Object.entries(user?.socials || {}).map(([name, link]) => ({ name, link }));
  const isTrainingCompleted = (training) =>
    training?.completedUsers?.some(
      (completedUser) => String(completedUser?._id || completedUser) === String(user?._id)
    );

  const [openTransit, setOpenTransit] = useState(false);
  const { data: allTrainings, isLoading: isLoadingTrainings } = useGetAllTrainingsQuery(
    { membersGroup: user.role },
    { refetchOnMountOrArgChange: true }
  );
  const { data: registeredEvents, isLoading: isLoadingEvents } = useGetRegisteredEventsQuery({ page: 1, limit: 100 });
  const eventActivity = (registeredEvents?.items || []).map((event) => ({
    ...event,
    activityStatus: new Date(event.eventDateTime).getTime() < Date.now() ? "Past" : "Registered",
  }));

  const { data: transitionInfo } = useGetTransitionQuery(null, { refetchOnMountOrArgChange: true });
  const [postTransition, { isLoading: isTransiting }] = useCreateUpdateTransitionMutation();

  const { data: myProfile } = useGetProfileQuery(null, { refetchOnMountOrArgChange: true });
  const dispatch = useDispatch();

  useEffect(() => {
    if (myProfile && myProfile?.email) {
      dispatch(setUser(myProfile));
    }
  }, [myProfile, dispatch]);

  const COLUMNS = [
    { header: "Training Name", accessor: "name" },
    { header: "Status", accessor: "status" },
  ];
  const formattedColumns = COLUMNS.map((col) => ({
    ...col,
    cell: (info) => {
      const [value, item] = [info.getValue(), info.row.original];
      return col.accessor === "name" ? (
        <span className="capitalize">{value}</span>
      ) : col.accessor === "status" ? (
        <StatusChip status={isTrainingCompleted(item) ? "completed" : "pending"} />
      ) : (
        value || "--"
      );
    },
    enableSorting: false,
  }));
  const eventColumns = [
    { header: "Event", accessor: "name" },
    {
      header: "Date",
      accessor: "eventDateTime",
      cell: (info) => formatDate(info.getValue()).date,
    },
    {
      header: "Status",
      accessor: "activityStatus",
    },
  ];

  const navigate = useNavigate();

  const handleTransit = (payload) => {
    const body = {
      ...payload,
      ...(user.role === "Doctor" ? { specialty: user.specialty, licenseNumber: user.licenseNumber } : {}),
    };
    postTransition(body)
      .unwrap()
      .then(() => {
        toast.success("Transition info updated successfully");
        setOpenTransit(false);
      })
      .catch((error) => {
        toast.error(getApiErrorMessage(error, "Unable to update transition information. Please try again."));
      });
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap justify-end gap-2">
        <Button
          icon={subscriptionComplete ? icons.checkAlt : null}
          label={
            subscriptionComplete
              ? "Year Fully Paid"
              : isGlobalMember && isLoadingSubscriptionStatus
                ? "Loading Balance..."
                : isGlobalMember
                  ? "Pay Subscription"
                  : "Subscribe Now"
          }
          color={subscriptionComplete ? "secondary" : "primary"}
          disabled={isSubscriptionActionDisabled}
          onClick={() => navigate("/dashboard/payments")}
        />
        {["Student", "Doctor"].includes(user?.role) ? (
          <Button
            label={
              transitionInfo
                ? "Transition in Progress"
                : `Transit to ${user.role === "Student" ? "Doctor" : "Global Network"}`
            }
            onClick={() => setOpenTransit(true)}
          />
        ) : null}
      </div>

      <section className="flex gap-6 flex-col md:flex-row mb-6">
        <div className="w-full md:w-1/2 bg-white rounded-xl p-4 md:px-4 md:py-8 shadow">
          <div className="w-full flex flex-col md:flex-row h-full items-center gap-3 md:gap-6">
            <ProfileImageUpdate />
            <div className="flex flex-col justify-between h-full w-full">
              <h3 className="capitalize font-semibold text-lg mb-4">{user?.fullName || "No Name"}</h3>
              <ProfileStatus />
              <p className="text-sm font-medium mb-4">
                <span className="text-gray">ID: </span> {user?.membershipId}
              </p>
              <div className="text-sm mb-4 font-medium flex flex-wrap items-center gap-2">
                <span className="text-gray">Type:</span>
                <Chip
                  className="capitalize text-xs !h-7 !rounded-full"
                  color={user?.role === "Student" ? "secondary" : user?.role === "Doctor" ? "primary" : "tertiary"}
                  label={user?.role}
                />
                {user?.hasLifetimeMembership ? (
                  <LifetimeMemberStatus membershipType={user?.lifetimeMembershipType} compact />
                ) : null}
              </div>
              <p className="text-sm font-medium mb-4">
                <span className="text-gray">Chapter/Region: </span> {user?.region}
              </p>
              {subscriptionStatus?.annualTarget ? (
                <div className="mb-4 rounded-lg border border-primary/20 bg-onPrimary p-3 text-sm">
                  <p className="font-semibold">{subscriptionStatus.subscriptionYear} subscription</p>
                  <p className="mt-1 text-gray-700">
                    {formatCurrency(subscriptionStatus.paidAmount, subscriptionStatus.currency)} paid ·{" "}
                    {formatCurrency(subscriptionStatus.remainingAmount, subscriptionStatus.currency)} remaining
                  </p>
                </div>
              ) : null}
              <p className="text-sm font-medium mb-4">
                <span className="text-gray">Leadership Position: </span> {user?.leadershipPosition || "--"}
              </p>
              <p className="text-sm font-medium mb-4">
                <span className="text-gray">Email: </span> {user?.email}
              </p>
              <p className="text-sm font-medium mb-4">
                <span className="text-gray">Phone: </span> {user?.phone || "---"}
              </p>
              <div className="flex gap-2">
                {socialLinks.map((item) => (
                  <a
                    key={item.name}
                    href={item.link?.startsWith("http") ? item.link : "https://" + item.link}
                    className="bg-gray-light rounded-full text-lg h-9 w-9 inline-flex justify-center items-center hover:text-primary cursor-pointer"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {icons[item.name]}
                  </a>
                ))}
              </div>
              <div className="flex justify-between items-center text-sm">
                {/* Restart Tutorial Button - Requirements: 6.1, 6.2, 6.3 */}
                <button
                  onClick={restartTutorial}
                  className="text-gray-600 hover:text-primary font-medium flex items-center gap-1.5 transition-colors"
                  aria-label="Restart the dashboard tutorial"
                >
                  <span className="text-base">{icons.clockCounter}</span>
                  <span>Restart Tutorial</span>
                </button>
                <Link to="/dashboard/edit-profile" className="text-primary font-semibold underline">
                  Edit Profile
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full md:w-1/2 bg-white rounded-xl p-4 flex flex-col md:px-4 md:py-8 shadow">
          <h3 className="mb-2 text-base font-semibold">About Me</h3>
          <p className="text-gray-dark text-sm font-medium mb-4">{user?.bio}</p>
          <p className="text-sm font-medium mb-4">
            <span className="text-gray">Date of Birth: </span>{" "}
            {user?.dateOfBirth ? formatDate(user.dateOfBirth).date : "--/--/----"}
          </p>
          <p className="text-sm font-medium mb-4 capitalize">
            <span className="text-gray">Gender: </span> {user?.gender}
          </p>
          {user.role === "Student" ? (
            <>
              <p className="text-sm font-medium mb-4">
                <span className="text-gray">Admission Year: </span> {user?.admissionYear}
              </p>
              <p className="text-sm font-medium mb-4">
                <span className="text-gray">Current Year: </span> {user?.yearOfStudy}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-medium mb-4">
                <span className="text-gray">Specialty: </span> {user?.specialty}
              </p>
              <p className="text-sm font-medium mb-4">
                <span className="text-gray">License Number: </span> {user?.licenseNumber}
              </p>
              <p className="text-sm font-medium mb-4">
                <span className="text-gray">Years of Experience: </span> {user?.yearsOfExperience || "N/A"}
              </p>
            </>
          )}
          <div className="flex justify-end mt-auto text-sm">
            <Link to="/dashboard/edit-profile" className="text-primary font-semibold underline">
              Edit Profile
            </Link>
          </div>
        </div>
      </section>

      {/* Payment Intents Section */}
      <section className="my-8">
        <PaymentIntents />
      </section>

      <section className="my-8 flex flex-col md:flex-row gap-8">
        <div className="w-full bg-white rounded-2xl shadow pt-2">
          <div className="w-full  px-4 py-4">
            <h3 className="text-base font-bold mb-4">Training Records</h3>
            <Table
              tableData={allTrainings || []}
              tableColumns={formattedColumns}
              loading={isLoadingTrainings}
              showPagination={allTrainings?.length > 10}
            />
          </div>
        </div>

        <div className="w-full bg-white rounded-2xl shadow pt-2">
          <div className="w-full px-4 py-4">
            <h3 className="text-base font-bold mb-4">Event Activity</h3>
            <Table
              tableData={eventActivity}
              tableColumns={eventColumns}
              loading={isLoadingEvents}
              showPagination={false}
            />
          </div>
        </div>

        {/* <div className="w-full md:w-1/3 bg-white shadow px-4 py-4 rounded-xl">
          <h3 className="text-base font-bold mb-2">Community Statistics</h3>
          <ul className="space-y-4 capitalize">
            <li className="flex items-center gap-4">
              <span className="h-14 w-14 rounded-xl inline-flex items-center justify-center bg-black/10 text-ink text-2xl">
                {icons.calendar}
              </span>
              <div>
                <span className="font-bold text-lg">0</span>
                <p className="text-xs text-gray-dark">Total events attended</p>
              </div>
            </li>
            <li className="flex items-center gap-4">
              <span className="h-14 w-14 rounded-xl inline-flex items-center justify-center bg-onPrimary text-primary text-2xl">
                {icons.person}
              </span>
              <div>
                <span className="font-bold text-lg">
                  {allTrainings?.filter(isTrainingCompleted).length}
                </span>
                <p className="text-xs text-gray-dark">Total trainings attended</p>
              </div>
            </li>
            <li className="flex items-center gap-4">
              <span className="h-14 w-14 rounded-xl inline-flex items-center justify-center bg-onTertiary text-tertiary text-2xl">
                {icons.file}
              </span>
              <div>
                <span className="font-bold text-lg">0</span>
                <p className="text-xs text-gray-dark">Total times volunteered</p>
              </div>
            </li>
          </ul>
        </div> */}
      </section>

      <TransitionModal
        isOpen={openTransit}
        transition={transitionInfo}
        onClose={() => setOpenTransit(false)}
        onSubmit={handleTransit}
        loading={isTransiting}
      />
    </div>
  );
};

export default DashboardProfilePage;
