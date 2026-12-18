import React from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, PencilLine, XCircle } from "lucide-react";
import QuoteOutcomeLayout from "./QuoteOutcomeLayout";
const STATUS_CONFIG = {
    4: {
        title: "Modification Requested",
        description: "Thanks for sharing your changes. Your request has been sent to your Bizpole advisor.",
        Icon: PencilLine,
        iconWrap: "bg-[#FEF9E9] text-[#B8860B] ring-[#F5C518]/40",
        steps: [
            "Your advisor reviews the changes you asked for.",
            "A revised quote is prepared for you.",
            "We'll share the updated quote with you once it's ready.",
        ],
    },
    2: {
        title: "Quote Declined",
        description: "Thanks for letting us know. If you change your mind, just reach out to your Bizpole advisor.",
        Icon: XCircle,
        iconWrap: "bg-red-50 text-red-500 ring-red-200",
    },
    3: {
        title: "Payment Received",
        description: "Your payment has been received and your quote has been converted to an order.",
        Icon: CheckCircle2,
        iconWrap: "bg-green-50 text-green-600 ring-green-200",
    },
};
const DEFAULT_CONFIG = {
    title: "Response Recorded",
    description: "Your response to this quote has been recorded.",
    Icon: CheckCircle2,
    iconWrap: "bg-green-50 text-green-600 ring-green-200",
};
const StatusPage = () => {
    const [searchParams] = useSearchParams();
    const { steps, ...config } = STATUS_CONFIG[Number(searchParams.get("status"))] || DEFAULT_CONFIG;
    return (<QuoteOutcomeLayout {...config}>
      {steps && (<div className="mt-8 rounded-xl bg-[#F7F9FC] p-5 text-left">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
            What happens next
          </p>
          <ol className="space-y-3">
            {steps.map((step, i) => (<li key={step} className="flex items-start gap-3 text-sm text-[#374151]">
                <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#1F2A44] text-xs font-semibold text-[#F5C518]">
                  {i + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>))}
          </ol>
        </div>)}

      <p className="mt-8 text-xs text-gray-400">You can safely close this page.</p>
    </QuoteOutcomeLayout>);
};
export default StatusPage;
