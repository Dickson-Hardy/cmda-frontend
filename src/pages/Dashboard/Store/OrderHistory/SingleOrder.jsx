import { useMemo } from "react";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import BackButton from "~/components/Global/BackButton/BackButton";
import QueryFeedback from "~/components/Global/QueryFeedback/QueryFeedback";
import StatusChip from "~/components/Global/StatusChip/StatusChip";
import { useGetSingleOrderQuery } from "~/redux/api/products/productsApi";
import { selectAuth } from "~/redux/features/auth/authSlice";
import convertToCapitalizedWords from "~/utilities/convertToCapitalizedWords";
import formatDate from "~/utilities/fomartDate";
import { formatCurrency, formatProductPrice } from "~/utilities/formatCurrency";

const SingleOrder = () => {
  const { id } = useParams();
  const { user } = useSelector(selectAuth);
  const {
    data: order = {},
    isLoading,
    isError,
    error,
    refetch,
  } = useGetSingleOrderQuery(id, { skip: !id, refetchOnMountOrArgChange: true });

  const DETAILS = useMemo(
    () => ({
      status: <StatusChip status={order.status} />,
      paymentReference: order.paymentReference,
      orderedOn: formatDate(order.createdAt).dateTime,
      totalAmount: formatCurrency(order.totalAmount, order.currency),
      shippingContactName: order.shippingContactName,
      shippingContactPhone: order.shippingContactPhone,
      shippingContactEmail: order.shippingContactEmail,
      shippingAddress: order.shippingAddress,
    }),
    [order]
  );

  return (
    <div>
      <BackButton label="Back to Orders History" to="/dashboard/store/orders" />

      {isLoading || isError ? (
        <div className="mt-6">
          <QueryFeedback
            isLoading={isLoading}
            isError={isError}
            error={error}
            onRetry={refetch}
            loadingMessage="Loading order details..."
            errorTitle="Could not load order details"
          />
        </div>
      ) : (
      <div className="flex flex-col md:flex-row gap-8 mt-6">
        <section className="bg-white shadow-sm rounded-xl p-6 w-full lg:w-1/2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Object.entries(DETAILS).map(([key, value]) => (
              <div
                key={key}
                className={["shippingContactEmail", "shippingAddress"].includes(key) ? "md:col-span-2" : "col-span-1"}
              >
                <h5 className="text-gray-600 uppercase text-xs font-semibold mb-1">{convertToCapitalizedWords(key)}</h5>
                <p className="text-sm font-medium">{value || "N/A"}</p>
              </div>
            ))}
            <div className="md:col-span-2">
              <h4 className="text-xs font-semibold text-gray-600 uppercase mb-1">Products</h4>
              <div className="py-1 px-1 overflow-x-auto">
                <table className="table-auto text-sm w-full font-medium">
                  <tbody>
                    {order.products?.map((item, v) => (
                      <tr key={v}>
                        <td className="px-2 py-1">{item?.quantity}</td>
                        <td className="px-2 py-1">X</td>
                        <td className="px-1 py-1 font-medium flex items-center gap-1.5">
                          {item?.product?.featuredImageUrl ? (
                            <img
                              src={item.product.featuredImageUrl}
                              alt={item?.product?.name || "Ordered product"}
                              className="size-8 rounded-lg object-cover bg-onPrimaryContainer shrink-0"
                            />
                          ) : (
                            <div className="size-8 rounded-lg bg-onPrimaryContainer shrink-0" />
                          )}
                          <div>
                            <h5 className="truncate text-sm font-medium">
                              {item?.product?.name || "Unavailable Product"}
                            </h5>
                            {item?.size || item?.color ? (
                              <p className="text-xs">
                                {item?.size ? "Size: " + item.size : ""}{" "}
                                {item?.color ? "Color: " + item.color : ""}{" "}
                              </p>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-2 py-1 font-medium">
                          {item?.product ? formatProductPrice(item.product, user?.role) : "N/A"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white shadow rounded-xl w-full pt-6 lg:w-1/2">
          <div className="flex items-center justify-between gap-6 px-6 pb-6">
            <h3 className="font-bold text-base">Order Timeline</h3>
          </div>
          <div className="px-6 pb-6 text-sm pl-10">
            <ol className="relative border-l-4 border-gray-200">
              <li className="mb-10 ml-6">
                <span className="absolute -left-3 flex items-center justify-center w-6 h-6 bg-primary rounded-full ring-8 ring-onPrimaryContainer" />
                <div className="flex items-center justify-between mb-1 pl-1">
                  <h3 className="text-sm uppercase font-semibold text-gray-900">Created</h3>
                  <span className="block text-sm font-normal leading-none text-gray-400">
                    {formatDate(order.createdAt).dateTime}
                  </span>
                </div>
                <p className="mb-4 font-normal text-gray-500 pl-1">Your order has been created successfully</p>
              </li>
              {order.orderTimeline?.map((event, index) => (
                <li key={index} className="mb-10 ml-6">
                  <span className="absolute -left-3 flex items-center justify-center w-6 h-6 bg-primary rounded-full ring-8 ring-onPrimaryContainer" />
                  <div className="flex items-center justify-between mb-1 pl-1">
                    <h3 className="text-sm uppercase font-semibold text-gray-900">{event.status}</h3>
                    <span className="block text-sm font-normal leading-none text-gray-400">
                      {formatDate(event.date).dateTime}
                    </span>
                  </div>
                  <p className="mb-4 font-normal text-gray-500 pl-1">{event.comment}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
      )}
    </div>
  );
};

export default SingleOrder;
