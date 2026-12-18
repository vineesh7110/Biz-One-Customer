import React, { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import QuoteOutcomeLayout from "./QuoteOutcomeLayout";
// Easebuzz lands here (via the server's /success redirect) after a quote is
// paid — send the customer on to their dashboard (this app).
const DASHBOARD_URL = "/dashboard/bizpoleone";
const REDIRECT_SECONDS = 5;
const PaymentSuccess = () => {
    const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);
    useEffect(() => {
        if (secondsLeft <= 0) {
            window.location.replace(DASHBOARD_URL);
            return;
        }
        const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
        return () => clearTimeout(id);
    }, [secondsLeft]);
    return (<QuoteOutcomeLayout title="Payment Successful" description="Thank you for your payment. Your transaction was completed successfully." Icon={CheckCircle2} iconWrap="bg-green-50 text-green-600 ring-green-200" showHeader={false}>
      <a href={DASHBOARD_URL} className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F3C625] px-6 py-3 text-sm font-semibold text-black shadow hover:bg-yellow-400 sm:w-auto">
        Go to Dashboard
        <ArrowRight className="h-4 w-4"/>
      </a>

      <p className="mt-4 text-xs text-gray-400" aria-live="polite">
        Taking you to your dashboard in {Math.max(secondsLeft, 0)}s…
      </p>
    </QuoteOutcomeLayout>);
};
export default PaymentSuccess;
