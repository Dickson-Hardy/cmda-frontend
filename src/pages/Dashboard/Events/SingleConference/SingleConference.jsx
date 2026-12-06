import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useSelector } from "react-redux";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FiCalendar, FiMapPin, FiUsers, FiDollarSign, FiGlobe } from "react-icons/fi";
import DOMPurify from "dompurify";
import PaypalPaymentButton from "~/components/DashboardComponents/Payments/PaypalPaymentButton";
import VirtualMeetingCard from "~/components/DashboardComponents/Events/VirtualMeetingCard";
import ReactionBar from "~/components/DashboardComponents/Events/ReactionBar";
import EventCommentsSection from "~/components/DashboardComponents/Events/EventCommentsSection";
import EventFeedbackModal from "~/components/DashboardComponents/Events/EventFeedbackModal";
import EventAttendeesList from "~/components/DashboardComponents/Events/EventAttendeesList";
import BackButton from "~/components/Global/BackButton/BackButton";
import Button from "~/components/Global/Button/Button";
import Modal from "~/components/Global/Modal/Modal";
import Loading from "~/components/Global/Loading/Loading";
import {
  useConfirmEventPaymentMutation,
  useGetSingleEventQuery,
  useGetUserPaymentPlansQuery,
  usePayForEventMutation,
  useRegisterForEventMutation,
} from "~/redux/api/events/eventsApi";
import { useCreateEventReminderMutation } from "~/redux/api/personalEventsApi";
import { selectAuth } from "~/redux/features/auth/authSlice";
import formatDate from "~/utilities/fomartDate";
import { formatCurrency } from "~/utilities/formatCurrency";
import { toClickableUrl } from "~/utilities/isExternalUrl";
import { conferenceTypes, conferenceZones, conferenceRegions } from "~/constants/conferences";
import { getApiErrorMessage } from "~/utilities/getApiErrorMessage";
import { launchPaystackCheckout } from "~/utilities/paystackInline";

