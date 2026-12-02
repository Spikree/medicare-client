import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";

const ACTIVATION_TIMEOUT = 15_000;
const RETRY_DELAY = 2_000;

export default function SuccessPage() {
  const [searchParams] = useSearchParams();
  const { state } = useLocation();
  const checkAuth = useAuthStore((store) => store.checkAuth);
  const entitled = useAuthStore((store) => store.authUser?.entitlement?.entitled === true);
  const [attempt, setAttempt] = useState(0);
  const [activation, setActivation] = useState<"activating" | "waiting" | "active">("activating");

  const redirectStatus = searchParams.get("redirect_status");
  const setupIntent = searchParams.get("setup_intent");
  const paymentIntent = searchParams.get("payment_intent");
  const confirmed = redirectStatus !== null || setupIntent !== null || paymentIntent !== null
    ? redirectStatus === "succeeded" &&
      (setupIntent?.startsWith("seti_") === true || paymentIntent?.startsWith("pi_") === true)
    : state?.confirmedIntent === "setup" || state?.confirmedIntent === "payment";

  const requestedPath: unknown = searchParams.get("returnTo") ?? state?.returnTo;
  const returnTo = typeof requestedPath === "string" &&
    /^\/patientAiSummary\/[^/?#\\]+\/[^/?#\\]+$/.test(requestedPath) &&
    new URL(requestedPath, window.location.origin).pathname === requestedPath
    ? requestedPath
    : null;

  useEffect(() => {
    if (!confirmed) return;

    const controller = new AbortController();
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const deadline = setTimeout(() => {
      controller.abort();
      clearTimeout(retryTimer);
      setActivation("waiting");
    }, ACTIVATION_TIMEOUT);

    async function refreshAccess() {
      const user = await checkAuth({ background: true, signal: controller.signal });
      if (controller.signal.aborted) return;

      if (user?.entitlement?.entitled === true) {
        clearTimeout(deadline);
        setActivation("active");
      } else {
        retryTimer = setTimeout(refreshAccess, RETRY_DELAY);
      }
    }

    void refreshAccess();

    return () => {
      controller.abort();
      clearTimeout(deadline);
      clearTimeout(retryTimer);
    };
  }, [attempt, checkAuth, confirmed]);

  const isActive = confirmed && activation === "active" && entitled;
  const isActivating = confirmed && activation === "activating";
  const Icon = isActive ? CheckCircle2 : isActivating ? Loader2 : confirmed ? Clock : XCircle;
  const heading = isActive ? "Access is active"
    : isActivating ? "Activating access…"
      : confirmed ? "Activation is taking longer than expected" : "Checkout not completed";
  const message = isActive ? "You can now use AI Summary."
    : isActivating ? "Stripe confirmed checkout. We’re checking that your access has been updated."
      : confirmed ? "You don’t need to start checkout again. Check again in a moment."
        : "No successful payment or trial setup was confirmed.";

  return (
    <div className="flex h-screen w-full items-center justify-center bg-surface p-4">
      <Card className="animate-fade-in-up w-full max-w-md p-8 text-center shadow-lg">
        <span
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
            isActive ? "bg-success/10 text-success"
              : confirmed ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"
          }`}
        >
          <Icon className={`h-7 w-7${isActivating ? " animate-spin" : ""}`} />
        </span>

        <div role="status">
          <h1 className="mt-5 text-xl font-semibold tracking-tight">{heading}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{message}</p>
        </div>

        {isActive ? (
          <Button asChild size="lg" className="mt-7 w-full">
            <Link to={returnTo ?? "/dashboard"} replace>
              {returnTo ? "Back to AI Summary" : "Go to dashboard"}
            </Link>
          </Button>
        ) : confirmed ? (
          !isActivating && (
            <Button
              size="lg"
              className="mt-7 w-full"
              onClick={() => {
                setActivation("activating");
                setAttempt((previous) => previous + 1);
              }}
            >
              Check again
            </Button>
          )
        ) : (
          <Button asChild size="lg" className="mt-7 w-full">
            <Link to="/checkOut" state={{ returnTo }} replace>Back to checkout</Link>
          </Button>
        )}
      </Card>
    </div>
  );
}
