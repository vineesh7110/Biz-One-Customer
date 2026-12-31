import { A4_PAGE_STYLE } from "./a4Page";
import { Star, Building2, Network, MapPin } from "lucide-react";
// eslint-disable-next-line react-refresh/only-export-components
export const DEFAULT_SERVICE_REACH = {
    // Neutral copy until the live figures load (buildServiceReachContent).
    reviewsHeadline: "Trusted by Businesses Across India",
    reviewsSubline: "Startups and small businesses, from registration to compliance",
    mapTitle: "See Where All Our Customers Come From",
    mapBody: "Bizpole has served startups and small businesses across the length and breadth of India.",
    mapImageUrl: "/India%20District%20Map.png",
    mapImageAlt: "Bizpole customers across India",
    officeTitle: "Corporate Office",
    officeAddress: "Shornur Rd, Chakkanthara, Palakkad, Kerala 678004",
    officeMapUrl: "https://www.google.com/maps/search/?api=1&query=Shornur+Rd,+Chakkanthara,+Palakkad,+Kerala+678004",
    officeMapLabel: "View on Maps",
    centersTitle: "Facilitation Centers",
    centers: ["Bengaluru", "Mumbai", "Chennai"],
    footerLeft: "Project Proposal",
    footerCenter: "05 / 05",
    footerRight: "Confidential Document",
};
const BIZPOLE_LOGO = "/image.png";
const ServiceReachPage = ({ content = DEFAULT_SERVICE_REACH, }) => {
    const c = content;
    return (<div className="printSection mx-auto flex w-full flex-col bg-white shadow-sm print:shadow-none print:ring-0" style={A4_PAGE_STYLE}>
      {/* Yellow reviews band */}
      <div className="bg-[#F5C518] px-10 py-9">
        <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-white">
          {c.reviewsHeadline}
        </h1>
        {c.reviewsSubline && (<p className="mt-1 text-[13px] font-bold text-white">
            {c.reviewsSubline}
          </p>)}
        {(!!c.starCount || c.ratingBadge) && (<div className="mt-4 flex items-center gap-3">
            {!!c.starCount && (<div className="flex gap-0.5">
                {Array.from({ length: c.starCount }).map((_, i) => (<Star key={i} className="h-4 w-4 fill-white text-white"/>))}
              </div>)}
            {c.ratingBadge && (<span className="bg-white px-2.5 py-1 text-[10px] font-bold text-[#1F2A44]">
                {c.ratingBadge}
              </span>)}
          </div>)}
      </div>

      <div className="flex flex-1 flex-col justify-between px-10 pt-8">
        {/* Logo */}
        <div className="flex justify-end">
          <img src={BIZPOLE_LOGO} alt="Bizpole" className="h-14 w-auto object-contain"/>
        </div>

        {/* Map block — the map takes the wider column */}
        <div className="mt-4 grid grid-cols-5 items-center gap-8">
          <div className="col-span-2">
            <h2 className="max-w-[16rem] text-[22px] font-extrabold leading-snug tracking-tight text-[#1F2A44]">
              {c.mapTitle}
            </h2>
            <div className="mt-3 h-[3px] w-16 bg-[#F5C518]"/>
            {c.mapBody && (<p className="mt-5 text-[10.5px] leading-relaxed text-gray-600">
                {c.mapBody}
              </p>)}
            {c.topStates && c.topStates.length > 0 && (<div className="mt-6">
                {c.topStatesTitle && (<div className="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">
                    {c.topStatesTitle}
                  </div>)}
                <ul className="mt-2 divide-y divide-gray-100">
                  {c.topStates.map((s) => (<li key={s.name} className="flex items-center justify-between py-1.5 text-[11px] text-[#1F2A44]">
                      <span className="flex items-center gap-2">
                        <span className="h-[5px] w-[5px] rounded-full bg-[#F5C518]"/>
                        {s.name}
                      </span>
                      <span className="font-bold">{s.count}</span>
                    </li>))}
                </ul>
              </div>)}
          </div>
          <div className="col-span-3 flex h-[26rem] items-center justify-center">
            {c.mapImageUrl && (<img src={c.mapImageUrl} alt={c.mapImageAlt || "Customers across India"} className="h-full w-full object-contain" 
        /* Keep the plain panel rather than a broken-image icon when
           the artwork has not been added yet. */
        onError={(e) => {
                e.currentTarget.style.display = "none";
            }}/>)}
          </div>
        </div>

        {/* Office / centers */}
        <div className="mt-8 grid grid-cols-2 gap-10">
          <div className="pr-10">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#B8860B]" strokeWidth={2}/>
              <h3 className="text-[15px] font-extrabold text-[#1F2A44]">
                {c.officeTitle}
              </h3>
            </div>
            <div className="mt-2 h-[2px] w-10 bg-[#F5C518]"/>
            {c.officeAddress && (<p className="mt-5 text-[11px] text-[#1F2A44]">
                {c.officeAddress}
              </p>)}
            {c.officeMapUrl && (<a href={c.officeMapUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[10px] font-medium text-[#B8860B]">
                <MapPin className="h-3 w-3" strokeWidth={2}/>
                {c.officeMapLabel}
              </a>)}
          </div>

          <div className="border-l border-gray-200 pl-10">
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-[#B8860B]" strokeWidth={2}/>
              <h3 className="text-[15px] font-extrabold text-[#1F2A44]">
                {c.centersTitle}
              </h3>
            </div>
            <div className="mt-2 h-[2px] w-10 bg-[#F5C518]"/>
            <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2">
              {(c.centers || []).map((city) => (<li key={city} className="flex items-center gap-2 text-[11px] text-[#1F2A44]">
                  <span className="h-[4px] w-[4px] rounded-full bg-[#B8860B]"/>
                  {city}
                </li>))}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 flex items-center justify-between border-t border-gray-100 py-4 text-[9px] font-bold uppercase tracking-[0.15em] text-gray-400">
          <span>{c.footerLeft}</span>
          <span className="rounded-full border border-gray-200 px-4 py-1 text-[#1F2A44]">
            {c.footerCenter}
          </span>
          <span>{c.footerRight}</span>
        </div>
      </div>

      <div className="bg-[#1C1C1C] py-2.5 text-center text-[9px] text-white">
        Copyright © All rights reserved - Bizpole.com
      </div>
    </div>);
};
export default ServiceReachPage;
