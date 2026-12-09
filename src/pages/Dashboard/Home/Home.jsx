import { useState } from "react";
import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import icons from "~/assets/js/icons";
import doctorPng from "~/assets/images/cheerful-doctor.png";
import Volunteer from "~/components/DashboardComponents/Volunteer/Volunteer";
import Button from "~/components/Global/Button/Button";
import Switch from "~/components/Global/FormElements/Switch/Switch";
import TextArea from "~/components/Global/FormElements/TextArea/TextArea";
import FormError from "~/components/Global/FormElements/FormError";
import Loading from "~/components/Global/Loading/Loading";
import Modal from "~/components/Global/Modal/Modal";
import MemberAvatar from "~/components/Global/MemberAvatar/MemberAvatar";
import LifetimeMemberStatus from "~/components/Global/LifetimeMemberStatus/LifetimeMemberStatus";
import { useGetAllEventsQuery } from "~/redux/api/events/eventsApi";
import {
  useCreateFaithEntryMutation,
  useGetAllFaithEntriesQuery,
} from "~/redux/api/prayerTestimonies/prayerTestimoniesApi";
import MemberCard from "~/components/DashboardComponents/Members/MemberCard";
import { useGetVolunteerJobsQuery } from "~/redux/api/volunteer/volunteerApi";
import { useGetAllUsersQuery } from "~/redux/api/user/userApi";
import { useGetLatestDevotionalQuery } from "~/redux/api/devotionals/devotionalsApi";
import { useGetAllResourcesQuery } from "~/redux/api/resources/resourcesApi";
import { StatusPrompt } from "~/components/Global/StatusEditor/StatusEditor";
import { selectAuth } from "~/redux/features/auth/authSlice";
import { classNames } from "~/utilities/classNames";
import { fromNow } from "~/utilities/timeFromNow";

const FAITH_CATEGORIES = ["Testimony", "Prayer Request", "Comment"];

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";

// Section titles and order follow the mobile app's Home screen.
const SectionHeader = ({ title, subtitle, to, linkLabel = "See all", children }) => (
  <div className="flex justify-between items-center gap-2 mb-3">
    <div className="min-w-0">
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {subtitle ? <p className="text-xs text-muted">{subtitle}</p> : null}
    </div>
    <div className="flex items-center gap-2 flex-shrink-0">
      {to ? (
        <Link to={to} className="text-sm text-primary font-semibold hover:underline">
          {linkLabel}
        </Link>
      ) : null}
      {children}
    </div>
  </div>
);

const FAITH_STYLES = {
  Testimony: "bg-secondary/15 text-secondary",
  "Prayer Request": "bg-primary/15 text-primary",
  Comment: "bg-tertiary/15 text-tertiary",
};

const SectionEmpty = ({ children }) => <p className="text-sm text-muted bg-surface rounded-xl px-4 py-3">{children}</p>;

