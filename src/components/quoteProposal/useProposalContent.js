import { useEffect, useState } from "react";
import { getTermsByService, getProposalCoverStats, getServiceMasterExtras } from "../../api/QuoteProposalApi";
/**
 * Everything the proposal sheets need beyond the quote itself: terms for the
 * main (first) service, each service's Service Master content, the quote's
 * relationship manager (its BDE) and the live cover-page stats. Shared by the
 * customer quote link and the admin quote page so both render the same pages.
 */
export function useProposalContent(quote) {
    const [terms, setTerms] = useState("");
    const [serviceExtrasMap, setServiceExtrasMap] = useState({});
    const [coverStats, setCoverStats] = useState();
    const quoteId = quote?.QuoteID;
    useEffect(() => {
        getProposalCoverStats()
            .then((res) => {
            if (res?.success && res.data)
                setCoverStats(res.data);
        })
            .catch(() => { });
    }, []);
    useEffect(() => {
        if (!quoteId)
            return;
        let cancelled = false;
        const details = quote?.ServiceDetails || [];
        const mainServiceID = details[0]?.ServiceID;
        if (mainServiceID) {
            getTermsByService(mainServiceID)
                .then((res) => {
                if (cancelled)
                    return;
                const row = res?.success && Array.isArray(res.data) ? res.data[0] : null;
                setTerms(row?.TermsAndCondition || "");
            })
                .catch(() => {
                if (!cancelled)
                    setTerms("");
            });
        }
        const serviceIds = Array.from(new Set(details.map((svc) => svc.ServiceID).filter(Boolean)));
        Promise.all(serviceIds.map(async (id) => {
            try {
                const res = await getServiceMasterExtras(id);
                return [id, res?.success ? res.data : null];
            }
            catch {
                return [id, null];
            }
        })).then((entries) => {
            if (cancelled)
                return;
            setServiceExtrasMap(Object.fromEntries(entries.filter((entry) => !!entry[1])));
        });
        return () => {
            cancelled = true;
        };
        // Re-fetch only when a different quote is loaded.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [quoteId]);
    return {
        terms,
        serviceExtrasMap,
        relationshipManager: quote?.relationshipManager ?? null,
        coverStats,
    };
}
