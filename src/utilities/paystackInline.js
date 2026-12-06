const PAYSTACK_INLINE_V2_URL = "https://js.paystack.co/v2/inline.js";

let scriptPromise = null;

function loadPaystackInlineV2() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Paystack Inline requires a browser environment"));
  }
  if (window.PaystackPop) {
    return Promise.resolve(window.PaystackPop);
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${PAYSTACK_INLINE_V2_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.PaystackPop), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Paystack InlineJS v2")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = PAYSTACK_INLINE_V2_URL;
    script.async = true;
    script.onload = () => {
      if (window.PaystackPop) {
        resolve(window.PaystackPop);
      } else {
        scriptPromise = null;
        reject(new Error("PaystackPop did not initialize"));
      }
    };
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Failed to load Paystack InlineJS v2"));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

/**
 * Opens Paystack InlineJS v2 popup using a server-generated `access_code`
 * (no frontend public key required). Gracefully falls back to `checkoutUrl`
 * redirect if `accessCode` is unavailable or if the inline script is blocked.
 */
export async function launchPaystackCheckout({
  accessCode,
  checkoutUrl,
  onSuccess,
  onCancel,
  onError,
}) {
  if (accessCode) {
    try {
      const PaystackPop = await loadPaystackInlineV2();
      const popup = new PaystackPop();
      popup.resumeTransaction(accessCode, {
        onSuccess: (transaction) => {
          onSuccess?.(transaction);
        },
        onCancel: () => {
          onCancel?.();
        },
        onError: (error) => {
          onError?.(error);
        },
      });
      return { mode: "inline" };
    } catch (err) {
      console.warn("Paystack InlineJS v2 unavailable, falling back to redirect checkout:", err);
    }
  }

  if (checkoutUrl) {
    window.open(checkoutUrl, "_self");
    return { mode: "redirect" };
  }

  throw new Error("The payment provider did not return a checkout session");
}
