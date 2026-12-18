// Ported from Bizpole-One-Client src/Layouts/SuperAdmin/pages/ServiceOg/components/useServiceFormState.ts (customer-site copy).
import { useCallback, useEffect, useMemo, useState } from "react";
import { getServiceFormState } from "./serviceFormLinkApi";
import { indexCells } from "./serviceFormState";
const toId = (v) => {
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : null;
};
/**
 * Loads what was already submitted for one service form, so the screen can
 * prefill it and lock what isn't editable. See serviceFormState.ts for the
 * rules. `enabled` lets a panel that is mounted but collapsed skip the request.
 */
export function useServiceFormState(params) {
    const CompanyID = toId(params.CompanyID);
    const ServiceID = toId(params.ServiceID);
    const ServiceDetailID = toId(params.ServiceDetailID);
    const OrderID = toId(params.OrderID);
    const FormID = toId(params.FormID);
    const SubFormID = toId(params.SubFormID);
    const enabled = (params.enabled ?? true) && !!(CompanyID && ServiceID && FormID && SubFormID);
    const [cells, setCells] = useState([]);
    const [repetitions, setRepetitions] = useState({});
    const [hasSubmission, setHasSubmission] = useState(false);
    const [loading, setLoading] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState(null);
    // Bumped to refetch after a submit.
    const [version, setVersion] = useState(0);
    useEffect(() => {
        if (!enabled)
            return;
        let cancelled = false;
        setLoading(true);
        setError(null);
        getServiceFormState({
            CompanyID: CompanyID,
            ServiceID: ServiceID,
            ServiceDetailID,
            OrderID,
            FormID: FormID,
            SubFormID: SubFormID,
        })
            .then((res) => {
            if (cancelled)
                return;
            setCells(res.cells);
            setRepetitions(res.repetitions);
            setHasSubmission(res.hasSubmission);
            setLoaded(true);
        })
            .catch((err) => {
            if (cancelled)
                return;
            setError(err?.message || "Could not load the saved answers.");
        })
            .finally(() => {
            if (!cancelled)
                setLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [enabled, CompanyID, ServiceID, ServiceDetailID, OrderID, FormID, SubFormID, version]);
    const cellsByKey = useMemo(() => indexCells(cells), [cells]);
    const reload = useCallback(() => setVersion((v) => v + 1), []);
    return { cells, cellsByKey, repetitions, hasSubmission, loading, loaded, error, reload };
}