// Compact preview tile: first two show on phones, up to four on larger screens.
const PreviewTile = ({ to, image, title, meta, index }) => (
  <Link
    to={to}
    className={classNames(
      "bg-white border rounded-xl overflow-hidden hover:shadow transition focus-visible:ring-2 focus-visible:ring-primary/40",
      index >= 2 && "hidden md:block"
    )}
  >
    <div className="aspect-[16/9] bg-onPrimary">
      {image ? <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" /> : null}
    </div>
    <div className="p-3">
      <p className="text-sm font-semibold text-ink line-clamp-2">{title}</p>
      {meta ? <p className="text-xs text-muted mt-1 truncate">{meta}</p> : null}
    </div>
  </Link>
);

const DashboardHomePage = () => {
  const { user } = useSelector(selectAuth);
  const navigate = useNavigate();
  const [devotionalOpen, setDevotionalOpen] = useState(false);
  const [faithOpen, setFaithOpen] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({ mode: "onTouched" });

  const { data: devotional, isLoading: loadingVerse } = useGetLatestDevotionalQuery();
  const { data: allResources, isLoading: loadingRes } = useGetAllResourcesQuery({ page: 1, limit: 4 });
  const { data: events, isLoading: loadingEvents } = useGetAllEventsQuery({
    page: 1,
    limit: 4,
    membersGroup: user.role,
  });
  const { data: jobs, isLoading: loadingJobs } = useGetVolunteerJobsQuery({ page: 1, limit: 2 });
  const { data: allUsers, isLoading: loadingUsers } = useGetAllUsersQuery({ page: 1, limit: 12 });
  const { data: statuses, isLoading: loadingStatuses } = useGetAllUsersQuery({
    page: 1,
    limit: 6,
    withStatus: true,
  });
  const { data: faithEntries, isLoading: loadingFaith } = useGetAllFaithEntriesQuery({ page: 1, limit: 6 });
  const [createFaithEntry, { isLoading: isCreatingPrayer }] = useCreateFaithEntryMutation();

  const otherMembers = allUsers?.items?.filter((member) => member._id !== user?._id) || [];
  const statusUpdates = statuses?.items?.filter((member) => member._id !== user?._id) || [];

  const handleCreatePrayer = (payload) => {
    createFaithEntry({ ...payload, isAnonymous: payload.isAnonymous || false })
      .unwrap()
      .then(() => {
        toast.success(`Your ${payload.category.toLowerCase()} has been shared`);
        reset();
        setFaithOpen(false);
      });
  };

  const selectedCategory = watch("category");

  return (
    <div className="flex flex-col gap-6 max-w-screen-xl pb-20">
      {/* pb-20 keeps the last cards clear of the floating Help & feedback button */}
      {/* Membership status: one line, not a paragraph */}
      {!user.subscribed ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-error/40 bg-error/10 px-4 py-2.5 text-sm text-error"
        >
          <span className="font-semibold flex-1">No active subscription. Some member features are locked.</span>
          <button
            type="button"
            className="font-bold underline whitespace-nowrap"
            onClick={() => navigate("/dashboard/payments")}
          >
            Subscribe
          </button>
        </div>
      ) : user.hasLifetimeMembership ? (
        <LifetimeMemberStatus membershipType={user.lifetimeMembershipType} className="w-full sm:w-auto" />
      ) : null}

      {/* Welcome and daily nugget: compact hero */}
      <section
        className="rounded-2xl bg-cover bg-center overflow-hidden"
        style={{ backgroundImage: `url(${doctorPng})` }}
        data-tutorial="home-section"
      >
        <div className="bg-primaryContainer/80 text-white p-5 md:p-6 flex flex-col md:flex-row md:items-end gap-4">
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-xl md:text-2xl">Welcome, {user?.firstName}</h2>
            {loadingVerse ? (
              <Loading height={28} width={28} className="mt-3" />
            ) : devotional?.keyVerseContent ? (
              <div className="mt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-onPrimaryContainer">Daily nugget</p>
                <p className="text-sm font-medium mt-1 line-clamp-3">{devotional.keyVerseContent}</p>
                <p className="text-xs mt-1 text-onPrimaryContainer">{devotional.keyVerse}</p>
              </div>
            ) : null}
          </div>
          {devotional ? (
            <button
              type="button"
              onClick={() => setDevotionalOpen(true)}
              className="self-start md:self-auto inline-flex items-center gap-2 rounded-lg bg-white text-primary px-4 py-2 text-sm font-semibold hover:bg-onPrimary focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <span className="text-lg" aria-hidden="true">
                {icons.pray}
              </span>
              Devotional and prayer
            </button>
          ) : null}
        </div>
      </section>

      {/* Your status: one line; the full editor opens in a dialog */}
      <StatusPrompt />

      {/* Impact Fund: slim strip instead of a large banner */}
      <a
        href="https://impact.cmdanigeria.org"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primaryTint px-4 py-3 hover:bg-onPrimary transition focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <img
          src="/Impact  LOGO.png"
          alt=""
          className="h-9 w-9 object-contain bg-white rounded-full p-1 flex-shrink-0"
        />
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-semibold text-ink">Impact Fund</span>
          <span className="block text-xs text-muted truncate">
            Join us in sustaining the vision of caring for the whole man
          </span>
        </span>
        <span className="text-sm font-semibold text-primary whitespace-nowrap">Contribute</span>
      </a>

      {/* Community: status updates and members */}
      <section>
        <SectionHeader title="From the community" to="/dashboard/members" linkLabel="Find members" />
        <div className="bg-white border rounded-2xl divide-y">
          {loadingStatuses ? (
            <div className="p-4">
              <Loading height={32} width={32} className="text-primary" />
            </div>
          ) : statusUpdates.length ? (
            statusUpdates.slice(0, 4).map((member) => (
              <div key={member._id} className="flex items-start gap-3 p-3 md:p-4">
                <MemberAvatar src={member.avatarUrl} name={member.fullName} role={member.role} className="size-10" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm">
                    <Link to={`/dashboard/members/${member._id}`} className="font-semibold text-ink hover:underline">
                      {member.fullName}
                    </Link>
                    {member.statusUpdatedAt ? (
                      <span className="text-xs text-muted"> · {fromNow(member.statusUpdatedAt)}</span>
                    ) : null}
                  </p>
                  <p className="text-sm text-ink break-words">{member.statusText}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/dashboard/messaging?id=${member._id}`)}
                  aria-label={`Message ${member.fullName}`}
                  className="text-xl text-primary p-2 rounded-lg hover:bg-onPrimary focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {icons.message}
                </button>
              </div>
            ))
          ) : (
            <p className="p-4 text-sm text-muted">
              No member updates yet. Share your status above to start the conversation.
            </p>
          )}
        </div>
      </section>

      {/* Connect with Members: horizontal member cards, as in the app */}
      <section data-tutorial="nav-members">
        <SectionHeader title="Connect with Members" to="/dashboard/members" />
        {loadingUsers ? (
          <Loading height={36} width={36} className="text-primary" />
        ) : otherMembers.length ? (
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 snap-x">
            {otherMembers.map((member) => (
              <MemberCard
                key={member._id}
                className="flex-shrink-0 snap-start"
                width={200}
                memId={member.membershipId}
                id={member._id}
                fullName={member.fullName}
                avatar={member.avatarUrl}
                role={member.role}
                region={member.region}
                statusText={member.statusText}
              />
            ))}
          </div>
        ) : (
          <SectionEmpty>No members to show yet.</SectionEmpty>
        )}
      </section>

      {/* Events */}
      <section>
        <SectionHeader title="Events and Trainings" to="/dashboard/events" />
        {loadingEvents ? (
          <Loading height={36} width={36} className="text-primary" />
        ) : events?.items?.length ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {events.items.slice(0, 4).map((evt, index) => (
              <PreviewTile
                key={evt._id}
                index={index}
                to={`/dashboard/${evt?.isConference ? "conferences" : "events"}/${evt.slug}`}
                image={evt.featuredImageUrl}
                title={evt.name}
                meta={[shortDate(evt.eventDateTime), evt.eventType].filter(Boolean).join(" · ")}
              />
            ))}
          </div>
        ) : (
          <SectionEmpty>No upcoming events right now. New events and trainings will show here.</SectionEmpty>
        )}
      </section>

      {/* Resources */}
      <section>
        <SectionHeader title="Resource Library" to="/dashboard/resources" />
        {loadingRes ? (
          <Loading height={36} width={36} className="text-primary" />
        ) : allResources?.items?.length ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {allResources.items.slice(0, 4).map((res, index) => (
              <PreviewTile
                key={res.slug}
                index={index}
                to={`/dashboard/resources/${encodeURIComponent(res.slug)}`}
                image={res.featuredImage}
                title={res.title}
                meta={res.category}
              />
            ))}
          </div>
        ) : (
          <SectionEmpty>No resources yet. Articles, videos and newsletters will show here.</SectionEmpty>
        )}
      </section>

      {/* Volunteer */}
      <section>
        <SectionHeader title="Volunteer Opportunities" to="/dashboard/jobs" />
        {loadingJobs ? (
          <Loading height={36} width={36} className="text-primary" />
        ) : jobs?.items?.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {jobs.items.map((vol) => (
              <Link to={`/dashboard/jobs/${vol._id}`} key={vol._id}>
                <Volunteer position={vol?.title} location={vol?.companyLocation} />
              </Link>
            ))}
          </div>
        ) : (
          <SectionEmpty>No open volunteer roles right now.</SectionEmpty>
        )}
      </section>

      {/* Faith Entry: recent testimonies and prayer requests, with a + to post */}
      <section>
        <SectionHeader
          title="Faith Entry"
          subtitle="Testimonies, Prayer Requests & Comments"
          to="/dashboard/faith-entry"
        >
          <button
            type="button"
            onClick={() => setFaithOpen(true)}
            aria-label="Create a new faith entry"
            data-tutorial="nav-faith"
            className="inline-flex items-center justify-center size-10 rounded-full bg-primary text-white text-xl hover:bg-primaryContainer focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {icons.plus}
          </button>
        </SectionHeader>
        {loadingFaith ? (
          <Loading height={36} width={36} className="text-primary" />
        ) : faithEntries?.items?.length ? (
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 snap-x">
            {faithEntries.items.map((entry) => (
              <article
                key={entry._id}
                className="flex-shrink-0 w-64 snap-start bg-white border rounded-xl p-4 flex flex-col gap-2"
              >
                <span
                  className={classNames(
                    "self-start rounded-full px-2.5 py-0.5 text-xs font-semibold",
                    FAITH_STYLES[entry.category] || "bg-gray-light text-ink"
                  )}
                >
                  {entry.category}
                </span>
                <p className="text-sm text-ink line-clamp-3 flex-1">{entry.content}</p>
                <p className="text-xs text-muted truncate">
                  {entry.isAnonymous ? "Anonymous" : entry.user?.fullName || "Member"}
                  {entry.createdAt ? ` · ${fromNow(entry.createdAt)}` : ""}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <SectionEmpty>No testimonies or prayer requests yet. Tap + to share the first one.</SectionEmpty>
        )}
      </section>

      {/* Suggest an idea */}
      <section>
        <Link
          to="/support?kind=feedback"
          className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-white px-4 py-4 hover:bg-onPrimary transition focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="text-2xl text-primary" aria-hidden="true">
            {icons.send}
          </span>
          <span>
            <span className="block text-sm font-bold text-ink">Suggest an idea</span>
            <span className="block text-xs text-muted">Tell us how CMDA and this app can serve you better</span>
          </span>
        </Link>
      </section>

      {/* Devotional */}
      <Modal
        isOpen={devotionalOpen}
        maxWidth={440}
        onClose={() => setDevotionalOpen(false)}
        title={devotional?.title || "Today's devotional"}
      >
        <p className="mb-4 text-sm whitespace-pre-line">{devotional?.content}</p>
        {devotional?.prayerPoints ? (
          <>
            <h4 className="font-bold text-sm mb-1">Prayer point</h4>
            <p className="text-sm whitespace-pre-line">{devotional.prayerPoints}</p>
          </>
        ) : null}
      </Modal>

      {/* Testimony / prayer request / comment */}
      <Modal
        isOpen={faithOpen}
        maxWidth={480}
        onClose={() => setFaithOpen(false)}
        title="Share with members"
        subtitle="Testimonies, prayer requests and comments appear on the Faith Entry wall."
      >
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(handleCreatePrayer)}>
          <fieldset>
            <legend className="text-sm font-semibold mb-2">What would you like to share?</legend>
            <div className="flex flex-wrap gap-2">
              {FAITH_CATEGORIES.map((category) => (
                <label
                  key={category}
                  className={classNames(
                    "cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40",
                    selectedCategory === category
                      ? "bg-primary border-primary text-white"
                      : "bg-white border-gray-light text-ink hover:bg-onPrimary"
                  )}
                >
                  <input
                    type="radio"
                    value={category}
                    className="sr-only"
                    {...register("category", { required: "Choose what you're sharing" })}
                  />
                  {category}
                </label>
              ))}
            </div>
            <FormError error={errors?.category?.message} />
          </fieldset>
          <TextArea
            register={register}
            label="content"
            showTitleLabel={false}
            placeholder="Write your testimony, prayer request or comment"
            required="Write a message first"
            errors={errors}
            rows={5}
          />
          <Switch
            label="isAnonymous"
            control={control}
            activeText="Post as anonymous"
            inActiveText="Post as anonymous"
            showTitleLabel={false}
          />
          <Button
            large
            loading={isCreatingPrayer}
            type="submit"
            label={selectedCategory ? `Share ${selectedCategory.toLowerCase()}` : "Share"}
          />
        </form>
      </Modal>
    </div>
  );
};

export default DashboardHomePage;
