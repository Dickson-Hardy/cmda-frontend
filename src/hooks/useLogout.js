import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useLogoutAllMutation } from "~/redux/api/auth/authApi";
import { useUnsubscribeFromPushMutation } from "~/redux/api/notification/notificationApi";
import { setUser } from "~/redux/features/auth/authSlice";
import { clearTokens } from "~/redux/features/auth/tokenSlice";
import { removeLocalPushSubscription } from "~/utilities/pwa";

/** Signs the member out everywhere, then returns to the login page. */
export const useLogout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [unsubscribeFromPush] = useUnsubscribeFromPushMutation();
  const [logoutAll] = useLogoutAllMutation();

  return async () => {
    try {
      const endpoint = await removeLocalPushSubscription();
      if (endpoint) await unsubscribeFromPush({ endpoint }).unwrap();
    } catch (_) {
      // Push cleanup failure must not block logout.
    }
    // Let the next member who signs in on this device be re-linked for push.
    sessionStorage.removeItem("cmda_push_relinked");
    try {
      await logoutAll().unwrap();
    } catch (_) {
      // Still clear local state if the server call fails (offline, expired token, etc.).
    }
    dispatch(clearTokens());
    dispatch(setUser(null));
    navigate("/login", { replace: true });
  };
};
