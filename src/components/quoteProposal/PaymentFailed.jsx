import React from "react";
// Easebuzz lands here (via the server's /failure redirect) when a quote payment
// fails — send the customer back to their dashboard (this app).
const DASHBOARD_URL = "/dashboard/bizpoleone";
const PaymentFailed = () => {
    return (<div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-red-50 to-red-100">
      <div className="bg-white shadow-xl rounded-lg p-8 max-w-md w-full flex flex-col items-center">
        <svg className="h-16 w-16 text-red-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"/>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M8 12l2 2l4-4" className="text-red-600"/>
        </svg>
        <h2 className="text-2xl font-bold text-red-700 mb-2">Payment Failed</h2>
        <p className="text-red-700 mb-6">Sorry, your payment could not be processed. Please try again or contact support.</p>
        <a href={DASHBOARD_URL} className="px-6 py-2 rounded bg-red-600 text-white font-semibold hover:bg-red-700 transition">Go to Dashboard</a>
      </div>
    </div>);
};
export default PaymentFailed;
