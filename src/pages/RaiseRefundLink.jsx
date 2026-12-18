import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import SigninModal from "../components/Modals/SigninModal";
import { getSecureItem, setSecureItem } from "../utils/secureStorage";
import { clearSession } from "../utils/authSession";

// Landing page for the refund link our team copies from CRM Order › Refund
// (/raise-refund?order=<order code>&company=<CompanyID>).
//
// The link carries no credentials: the customer signs in with their normal OTP,
// we select the order's company, then open Profile › Refunds with the "Request
// Refund" window for that order (Refunds reads ?raise=<order code>). The server
// only accepts a refund on an order that belongs to the signed-in customer.

const readUser = () => {
  try {
    const raw = getSecureItem("user");
    return raw && typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
};

// A customer session (not an associate/partner one).
const customerSignedIn = () => {
  const user = readUser();
  return Boolean(localStorage.getItem("token") && user && user.CustomerID);
};

export default function RaiseRefundLink() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const orderCode = (params.get("order") || "").trim();
  const companyId = (params.get("company") || "").trim();

  const [showSignin, setShowSignin] = useState(false);
  const [error, setError] = useState("");

  // Select the order's company (when this account has it) and open the refund window.
  const continueToRefund = useCallback(() => {
    const user = readUser();
    const companies = Array.isArray(user?.Companies) ? user.Companies : [];

    if (companyId) {
      const company = companies.find((c) => String(c.CompanyID) === String(companyId));
      if (!company) {
        setError(
          "This order isn't linked to the account you're signed in with. Please sign in with the mobile number or email used for this order."
        );
        return;
      }
      const name = company.BusinessName || company.CompanyName || "";
      setSecureItem("selectedCompany", JSON.stringify({ CompanyID: company.CompanyID, CompanyName: name, State: company.State || "" }));
      setSecureItem("CompanyId", String(company.CompanyID));
      window.dispatchEvent(new Event("company-switched"));
    }

    navigate(`/profile/refunds?raise=${encodeURIComponent(orderCode)}`, { replace: true });
  }, [companyId, orderCode, navigate]);

  useEffect(() => {
    if (!orderCode) {
      setError("This refund link is incomplete. Please open the full link you received.");
      return;
    }
    if (customerSignedIn()) continueToRefund();
    else setShowSignin(true);
  }, [orderCode, continueToRefund]);

  const signInWithAnotherAccount = () => {
    clearSession();
    setError("");
    setShowSignin(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-sm w-full bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
        {error ? (
          <>
            <h1 className="text-lg font-semibold text-gray-800 mb-2">Can't open this refund request</h1>
            <p className="text-sm text-gray-600 mb-6">{error}</p>
            <div className="flex flex-col gap-2">
              {orderCode && (
                <button
                  onClick={signInWithAnotherAccount}
                  className="px-5 py-2.5 rounded-lg text-sm font-semibold text-gray-900 bg-yellow-400 hover:bg-yellow-500"
                >
                  Sign in with another account
                </button>
              )}
              <Link to="/" className="px-5 py-2.5 rounded-lg text-sm font-semibold text-gray-600 border border-gray-200 hover:bg-gray-50">
                Go to Bizpole
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-lg font-semibold text-gray-800 mb-2">Request a refund</h1>
            <p className="text-sm text-gray-600 mb-6">
              Order <span className="font-semibold">#{orderCode}</span>. Please sign in with the mobile number or email
              registered with us to continue.
            </p>
            <button
              onClick={() => setShowSignin(true)}
              className="w-full px-5 py-2.5 rounded-lg text-sm font-semibold text-gray-900 bg-yellow-400 hover:bg-yellow-500"
            >
              Sign in to continue
            </button>
          </>
        )}
      </div>

      {showSignin && (
        <SigninModal
          isOpen={showSignin}
          onClose={() => setShowSignin(false)}
          // Stay on this flow after OTP instead of the default dashboard redirect.
          onSuccess={() => {
            setShowSignin(false);
            continueToRefund();
          }}
        />
      )}
    </div>
  );
}
