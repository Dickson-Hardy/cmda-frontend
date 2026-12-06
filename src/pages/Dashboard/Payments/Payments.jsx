import { useEffect, useState } from "react";
import { MdInfoOutline } from "react-icons/md";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import icons from "~/assets/js/icons";
import ConfirmSubscriptionModal from "~/components/DashboardComponents/Payments/ConfirmSubscriptionModal";
import GlobalSubscriptionModal from "~/components/DashboardComponents/Payments/GlobalSubscriptionModal";
import NigerianLifetimeModal from "~/components/DashboardComponents/Payments/NigerianLifetimeModal";
import Donations from "~/components/DashboardComponents/Payments/Donations";
import MakeDonationModal from "~/components/DashboardComponents/Payments/MakeDonationModal";
import PaymentIntents from "~/components/DashboardComponents/Payments/PaymentIntents";
import Subscriptions from "~/components/DashboardComponents/Payments/Subscriptions";
import Button from "~/components/Global/Button/Button";
import Modal from "~/components/Global/Modal/Modal";
import Tabs from "~/components/Global/Tabs/Tabs";
import { useInitDonationSessionMutation } from "~/redux/api/payments/donationApi";
import {
  useGetSubscriptionStatusQuery,
  useInitSubscriptionSessionMutation,
} from "~/redux/api/payments/subscriptionApi";
import { useGetProfileQuery } from "~/redux/api/profile/profileApi";
import { selectAuth, setUser } from "~/redux/features/auth/authSlice";
import { ZelleTransfers } from "~/components/DashboardComponents/Payments/ZellePayment";
import { launchPaystackCheckout } from "~/utilities/paystackInline";
import { getApiErrorMessage } from "~/utilities/getApiErrorMessage";

