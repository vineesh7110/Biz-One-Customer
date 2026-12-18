// Base address for client-facing quote links (/quotes/saved-preview/:id).
//
// The quote proposal page is served by this customer app itself
// (src/components/quoteProposal), so links use this app's own domain —
// localhost:5173 in dev, the customer site when hosted. No env setting needed.
export const getClientBaseUrl = () => window.location.origin;
