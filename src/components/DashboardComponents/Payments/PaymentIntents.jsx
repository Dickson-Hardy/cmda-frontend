import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import Button from "~/components/Global/Button/Button";
import SearchBar from "~/components/Global/SearchBar/SearchBar";
import QueryFeedback from "~/components/Global/QueryFeedback/QueryFeedback";
import { useGetMyPaymentIntentsQuery, useRequeryPaymentIntentsMutation } from "~/redux/api/payments/paymentIntentsApi";
import { downloadAuthenticatedFile } from "~/utilities/downloadAuthenticatedFile";
import { formatCurrency } from "~/utilities/formatCurrency";
import formatDate from "~/utilities/fomartDate";
import { getApiErrorMessage } from "~/utilities/getApiErrorMessage";
import { classNames } from "~/utilities/classNames";

const STATUS_META = {
  SUCCESSFUL: {
    label: "Confirmed",
    badge: "bg-green-100 text-green-800 border-green-200",
    dot: "bg-green-600",
  },
  PENDING: {
    label: "Pending",
    badge: "bg-yellow-100 text-yellow-800 border-yellow-200",
    dot: "bg-yellow-500",
  },
  PROCESSING: {
    label: "Processing",
    badge: "bg-primaryTint text-primaryDark border-primaryTint2",
    dot: "bg-primary",
  },
  FAILED: {
    label: "Failed",
    badge: "bg-red-100 text-red-800 border-red-200",
    dot: "bg-red-600",
  },
  ABANDONED: {
    label: "Cancelled",
    badge: "bg-gray-100 text-gray-700 border-gray-200",
    dot: "bg-gray-400",
  },
};

const CONTEXT_META = {
  SUBSCRIPTION: { label: "Subscription", pill: "bg-onPrimary text-primary" },
  DONATION: { label: "Donation", pill: "bg-onSecondary text-secondary" },
  EVENT: { label: "Event / Conference", pill: "bg-onTertiary text-tertiary" },
  ORDER: { label: "Store Order", pill: "bg-gray-100 text-ink" },
};

const TYPE_FILTERS = [
  { value: "", label: "All Types" },
  { value: "SUBSCRIPTION", label: "Subscriptions" },
  { value: "DONATION", label: "Donations" },
  { value: "EVENT", label: "Events" },
  { value: "ORDER", label: "Orders" },
];