const SingleConferencePage = () => {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const paymentSuccess = searchParams.get("payment");
  const reference = searchParams.get("reference");
  const source = searchParams.get("source");
  const shouldRegister = searchParams.get("register");
  const navigate = useNavigate();
  const {
    data: conference,
    isLoading: isLoadingConference,
    error: conferenceError,
    refetch,
  } = useGetSingleEventQuery(slug, { refetchOnMountOrArgChange: true });

  const { data: paymentPlansData } = useGetUserPaymentPlansQuery(slug, {
    skip: !slug,
    refetchOnMountOrArgChange: true,
  });

  const [registerForEvent, { isLoading: isRegistering }] = useRegisterForEventMutation();
  const [payForEvent, { isLoading: isPaying }] = usePayForEventMutation();
  const [confirmRegister, setConfirmRegister] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedAccommodationOptionId, setSelectedAccommodationOptionId] = useState("");
  const [customResponses, setCustomResponses] = useState({});
  const { user } = useSelector(selectAuth);
  const [openSuccess, setOpenSuccess] = useState(false);

  const [confirmPayment] = useConfirmEventPaymentMutation();
  const [createEventReminder, { isLoading: isSettingReminder }] = useCreateEventReminderMutation();
  const clickableExternalUrl = toClickableUrl(conference?.externalUrl);
  const hasExternalAction = Boolean(clickableExternalUrl);

  const [showFeedback, setShowFeedback] = useState(false);
  const [showAttendees, setShowAttendees] = useState(false);
  const [reminderDate, setReminderDate] = useState("");
  const [showReminder, setShowReminder] = useState(false);

  const wasCalled = useRef(false);

  useEffect(() => {
    setConfirmRegister(false);
    if (wasCalled.current) return;
    if (paymentSuccess && reference) {
      setOpenSuccess(true);
      wasCalled.current = true;
      confirmPayment({ reference, source })
        .unwrap()
        .then(() => {
          toast.success("Conference registration successful");
          refetch();
        })
        .catch((error) => {
          toast.error(getApiErrorMessage(error, "Unable to confirm the conference payment."));
        });
    }
  }, [reference, paymentSuccess, source, confirmPayment, refetch]);

  // Auto-open registration modal if redirected from public page
  useEffect(() => {
    if (shouldRegister === "true" && conference && !conference.isRegistered) {
      setConfirmRegister(true);
    }
  }, [shouldRegister, conference]);

  const handleSocialsShare = (social) => {
    const pageUrl = encodeURIComponent(window.location.href);
    const shareText = encodeURIComponent(conference?.name);
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`;
    const twitterUrl = `https://twitter.com/intent/tweet?url=${pageUrl}&text=${shareText}`;
    const linkedInUrl = `https://www.linkedin.com/shareArticle?mini=true&url=${pageUrl}&title=${shareText}`;
    const whatsAppUrl = `https://wa.me/?text=${shareText}%20${pageUrl}`;

    switch (social) {
      case "facebook":
        window.open(facebookUrl, "_blank");
        break;
      case "twitter":
        window.open(twitterUrl, "_blank");
        break;
      case "linkedIn":
        window.open(linkedInUrl, "_blank");
        break;
      case "whatsapp":
        window.open(whatsAppUrl, "_blank");
        break;
      default:
        break;
    }
  };

  const getConferenceTypeLabel = (type) => {
    return conferenceTypes.find((t) => t.value === type)?.label || type;
  };

  const getConferenceZoneLabel = (zone) => {
    return conferenceZones.find((z) => z.value === zone)?.label || zone;
  };
  const getConferenceRegionLabel = (region) => {
    return conferenceRegions.find((r) => r.value === region)?.label || region;
  };

  const getCurrentRegistrationPeriod = () => {
    if (!paymentPlansData?.registrationInfo) return null;
    return paymentPlansData.registrationInfo.currentPeriod?.toLowerCase();
  };

  const getCurrentPrice = () => {
    // Use the paymentBreakdown if available (includes fees)
    if (paymentPlansData?.paymentBreakdown) {
      return paymentPlansData.paymentBreakdown.chargeAmount || 0;
    }

    // Fallback to payment plans
    if (!paymentPlansData?.paymentPlans || paymentPlansData.paymentPlans.length === 0) return 0;

    const currentPeriod = getCurrentRegistrationPeriod();
    if (!currentPeriod) return 0;

    // Find the payment plan for the current registration period
    const plan = paymentPlansData.paymentPlans.find((p) => p.registrationPeriod?.toLowerCase() === currentPeriod);

    return plan?.price || 0;
  };
  const accountCurrency = user?.role === "GlobalNetwork" ? "USD" : "NGN";
  const accommodationOptions = conference?.accommodationOptions || [];
  const selectedAccommodation = accommodationOptions.find((option) => option.id === selectedAccommodationOptionId);
  const getAccommodationPrice = (option) => {
    if (!option?.isPriced) return 0;
    const value = accountCurrency === "USD" ? option.priceUsd : option.priceNgn;
    return value == null ? null : Number(value);
  };
  const getRegistrationTotal = () => getCurrentPrice() + (getAccommodationPrice(selectedAccommodation) || 0);
  const registrationFields = conference?.registrationFields || [];
  const setCustomResponse = (fieldId, value) => {
    setCustomResponses((current) => ({ ...current, [fieldId]: value }));
  };
  const getPaymentBreakdown = () => {
    return paymentPlansData?.paymentBreakdown || null;
  };

  const isRegistrationOpen = () => {
    if (!paymentPlansData?.registrationInfo) return false;
    return paymentPlansData.registrationInfo.isRegistrationOpen;
  };

  const handleRegisterConference = async () => {
    if (conference?.accommodationSelectionRequired && !selectedAccommodationOptionId) {
      toast.error("Please select an accommodation option");
      return;
    }
    if (selectedAccommodation?.isPriced && getAccommodationPrice(selectedAccommodation) == null) {
      toast.error(`This accommodation option does not have a ${accountCurrency} price`);
      return;
    }
    const missingField = registrationFields.find((field) => {
      const value = customResponses[field.id];
      return (
        field.required && (field.type === "checkbox" ? value !== true : value == null || String(value).trim() === "")
      );
    });
    if (missingField) {
      toast.error(`Please complete ${missingField.label}`);
      return;
    }

    const currentPrice = getRegistrationTotal();

    if (currentPrice > 0) {
      // Paid conference - proceed to payment
      setShowPaymentModal(true);
    } else {
      // Free conference - register directly
      registerForEvent({
        slug,
        accommodationOptionId: selectedAccommodationOptionId || undefined,
        customResponses,
      })
        .unwrap()
        .then(() => {
          toast.success("Registered for conference successfully");
          setConfirmRegister(false);
          refetch();
        })
        .catch((error) => {
          if (error?.status === 403 || error?.data?.message?.includes("subscription")) {
            toast.error("You must have an active subscription to register for conferences. Please subscribe first.");
            navigate("/dashboard/payments");
          } else {
            toast.error(getApiErrorMessage(error, "Failed to register for conference."));
          }
          setConfirmRegister(false);
        });
    }
  };

  const handlePayment = async (paymentMethod) => {
    try {
      const res = await payForEvent({
        slug,
        accommodationOptionId: selectedAccommodationOptionId || undefined,
        customResponses,
      }).unwrap();

      if (res?.id) {
        return res.id;
      }
      if (res?.access_code || res?.checkout_url) {
        setShowPaymentModal(false);
        await launchPaystackCheckout({
          accessCode: res.access_code,
          checkoutUrl: res.checkout_url,
          onSuccess: (transaction) => {
            const reference = transaction?.reference || res.reference;
            navigate(
              `/dashboard/conferences/${conference?.slug || slug}?payment=successful&reference=${reference}&source=PAYSTACK`
            );
          },
          onCancel: () => {
            toast.info("Payment window closed. You can complete payment anytime.");
          },
          onError: (err) => {
            toast.error(err?.message || "Payment failed. Please try again.");
          },
        });
        return undefined;
      }
      throw new Error("The payment provider did not return a checkout session");
    } catch (error) {
      if (error?.status === 403 || error?.data?.message?.includes("subscription")) {
        toast.error("You must have an active subscription to register for conferences. Please subscribe first.");
        navigate("/dashboard/payments");
        setShowPaymentModal(false);
      } else {
        toast.error(getApiErrorMessage(error, "Payment failed. Please try again."));
      }
      if (paymentMethod === "paypal") {
        throw error;
      }
    }
  };

  const handleSetReminder = async () => {
    if (!reminderDate) return;
    try {
      await createEventReminder({
        eventId: conference?._id || conference?.slug,
        reminderDate,
      }).unwrap();
      toast.success("Reminder set successfully");
      setShowReminder(false);
      setReminderDate("");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to set reminder."));
    }
  };

  const isPastConference = conference?.eventDateTime && new Date(conference.eventDateTime).getTime() < Date.now();

  if (isLoadingConference) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loading height={64} width={64} className="text-primary" />
      </div>
    );
  }

  if (conferenceError || !conference) {
    return (
      <div>
        <BackButton label="Back to Conferences" to="/dashboard/conferences" />
        <p className="mt-8 text-center text-error">
          {getApiErrorMessage(conferenceError, "Unable to load this conference.")}
        </p>
      </div>
    );
  }

  return (
    <div>
      {conference && typeof conference.name === "string" && (
        <Helmet>
          <title>{conference.name} - CMDA Conferences</title>
          <meta name="description" content={conference.description} />
        </Helmet>
      )}

      <div className="pb-8">
        <BackButton />
      </div>

      <div className="max-w-4xl mx-auto">
        {/* Conference Header */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-8">
          {conference.featuredImageUrl && (
            <div className="h-64 bg-gradient-to-r from-primaryTint to-primary relative">
              <img src={conference.featuredImageUrl} alt={conference.name} className="w-full h-full object-cover" />
              <div className="absolute top-4 left-4">
                <span className="bg-white text-primary px-3 py-1 rounded-full text-sm font-medium">
                  {getConferenceTypeLabel(
                    conference.conferenceConfig?.conferenceType || conference.conferenceConfig?.type
                  )}
                </span>
              </div>
              {conference.isRegistered && (
                <div className="absolute top-4 right-4">
                  <span className="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium">Registered</span>
                </div>
              )}
            </div>
          )}

          <div className="p-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{conference.name}</h1>

            {conference._id && <ReactionBar parentType="event" parentId={conference._id} />}

            <div className="grid md:grid-cols-2 gap-6 mb-6">
              <div className="space-y-4">
                <div className="flex items-center text-gray-700">
                  <FiCalendar className="w-5 h-5 mr-3" />
                  <div>
                    <p className="font-medium">Date and Time</p>
                    <p className="text-sm">{formatDate(conference.eventDateTime).dateTime}</p>
                  </div>
                </div>

                <div className="flex items-center text-gray-700">
                  <FiMapPin className="w-5 h-5 mr-3" />
                  <div>
                    <p className="font-medium">Location</p>
                    <p className="text-sm">{conference.linkOrLocation}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center text-gray-700">
                  <FiUsers className="w-5 h-5 mr-3" />
                  <div>
                    <p className="font-medium">Conference Type</p>
                    <p className="text-sm">
                      {getConferenceTypeLabel(
                        conference.conferenceConfig?.conferenceType || conference.conferenceConfig?.type
                      )}
                    </p>
                  </div>
                </div>
                {conference.conferenceConfig?.zone && (
                  <div className="flex items-center text-gray-700">
                    <FiGlobe className="w-5 h-5 mr-3" />
                    <div>
                      <p className="font-medium">Zone</p>
                      <p className="text-sm">{getConferenceZoneLabel(conference.conferenceConfig.zone)}</p>
                    </div>
                  </div>
                )}
                {conference.conferenceConfig?.region && (
                  <div className="flex items-center text-gray-700">
                    <FiGlobe className="w-5 h-5 mr-3" />
                    <div>
                      <p className="font-medium">Region</p>
                      <p className="text-sm">{getConferenceRegionLabel(conference.conferenceConfig.region)}</p>
                    </div>
                  </div>
                )}{" "}
                {getCurrentPrice() > 0 && (
                  <div className="flex items-center text-green-600">
                    <FiDollarSign className="w-5 h-5 mr-3" />
                    <div>
                      <p className="font-medium">Registration Fee</p>
                      <p className="text-sm">
                        {formatCurrency(getCurrentPrice(), accountCurrency)}
                        {getCurrentRegistrationPeriod() === "late" && (
                          <span className="text-muted ml-1">(Late Registration)</span>
                        )}
                        {getPaymentBreakdown() && getPaymentBreakdown().includesFees && (
                          <span className="text-gray-500 ml-1">(includes processing fees)</span>
                        )}
                      </p>

                      {getPaymentBreakdown() && getPaymentBreakdown().includesFees && (
                        <div className="text-xs text-gray-500 mt-1">
                          Conference: {formatCurrency(getPaymentBreakdown().baseAmount, accountCurrency)} + Processing:{" "}
                          {formatCurrency(getPaymentBreakdown().feeBreakdown.totalFees, accountCurrency)}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {getCurrentPrice() === 0 && (
                  <div className="flex items-center text-green-600">
                    <FiDollarSign className="w-5 h-5 mr-3" />
                    <div>
                      <p className="font-medium">Registration Fee</p>
                      <p className="text-sm">Free</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Registration Button */}
            <div className="border-t pt-6">
              {conference?.requiresSubscription !== false && !user.subscribed && !hasExternalAction && (
                <div className="mb-4 border px-6 py-3 bg-error/20 border-error rounded-lg text-sm font-medium text-error">
                  You need an active subscription to register for this conference.{" "}
                  <button type="button" className="underline font-bold" onClick={() => navigate("/dashboard/payments")}>
                    Click here to subscribe now.
                  </button>
                </div>
              )}
              {hasExternalAction ? (
                <Button
                  onClick={() => window.open(clickableExternalUrl, "_blank", "noopener,noreferrer")}
                  className="w-full md:w-auto bg-primary hover:bg-primaryDark"
                >
                  Open Conference Link
                </Button>
              ) : conference.isRegistered ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-green-800 font-medium">✓ You are registered for this conference</p>
                </div>
              ) : isRegistrationOpen() ? (
                <Button
                  onClick={() => setConfirmRegister(true)}
                  disabled={conference?.requiresSubscription !== false && !user.subscribed}
                  className="w-full md:w-auto bg-primary hover:bg-primaryDark"
                >
                  Register for Conference
                </Button>
              ) : (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <p className="text-gray-600 font-medium">Registration Closed</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Conference Description */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">About This Conference</h2>
          <div
            className="prose max-w-none text-gray-700"
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(conference.description || "") }}
          />
        </div>

        {/* Virtual Meeting Info */}
        {(conference?.eventType === "Virtual" || conference?.eventType === "Hybrid") &&
          conference?.virtualMeetingInfo &&
          conference?.isRegistered && (
            <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Join Virtual Conference</h3>
              <VirtualMeetingCard meetingInfo={conference.virtualMeetingInfo} eventName={conference.name} />
            </div>
          )}

        {/* Share Section */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Share This Conference</h3>
          <div className="flex space-x-3">
            <button
              onClick={() => handleSocialsShare("facebook")}
              className="bg-primary text-white px-4 py-2 rounded hover:bg-primaryDark"
            >
              Facebook
            </button>
            <button
              onClick={() => handleSocialsShare("twitter")}
              className="bg-primary/80 text-white px-4 py-2 rounded hover:bg-primary"
            >
              Twitter
            </button>
            <button
              onClick={() => handleSocialsShare("linkedIn")}
              className="bg-primaryDark text-white px-4 py-2 rounded hover:bg-primaryDark"
            >
              LinkedIn
            </button>
            <button
              onClick={() => handleSocialsShare("whatsapp")}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              WhatsApp
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 mt-6">
          <Button label="See Attendees" variant="outlined" onClick={() => setShowAttendees(!showAttendees)} />
          {isPastConference && (
            <Button
              label="Rate This Conference"
              variant="outlined"
              color="tertiary"
              onClick={() => setShowFeedback(true)}
            />
          )}
          <Button
            label="Set Reminder"
            variant="outlined"
            color="secondary"
            onClick={() => setShowReminder(!showReminder)}
          />
        </div>

        {/* Reminder Input */}
        {showReminder && (
          <div className="mt-4 flex flex-wrap items-end gap-3 p-4 bg-white rounded-lg shadow-lg">
            <div className="flex-1">
              <label className="block text-sm font-semibold mb-1">Reminder Date &amp; Time</label>
              <input
                type="datetime-local"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus-visible:ring-2 focus-visible:ring-primary/30 focus:border-primary"
              />
            </div>
            <Button label="Set" loading={isSettingReminder} disabled={!reminderDate} onClick={handleSetReminder} />
            <Button
              label="Cancel"
              variant="text"
              onClick={() => {
                setShowReminder(false);
                setReminderDate("");
              }}
            />
          </div>
        )}

        {/* Attendees List */}
        {showAttendees && conference._id && <EventAttendeesList eventId={conference._id} />}

        {/* Feedback Modal */}
        <EventFeedbackModal eventId={conference._id} isOpen={showFeedback} onClose={() => setShowFeedback(false)} />

        {/* Comments Section */}
        {conference._id && <EventCommentsSection eventId={conference._id} />}
      </div>

      {/* Registration Confirmation Modal */}
      <Modal isOpen={confirmRegister} onClose={() => setConfirmRegister(false)} title="Confirm Registration">
        <div className="p-6">
          <p className="text-gray-700 mb-6">
            Are you sure you want to register for <strong>{conference.name}</strong>?
          </p>

          {registrationFields.length > 0 && (
            <div className="mb-6 space-y-4">
              <p className="font-semibold text-gray-900">Additional Registration Details</p>
              {registrationFields.map((field) => {
                const value = customResponses[field.id];
                return (
                  <label key={field.id} className="block text-sm font-medium text-gray-900">
                    <span>
                      {field.label}
                      {field.required ? " *" : ""}
                    </span>
                    {field.helpText ? (
                      <span className="mt-1 block text-xs font-normal text-gray-500">{field.helpText}</span>
                    ) : null}

                    {field.type === "checkbox" ? (
                      <span className="mt-2 flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={value === true}
                          onChange={(event) => setCustomResponse(field.id, event.target.checked)}
                        />
                        <span>Yes, I confirm</span>
                      </span>
                    ) : field.type === "select" ? (
                      <select
                        value={value || ""}
                        onChange={(event) => setCustomResponse(field.id, event.target.value)}
                        className="mt-2 block h-12 w-full rounded-lg border border-gray-300 bg-white p-3"
                      >
                        <option value="">Select an option</option>
                        {(field.options || []).map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : field.type === "radio" ? (
                      <span className="mt-2 block space-y-2">
                        {(field.options || []).map((option) => (
                          <span key={option} className="flex items-center gap-2 rounded-lg border border-gray-200 p-2">
                            <input
                              type="radio"
                              name={`registration-${field.id}`}
                              value={option}
                              checked={value === option}
                              onChange={(event) => setCustomResponse(field.id, event.target.value)}
                            />
                            <span>{option}</span>
                          </span>
                        ))}
                      </span>
                    ) : field.type === "longText" ? (
                      <textarea
                        rows={4}
                        value={value || ""}
                        onChange={(event) => setCustomResponse(field.id, event.target.value)}
                        placeholder={field.placeholder || field.label}
                        className="mt-2 block w-full rounded-lg border border-gray-300 p-3"
                      />
                    ) : (
                      <input
                        type={
                          field.type === "email"
                            ? "email"
                            : field.type === "number"
                              ? "number"
                              : field.type === "date"
                                ? "date"
                                : "text"
                        }
                        value={value || ""}
                        onChange={(event) => setCustomResponse(field.id, event.target.value)}
                        placeholder={field.placeholder || field.label}
                        className="mt-2 block h-12 w-full rounded-lg border border-gray-300 p-3"
                      />
                    )}
                  </label>
                );
              })}
            </div>
          )}

          {accommodationOptions.length > 0 && (
            <div className="mb-6">
              <p className="font-semibold text-gray-900 mb-2">
                Accommodation {conference.accommodationSelectionRequired ? "(Required)" : "(Optional)"}
              </p>
              <div className="space-y-2">
                {accommodationOptions.map((option) => {
                  const price = getAccommodationPrice(option);
                  const unavailable = option.isPriced && price == null;
                  return (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
                        selectedAccommodationOptionId === option.id ? "border-primary bg-primary/5" : "border-gray-200"
                      } ${unavailable ? "cursor-not-allowed opacity-50" : ""}`}
                    >
                      <input
                        type="radio"
                        name="accommodationOption"
                        value={option.id}
                        checked={selectedAccommodationOptionId === option.id}
                        disabled={unavailable}
                        onChange={(event) => setSelectedAccommodationOptionId(event.target.value)}
                        className="mt-1"
                      />
                      <span className="flex-1">
                        <span className="flex items-center justify-between gap-3 font-medium text-gray-900">
                          <span>{option.name}</span>
                          <span className={unavailable ? "text-error" : "text-primary"}>
                            {unavailable
                              ? `${accountCurrency} unavailable`
                              : option.isPriced
                                ? `+${formatCurrency(price, accountCurrency)}`
                                : "No extra charge"}
                          </span>
                        </span>
                        {option.description ? (
                          <span className="mt-1 block text-sm text-gray-600">{option.description}</span>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {getRegistrationTotal() > 0 && (
            <div className="bg-primaryTint p-4 rounded-lg mb-6">
              <p className="text-primaryDark mb-2">
                <strong>Registration Fee Details:</strong>
              </p>

              {getPaymentBreakdown() && getPaymentBreakdown().includesFees ? (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Conference Fee:</span>
                    <span>{formatCurrency(getPaymentBreakdown().baseAmount)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Payment Processing Fees:</span>
                    <span>{formatCurrency(getPaymentBreakdown().feeBreakdown.totalFees)}</span>
                  </div>

                  <div className="text-xs text-gray-500 ml-4">
                    •{" "}
                    {(
                      (getPaymentBreakdown().feeBreakdown.percentageFee / getPaymentBreakdown().chargeAmount) *
                      100
                    ).toFixed(2)}
                    % + {formatCurrency(getPaymentBreakdown().feeBreakdown.fixedFee)} processing fee
                  </div>
                  <div className="border-t pt-2 flex justify-between font-semibold">
                    <span>Total Amount to Pay:</span>
                    <span className="text-primary">{formatCurrency(getRegistrationTotal(), accountCurrency)}</span>
                  </div>
                  <div className="text-xs text-gray-600 mt-1">
                    <strong>Note:</strong> The processing fee ensures the organization receives the full conference fee
                    of {formatCurrency(getPaymentBreakdown().baseAmount)}.
                  </div>
                </div>
              ) : (
                <p className="text-primaryDark">
                  <strong>Registration Total:</strong> {formatCurrency(getRegistrationTotal(), accountCurrency)}
                  {getCurrentRegistrationPeriod() === "late" && (
                    <span className="text-muted ml-1">(Late Registration)</span>
                  )}
                </p>
              )}

              {getCurrentRegistrationPeriod() === "late" && (
                <div className="mt-2 text-muted text-sm">
                  <strong>Late Registration</strong> - Higher fees apply after the early bird period.
                </div>
              )}
            </div>
          )}

          <div className="flex space-x-3">
            <Button onClick={() => setConfirmRegister(false)} variant="outline" className="flex-1">
              Cancel
            </Button>
            <Button
              onClick={handleRegisterConference}
              isLoading={isRegistering}
              className="flex-1 bg-primary hover:bg-primaryDark"
            >
              {getRegistrationTotal() > 0 ? "Proceed to Payment" : "Register"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Payment Method Modal */}
      <Modal isOpen={showPaymentModal} onClose={() => setShowPaymentModal(false)} title="Choose Payment Method">
        <div className="p-6">
          <p className="text-gray-700 mb-6">
            Select your preferred payment method for {formatCurrency(getRegistrationTotal(), accountCurrency)}
          </p>

          <div className="space-y-4">
            {!(user?.role === "GlobalNetwork" && conference.conferenceConfig?.usePayPalForGlobal) ? (
              <Button
                onClick={() => handlePayment("paystack")}
                isLoading={isPaying}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                Pay with Paystack (Card/Bank Transfer)
              </Button>
            ) : null}

            {/* PayPal Option for Global Network */}
            {user?.role === "GlobalNetwork" && conference.conferenceConfig?.usePayPalForGlobal ? (
              <div className="w-full">
                <PaypalPaymentButton
                  amount={getRegistrationTotal()}
                  currency="USD"
                  createOrder={() => handlePayment("paypal")}
                  onApprove={(data) => {
                    navigate(
                      `/dashboard/conferences/${conference.slug}?payment=successful&reference=${data.orderID}&source=PAYPAL`
                    );
                  }}
                  className="w-full"
                />
              </div>
            ) : null}
          </div>

          <div className="mt-6">
            <Button onClick={() => setShowPaymentModal(false)} variant="outline" className="w-full">
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Success Modal */}
      <Modal isOpen={openSuccess} onClose={() => setOpenSuccess(false)} title="Registration Successful">
        <div className="p-6 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Successfully Registered!</h3>
          <p className="text-gray-600 mb-6">
            You have been registered for {conference.name}. You should receive a confirmation email shortly.
          </p>
          <Button
            onClick={() => {
              setOpenSuccess(false);
              navigate("/dashboard/events");
            }}
            className="w-full"
          >
            View My Conferences
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default SingleConferencePage;
