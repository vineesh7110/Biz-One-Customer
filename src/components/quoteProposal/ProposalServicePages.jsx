import React from "react";
import A4Fit from "./A4Fit";
import ServiceQuotePage from "./ServiceQuotePage";
import ServiceDocumentsPage from "./ServiceDocumentsPage";
import ServiceBenefitsPage from "./ServiceBenefitsPage";
import ServiceReachPage from "./ServiceReachPage";
import ServiceTermsPages from "./ServiceTermsPages";
import { buildServiceQuoteContent, buildServiceDocumentsContent, buildServiceBenefitsContent, buildServiceTermsContent, buildServiceReachContent, } from "./proposalContentAdapters";
/**
 * Quote lines grouped by service, in first-seen order: the same service on
 * several lines gets one set of pages. Lines without a ServiceID stay apart.
 */
const groupByService = (lines) => {
    const groups = [];
    const byId = new Map();
    for (const line of lines) {
        const id = line?.ServiceID;
        if (!id) {
            groups.push([line]);
            continue;
        }
        const existing = byId.get(id);
        if (existing)
            existing.push(line);
        else {
            const group = [line];
            byId.set(id, group);
            groups.push(group);
        }
    }
    return groups;
};
/**
 * The sheets that follow the quotation: Quote / Documents / Benefits for each
 * service on the quote, then the Reach page and the Terms sheets.
 */
const ProposalServicePages = ({ serviceDetails, content, termsRef, onPay, }) => {
    const { serviceExtrasMap, relationshipManager, terms, coverStats } = content;
    return (<>
      {groupByService(serviceDetails).map((group, i) => {
            const svc = group[0];
            const extras = svc.ServiceID ? serviceExtrasMap[svc.ServiceID] : undefined;
            return (<React.Fragment key={svc.ServiceID ?? `line-${i}`}>
            <A4Fit className="mt-8 print:mt-0">
              <ServiceQuotePage content={buildServiceQuoteContent(group, { extras, relationshipManager })} onPay={onPay}/>
            </A4Fit>
            <A4Fit className="mt-8 print:mt-0">
              <ServiceDocumentsPage content={buildServiceDocumentsContent(extras, {
                    serviceName: svc.ItemName,
                })}/>
            </A4Fit>
            <A4Fit className="mt-8 print:mt-0">
              <ServiceBenefitsPage content={buildServiceBenefitsContent(svc.ItemName || "", extras)}/>
            </A4Fit>
          </React.Fragment>);
        })}

      <A4Fit className="mt-8 print:mt-0">
        <ServiceReachPage content={buildServiceReachContent(coverStats)}/>
      </A4Fit>
      <div ref={termsRef}>
        <A4Fit className="mt-8 print:mt-0">
          <ServiceTermsPages content={buildServiceTermsContent(terms)}/>
        </A4Fit>
      </div>
    </>);
};
export default ProposalServicePages;