const STATUS_FILTERS = [
  { value: "", label: "All Statuses" },
  { value: "SUCCESSFUL", label: "Confirmed" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
];

const getGatewayReason = (intent) => {
  const resp = intent?.providerResponse;
  if (!resp || typeof resp !== "object") return "";
  return resp.friendly_message || resp.gateway_response || resp.message || "";
};

const PaymentIntents = ({ showTitle = true, compact = false, onOpenTransactions }) => {
  const dispatch = useDispatch();
  const accessToken = useSelector((state) => state.token?.accessToken);
  const [requeryingIntents, setRequeryingIntents] = useState([]);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [contextFilter, setContextFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { data, isLoading, isError, error, refetch } = useGetMyPaymentIntentsQuery({
    page: 1,
    limit: 100,
    feedbackHandled: true,
  });
  const [requeryPaymentIntents] = useRequeryPaymentIntentsMutation();

  const allIntents = useMemo(
    () => (data?.items || []).filter((intent) => intent.provider !== "ZELLE"),
    [data?.items]
  );

  const summary = useMemo(() => {
    const confirmed = allIntents.filter((i) => i.status === "SUCCESSFUL").length;
    const pending = allIntents.filter((i) => ["PENDING", "PROCESSING"].includes(i.status)).length;
    const failed = allIntents.filter((i) => i.status === "FAILED").length;
    return {
      total: allIntents.length,
      confirmed,
      pending,
      failed,
    };
  }, [allIntents]);

  const requiresAttention = useMemo(
    () => allIntents.filter((intent) => ["PENDING", "FAILED", "PROCESSING"].includes(intent.status)),
    [allIntents]
  );

  const filteredIntents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allIntents.filter((intent) => {
      if (contextFilter && intent.context !== contextFilter) return false;
      if (statusFilter) {
        if (statusFilter === "PENDING") {
          if (!["PENDING", "PROCESSING"].includes(intent.status)) return false;
        } else if (intent.status !== statusFilter) {
          return false;
        }
      }
      if (q) {
        const haystack = [
          intent.intentCode,
          intent.providerReference,
          intent.context,
          intent.provider,
          intent.status,
          getGatewayReason(intent),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allIntents, contextFilter, statusFilter, searchTerm]);

  const handleCopyReference = async (value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Reference copied");
    } catch {
      toast.info(`Reference: ${value}`);
    }
  };

  const handleDownloadReceipt = async (intent) => {
    if (!intent?.contextEntity) return;
    const isDonation = intent.context === "DONATION";
    const path = isDonation
      ? `/donations/${intent.contextEntity}/receipt`
      : `/subscriptions/${intent.contextEntity}/receipt`;
    const filename = isDonation
      ? `CMDA-Donation-Receipt-${intent.contextEntity}.pdf`
      : `CMDA-Receipt-${intent.contextEntity}.pdf`;

    try {
      setDownloadingReceiptId(intent._id);
      await downloadAuthenticatedFile({
        path,
        filename,
        accessToken,
        dispatch,
      });
      toast.success("Receipt downloaded successfully");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "The receipt could not be downloaded. Please try again."));
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  const handleRequery = async (intent) => {
    if (requeryingIntents.includes(intent._id)) return;
    setRequeryingIntents((prev) => [...prev, intent._id]);

    try {
      const result = await requeryPaymentIntents({ intentId: intent._id }).unwrap();
      const outcome = result?.[0];
      if (outcome?.providerStatus === "success" || outcome?.providerStatus === "COMPLETED") {
        toast.success("Payment confirmed and synced to your account!");
        refetch();
      } else if (outcome?.friendlyMessage) {
        toast.info(outcome.friendlyMessage);
        refetch();
      } else if (outcome?.error) {
        toast.error(`Verification failed: ${outcome.error}`);
      } else {
        toast.info(`Payment status: ${outcome?.providerStatus || "No update yet"}`);
        refetch();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Unable to verify payment right now."));
    } finally {
      setRequeryingIntents((prev) => prev.filter((id) => id !== intent._id));
    }
  };

  const handleRequeryAll = async () => {
    if (requiresAttention.length === 0) {
      toast.info("No pending payments to verify");
      return;
    }

    toast.info(`Checking ${requiresAttention.length} payment(s)...`);
    for (const intent of requiresAttention) {
      await handleRequery(intent);
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  };

  if (compact) {
    if (isLoading || requiresAttention.length === 0) return null;
    return (
      <div className="bg-primaryTint border border-primaryTint2 rounded-xl p-4 mb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-primaryDark">
              {requiresAttention.length} payment{requiresAttention.length > 1 ? "s" : ""} awaiting confirmation
            </p>
            <p className="text-xs text-gray-600 mt-0.5">
              Already paid via Card or Bank Transfer? Click Verify All to sync immediately.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {onOpenTransactions && (
              <Button label="View Transactions" small variant="text" onClick={onOpenTransactions} />
            )}
            <Button
              label="Verify All"
              small
              variant="outlined"
              onClick={handleRequeryAll}
              loading={requeryingIntents.length > 0}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 mt-4">
      {/* Standardized KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-semibold uppercase text-gray-500">Total Transactions</p>
          <p className="text-xl font-bold text-ink mt-1">{summary.total}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-semibold uppercase text-green-700">Confirmed</p>
          <p className="text-xl font-bold text-green-700 mt-1">{summary.confirmed}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-semibold uppercase text-yellow-700">Pending</p>
          <p className="text-xl font-bold text-yellow-700 mt-1">{summary.pending}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-semibold uppercase text-red-700">Failed / Declined</p>
          <p className="text-xl font-bold text-red-700 mt-1">{summary.failed}</p>
        </div>
      </div>

      {/* Main Ledger Card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-6 space-y-5">
        {showTitle && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-bold text-ink">All Payment Transactions</h3>
              <p className="text-xs text-gray-600 mt-0.5">
                Unified ledger of your subscriptions, donations, events, and store orders.
              </p>
            </div>
            {requiresAttention.length > 0 && (
              <Button
                label={`Verify Pending (${requiresAttention.length})`}
                small
                variant="outlined"
                onClick={handleRequeryAll}
                loading={requeryingIntents.length > 0}
              />
            )}
          </div>
        )}

        {/* Search & Standardized Filter Pills */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
            <SearchBar
              onSearch={(v) => setSearchTerm(v)}
              placeholder="Search by reference, code, or type..."
              className="w-full md:max-w-sm"
            />
            <div className="flex flex-wrap gap-1.5">
              {STATUS_FILTERS.map((sf) => (
                <button
                  key={sf.value || "all-status"}
                  type="button"
                  onClick={() => setStatusFilter(sf.value)}
                  className={classNames(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors",
                    statusFilter === sf.value
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                  )}
                >
                  {sf.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TYPE_FILTERS.map((tf) => (
              <button
                key={tf.value || "all-types"}
                type="button"
                onClick={() => setContextFilter(tf.value)}
                className={classNames(
                  "px-3 py-1 rounded-full text-xs font-medium transition-colors",
                  contextFilter === tf.value
                    ? "bg-primaryTint text-primary font-semibold"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                )}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        <QueryFeedback
          label="transactions"
          loading={isLoading}
          error={isError ? error : null}
          empty={!isLoading && !isError && filteredIntents.length === 0}
          onRetry={refetch}
        />

        {!isLoading && !isError && filteredIntents.length > 0 && (
          <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
            {filteredIntents.map((intent) => {
              const statusMeta = STATUS_META[intent.status] || {
                label: intent.status,
                badge: "bg-gray-100 text-gray-700 border-gray-200",
                dot: "bg-gray-400",
              };
              const contextMeta = CONTEXT_META[intent.context] || {
                label: intent.context,
                pill: "bg-gray-100 text-gray-700",
              };
              const needsRequery = ["PENDING", "FAILED", "PROCESSING"].includes(intent.status);
              const isRequerying = requeryingIntents.includes(intent._id);
              const gatewayReason = intent.status !== "SUCCESSFUL" ? getGatewayReason(intent) : "";
              const canDownloadReceipt =
                intent.status === "SUCCESSFUL" &&
                ["SUBSCRIPTION", "DONATION"].includes(intent.context) &&
                Boolean(intent.contextEntity);

              return (
                <div
                  key={intent._id}
                  className="p-4 bg-white hover:bg-gray-50/70 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={classNames("px-2.5 py-0.5 rounded-full text-xs font-semibold", contextMeta.pill)}>
                        {contextMeta.label}
                      </span>
                      <span
                        className={classNames(
                          "inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border",
                          statusMeta.badge
                        )}
                      >
                        <span className={classNames("size-1.5 rounded-full", statusMeta.dot)} />
                        {statusMeta.label}
                      </span>
                      <span className="text-[11px] font-medium uppercase tracking-wide text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                        {intent.provider || "PAYSTACK"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <p className="text-base font-bold text-ink">
                        {formatCurrency(intent.amount, intent.currency || "NGN")}
                      </p>
                      <p className="text-xs text-gray-500">{formatDate(intent.createdAt).dateTime}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                      <span>
                        Code: <code className="font-mono text-gray-700">{intent.intentCode}</code>
                      </span>
                      {intent.providerReference && (
                        <button
                          type="button"
                          onClick={() => handleCopyReference(intent.providerReference)}
                          className="inline-flex items-center gap-1 text-primary hover:underline font-mono"
                          title="Click to copy payment reference"
                        >
                          Ref: {intent.providerReference}
                        </button>
                      )}
                    </div>

                    {gatewayReason && (
                      <p className="text-xs text-red-700 bg-red-50 border border-red-100 rounded-md px-2.5 py-1.5 mt-1">
                        {gatewayReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canDownloadReceipt && (
                      <Button
                        small
                        variant="outlined"
                        label={downloadingReceiptId === intent._id ? "Preparing..." : "Download Receipt"}
                        disabled={downloadingReceiptId === intent._id}
                        onClick={() => handleDownloadReceipt(intent)}
                      />
                    )}
                    {intent.status === "SUCCESSFUL" && intent.context === "ORDER" && intent.contextEntity && (
                      <Link
                        to={`/dashboard/store/orders/${intent.contextEntity}`}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg border border-primary text-primary text-xs font-semibold hover:bg-onPrimary transition-colors"
                      >
                        View Order
                      </Link>
                    )}
                    {intent.status === "SUCCESSFUL" && intent.context === "EVENT" && intent.contextData?.slug && (
                      <Link
                        to={`/dashboard/events/${intent.contextData.slug}`}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg border border-primary text-primary text-xs font-semibold hover:bg-onPrimary transition-colors"
                      >
                        View Event
                      </Link>
                    )}
                    {needsRequery && (
                      <Button
                        label={isRequerying ? "Verifying..." : "Verify Status"}
                        small
                        color={intent.status === "FAILED" ? "error" : "primary"}
                        onClick={() => handleRequery(intent)}
                        loading={isRequerying}
                        disabled={isRequerying}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentIntents;
