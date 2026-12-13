import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { getApiErrorMessage } from "~/utilities/getApiErrorMessage";
import icons from "~/assets/js/icons";
import Button from "~/components/Global/Button/Button";
import ConfirmationModal from "~/components/Global/ConfirmationModal/ConfirmationModal";
import Switch from "~/components/Global/FormElements/Switch/Switch";
import { useGetSettingsQuery, useUpdateSettingsMutation } from "~/redux/api/auth/authApi";
import { openInstallGuide } from "~/components/Global/InstallGuide/InstallGuide";
import {
  createPushSubscription,
  getPushPermission,
  isDeviceSubscribedToPush,
  isPushSupported,
  removeLocalPushSubscription,
} from "~/utilities/pwa";
import { useSubscribeToPushMutation, useUnsubscribeFromPushMutation } from "~/redux/api/notification/notificationApi";

const DEFAULT_SETTINGS = {
  newMessage: false,
  replies: false,
  announcements: true,
  pushNotifications: true,
  emailNotifications: true,
  events: true,
  payments: true,
  reminders: true,
  marketing: false,
};

const DashboardSettingsPage = () => {
  const [updateSettings, { isLoading }] = useUpdateSettingsMutation();
  const [subscribeToPush] = useSubscribeToPushMutation();
  const [unsubscribeFromPush] = useUnsubscribeFromPushMutation();
  const { data: userSettings } = useGetSettingsQuery(null, { refetchOnMountOrArgChange: true });

  const { control, handleSubmit, reset } = useForm({
    defaultValues: DEFAULT_SETTINGS,
  });
  const [marketingConfirmOpen, setMarketingConfirmOpen] = useState(false);
  const [pendingChanges, setPendingChanges] = useState(null);
  // Whether THIS device can receive pushes. The push switch shows this, not just the saved preference,
  // so "on" really means this phone or browser is subscribed.
  const [deviceSubscribed, setDeviceSubscribed] = useState(null);
  const permission = getPushPermission();

  useEffect(() => {
    isDeviceSubscribedToPush()
      .then(setDeviceSubscribed)
      .catch(() => setDeviceSubscribed(false));
  }, []);

  const pushShownAsOn = Boolean(deviceSubscribed) && userSettings?.pushNotifications !== false;

  useEffect(() => {
    if (userSettings && deviceSubscribed !== null)
      reset({ ...DEFAULT_SETTINGS, ...userSettings, pushNotifications: pushShownAsOn });
  }, [reset, userSettings, deviceSubscribed, pushShownAsOn]);

  const saveChanges = async (changes) => {
    let pushFailed = false;
    try {
      if ("pushNotifications" in changes) {
        if (changes.pushNotifications) {
          if (!isPushSupported()) {
            toast.warn("Push notifications are not supported on this device");
          } else {
            try {
              const subscription = await createPushSubscription();
              await subscribeToPush(subscription).unwrap();
              setDeviceSubscribed(true);
              toast.success("This device is now subscribed to push notifications");
            } catch (error) {
              pushFailed = true;
              toast.error(
                getApiErrorMessage(error, "Push notifications could not be enabled. Check your browser permissions.")
              );
            }
          }
        } else {
          const endpoint = await removeLocalPushSubscription();
          setDeviceSubscribed(false);
          if (endpoint) {
            try {
              await unsubscribeFromPush({ endpoint }).unwrap();
            } catch (error) {
              toast.warn("Removed this device locally, but the server could not be updated");
            }
          }
        }
      }
      // A failed push subscription must not discard the other toggles in this save.
      const settingsToSave = pushFailed
        ? Object.fromEntries(Object.entries(changes).filter(([key]) => key !== "pushNotifications"))
        : changes;
      if (!Object.keys(settingsToSave).length) {
        if (!pushFailed) toast.info("No preferences changed");
        return;
      }
      await updateSettings(settingsToSave).unwrap();
      toast.success(
        pushFailed
          ? "Preferences saved, but this device could not be subscribed to push"
          : "Notification preferences saved"
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Settings could not be saved. Please try again."));
    }
  };

  const handleUpdate = (payload) => {
    const changes = Object.fromEntries(
      Object.keys(DEFAULT_SETTINGS)
        .filter((key) => {
          // The push switch reflects this device, so compare it with what was shown.
          const shown = key === "pushNotifications" ? pushShownAsOn : (userSettings?.[key] ?? DEFAULT_SETTINGS[key]);
          return payload[key] !== shown;
        })
        .map((key) => [key, payload[key]])
    );
    if (changes.marketing === true) {
      setPendingChanges(changes);
      setMarketingConfirmOpen(true);
      return;
    }
    saveChanges(changes);
  };

  const confirmMarketing = () => {
    setMarketingConfirmOpen(false);
    saveChanges({
      ...pendingChanges,
      marketingConsentConfirmed: true,
      marketingConsentVersion: Number(userSettings?.marketingConsentVersion || 0),
    });
    setPendingChanges(null);
  };

  const groups = [
    {
      title: "Delivery channels",
      description: "Choose where CMDA can reach you.",
      items: [
        ["pushNotifications", "Push notifications on this device"],
        ["emailNotifications", "Email notifications"],
      ],
    },
    {
      title: "Activity",
      description: "Control updates about conversations and CMDA activity.",
      items: [
        ["newMessage", "New private messages"],
        ["replies", "Replies to your activity"],
        ["announcements", "CMDA announcements"],
        ["events", "Events and registration updates"],
        ["payments", "Payments, orders, donations and membership"],
        ["reminders", "Scheduled reminders"],
        ["marketing", "Optional campaigns and promotions"],
      ],
    },
  ];

  return (
    <div>
      <h2 className="text-xl sm:text-2xl font-bold text-primary">Settings</h2>

      <form className="mt-6" onSubmit={handleSubmit(handleUpdate)}>
        <div className="mb-6 md:mb-4 flex flex-col md:flex-row justify-between gap-4">
          <div>
            <h3 className="text-base font-bold">Notifications Settings</h3>
            <p className="text-sm text-gray">Select how you will be notified when the following changes occur</p>
          </div>
          <div className="flex justify-end">
            <Button type="submit" label="Save Changes" loading={isLoading} loadingText="Saving.." />
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {groups.map((group) => (
            <section key={group.title} className="rounded-2xl bg-white p-5 shadow-sm">
              <h4 className="font-bold">{group.title}</h4>
              <p className="mb-4 mt-1 text-sm text-gray-600">{group.description}</p>
              <ul className="space-y-4 text-sm">
                {group.items.map(([key, label]) => (
                  <li key={key} className="flex items-center justify-between gap-4">
                    <span>
                      {label}
                      {key === "pushNotifications" && permission === "denied" ? (
                        <span className="block text-xs text-error mt-0.5">
                          Blocked in this browser. Allow notifications for this site in your browser settings.
                        </span>
                      ) : null}
                      {key === "pushNotifications" && permission === "unsupported" ? (
                        <span className="block text-xs text-gray mt-0.5">
                          Not available in this browser. On iPhone, add CMDA to your Home Screen first.
                        </span>
                      ) : null}
                    </span>
                    <Switch control={control} label={key} showStatusText={false} showTitleLabel={false} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </form>

      <hr className="my-10 border-gray" />

      <div>
        <h3 className="text-base font-bold mb-2">Security</h3>
        <Link
          to="/dashboard/update-password"
          className="text-sm inline-flex gap-2 items-center hover:underline text-primary font-medium"
        >
          <span>{icons.logout}</span>
          Change Password
        </Link>
      </div>

      <hr className="my-10 border-gray" />

      <div>
        <h3 className="text-base font-bold mb-2">Install CMDA app</h3>
        <p className="text-sm text-gray-600 mb-3">
          Add CMDA to your home screen for one-tap access, offline-friendly browsing and a full-screen app experience.
        </p>
        <Button type="button" variant="outlined" label="Show install guide" onClick={openInstallGuide} />
      </div>

      <ConfirmationModal
        isOpen={marketingConfirmOpen}
        onClose={() => {
          setMarketingConfirmOpen(false);
          setPendingChanges(null);
        }}
        icon={icons.mail || icons.announcement || undefined}
        title="Receive optional campaigns?"
        subtitle="Receive optional CMDA campaigns and promotions? You can unsubscribe at any time."
        mainAction={confirmMarketing}
        mainActionText="Yes, subscribe"
        subAction={true}
        subActionText="No, thanks"
      />
    </div>
  );
};

export default DashboardSettingsPage;