const DashboardPaymentsPage = () => {
  const navigate = useNavigate();
  const { user } = useSelector(selectAuth);
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get("active");
  const [activeIndex, setActiveIndex] = useState(+activeTab || 0);

  const [openDonate, setOpenDonate] = useState(false);
  const [initDonation, { isLoading }] = useInitDonationSessionMutation();
  const [openSubscribe, setOpenSubscribe] = useState(false);
  const [openLifetime, setOpenLifetime] = useState(false);
  const [initSubscription, { isLoading: isSubscribing }] = useInitSubscriptionSessionMutation();
  const isGlobalMember = user?.role === "GlobalNetwork";
  const { data: subscriptionStatus, isLoading: isLoadingSubscriptionStatus } = useGetSubscriptionStatusQuery(
    undefined,
    {
      skip: user?.role !== "GlobalNetwork",
    }
  );
  const subscriptionComplete =
    user.role === "GlobalNetwork" && !user.hasLifetimeMembership ? subscriptionStatus?.isFullyPaid : user?.subscribed;
  const isSubscriptionActionDisabled = Boolean(subscriptionComplete || (isGlobalMember && isLoadingSubscriptionStatus));

  const { data: myProfile } = useGetProfileQuery(null, { refetchOnMountOrArgChange: true });
  const dispatch = useDispatch();

  useEffect(() => {
    if (myProfile && myProfile?.email) {
      dispatch(setUser(myProfile));
    }
  }, [myProfile, dispatch]);

  const [response, setResponse] = useState(null);
  const [redirectModal, setRedirectModal] = useState(false);

  const startPaystackFlow = async (res, type) => {
    if (res?.access_code) {
      try {
        await launchPaystackCheckout({
          accessCode: res.access_code,
          checkoutUrl: res.checkout_url,
          onSuccess: (transaction) => {
            const reference = transaction?.reference || res.reference;
            navigate(`/dashboard/payments/successful?type=${type}&reference=${reference}&source=PAYSTACK`);
          },
          onCancel: () => {
            toast.info("Payment window closed. You can complete or verify it anytime under All Transactions.");
          },
          onError: (err) => {
            toast.error(err?.message || "Payment failed. Please try again.");
          },
        });
        return;
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Unable to open Paystack checkout."));
      }
    }
    // Fallback to redirect modal if backend did not return access_code
    setResponse(res);
    setRedirectModal(true);
  };

  const onSubmit = async (payload) => {
    try {
      const res = await initDonation(payload).unwrap();
      if (user.role === "GlobalNetwork") {
        return res;
      }
      setOpenDonate(false);
      await startPaystackFlow(res, "donation");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Unable to initiate donation. Please try again."));
      if (user.role === "GlobalNetwork") throw error;
    }
  };

  const handleNextStep = () => {
    setRedirectModal(false);
    if (response?.checkout_url) {
      window.open(response.checkout_url, "_self");
    }
  };

  const onSubscribe = async (subscriptionData) => {
    try {
      if (user.role === "GlobalNetwork" && subscriptionData) {
        const res = await initSubscription(subscriptionData).unwrap();
        return res;
      }
      const res = await initSubscription(subscriptionData || {}).unwrap();
      setOpenSubscribe(false);
      setOpenLifetime(false);
      await startPaystackFlow(res, "subscription");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Unable to initiate subscription payment. Please try again."));
      if (user.role === "GlobalNetwork") throw error;
    }
  };

  const PAYMENT_TABS = [
    { label: "Subscriptions", content: <Subscriptions /> },
    { label: "Donations", content: <Donations /> },
    { label: "All Transactions", content: <PaymentIntents showTitle={false} /> },
  ];

  return (
    <div>
      <div className="flex flex-col xl:flex-row justify-center gap-y-3 xl:justify-between xl:items-center">
        <h2 className="text-xl sm:text-2xl font-bold text-primary">Manage Payments</h2>
        {activeIndex === 1 ? (
          <Button label="Make a Donation" onClick={() => setOpenDonate(true)} />
        ) : (
          <div className="flex flex-wrap gap-3">
            {user?.role !== "GlobalNetwork" && !user?.subscribed && (
              <Button label="Lifetime Membership" variant="outlined" onClick={() => setOpenLifetime(true)} />
            )}
            <Button
              icon={subscriptionComplete ? icons.checkAlt : null}
              label={
                subscriptionComplete
                  ? "Year Fully Paid"
                  : isGlobalMember && isLoadingSubscriptionStatus
                    ? "Loading Balance..."
                    : isGlobalMember
                      ? "Make a Payment"
                      : "Subscribe Now"
              }
              color={subscriptionComplete ? "secondary" : "primary"}
              disabled={isSubscriptionActionDisabled}
              onClick={() => setOpenSubscribe(true)}
              className="ml-auto"
            />
          </div>
        )}
      </div>

      <div className="my-6">
        {activeIndex !== 2 && <PaymentIntents compact onOpenTransactions={() => setActiveIndex(2)} />}

        {user.role === "GlobalNetwork" && subscriptionStatus?.annualTarget && (
          <div className="bg-white border rounded-lg p-4 mb-4 space-y-2">
            <h3 className="font-semibold">{subscriptionStatus.subscriptionYear} membership giving</h3>
            <p>
              {subscriptionStatus.currency} {Number(subscriptionStatus.paidAmount || 0).toFixed(2)} confirmed of{" "}
              {Number(subscriptionStatus.annualTarget).toFixed(2)} ·{" "}
              {Number(subscriptionStatus.remainingAmount).toFixed(2)} remaining
            </p>
            <progress
              className="w-full"
              max="100"
              value={subscriptionStatus.progressPercent || 0}
              aria-label="Annual membership payment progress"
            />
            <p className="text-sm text-gray-600">
              Pay in installments at any time. Only confirmed payments count toward your yearly target.
            </p>
          </div>
        )}

        <Tabs tabs={PAYMENT_TABS} setActiveIndex={setActiveIndex} activeIndex={activeIndex} />
      </div>

      {user.role === "GlobalNetwork" && <ZelleTransfers />}

      <MakeDonationModal
        isOpen={openDonate}
        onClose={() => setOpenDonate(false)}
        loading={isLoading}
        onSubmit={onSubmit}
      />
      {user.role === "GlobalNetwork" ? (
        <GlobalSubscriptionModal
          isOpen={openSubscribe}
          onClose={() => setOpenSubscribe(false)}
          onSubmit={onSubscribe}
          user={user}
          subscriptionStatus={subscriptionStatus}
        />
      ) : (
        <ConfirmSubscriptionModal
          isOpen={openSubscribe}
          onClose={() => setOpenSubscribe(false)}
          onSubmit={onSubscribe}
          loading={isSubscribing}
          isGlobalMember={false}
        />
      )}
      <NigerianLifetimeModal
        isOpen={openLifetime}
        onClose={() => setOpenLifetime(false)}
        onSubmit={onSubscribe}
        isLoading={isSubscribing}
      />
      <Modal isOpen={redirectModal} onClose={() => setRedirectModal(false)}>
        <div className="flex flex-col justify-center items-center gap-3">
          <MdInfoOutline className="text-primary h-14 w-14" />
          <h3 className="text-lg font-medium">Redirecting to Payment Channel...</h3>
          <p className="text-center text-sm text-gray-600">
            After completing your payment, you will be automatically redirected back to the website. Please wait for the
            redirection to ensure your payment is logged correctly.
          </p>
          <Button label="Continue to Payment" className="w-full" onClick={handleNextStep} />
        </div>
      </Modal>
    </div>
  );
};

export default DashboardPaymentsPage;
