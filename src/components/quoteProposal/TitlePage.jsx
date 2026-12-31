import { A4_PAGE_STYLE } from "./a4Page";
import { Users, FileText, Star, UserCog, MapPin, Scale, Rocket, Shield, Settings, TrendingUp, } from "lucide-react";
const STAT_ICONS = { users: Users, doc: FileText, star: Star, team: UserCog };
const HIGHLIGHT_ICONS = { map: MapPin, scale: Scale };
const PILLAR_ICONS = {
    rocket: Rocket,
    shield: Shield,
    settings: Settings,
    growth: TrendingUp,
};
// eslint-disable-next-line react-refresh/only-export-components
export const DEFAULT_TITLE_PAGE = {
    eyebrow: "Proposal",
    title: "Business Proposal",
    quoteText: "We've helped thousands of startups take off, and continue to help more every day. Since 2020, we've been honored to be at the forefront of revolutionizing the entrepreneurial ecosystem and creating lasting positive impact across the country.",
    quoteAttribution: "Bizpole",
    heroImageUrl: "/quote.jpeg",
    stats: [
        { icon: "users", value: "180,000+", label: "Clients served across India" },
        { icon: "doc", value: "3,000", label: "Registrations done every month" },
        { icon: "star", value: "20,500+", label: "Five star Google reviews" },
        { icon: "team", value: "100+", label: "Team members at your service" },
    ],
    highlights: [
        { icon: "map", value: "705/748", label: "Districts served across India" },
        { icon: "scale", value: "16+", label: "Years of legal facilitation" },
    ],
    pillarsTitle: "World Class Service at Bare Minimum Price",
    pillars: [
        {
            icon: "rocket",
            title: "Start your business",
            items: [
                "Private Limited Company",
                "One Person Company",
                "Limited Liability Partnership",
                "Public Limited Company",
                "NGO/Section 8 Company",
                "Startup India Registration",
            ],
        },
        {
            icon: "shield",
            title: "Protect your business",
            items: [
                "Trademark Registration",
                "Reply to Trademark Objection",
                "Renew your Trademark",
                "License your Trademark",
                "Copyright Registration",
                "Reply to Copyright Objection",
            ],
        },
        {
            icon: "settings",
            title: "Manage your business",
            items: [
                "ROC Return Filing of Company",
                "LLP Annual Return Filing",
                "Appointment of Director",
                "Resignation of Director",
                "Change of Office Address",
                "Increasing Capital of Company",
                "Closure of Company",
            ],
        },
        {
            icon: "growth",
            title: "Grow your business",
            items: [
                "ISO Certification",
                "GST Registration",
                "Udyam Registration",
                "Funding Legal Support",
                "Legal Agreement Software",
            ],
        },
    ],
    footerLeft: "Project Proposal",
    footerCenter: "01 / 05",
    footerRight: "Confidential Document",
};
const BIZPOLE_LOGO = "/image.png";
// Cover shows only the issuing company's name.
const CompanyDetails = ({ company }) => (<div className="mt-3 border-l-[3px] border-[#F5C518] pl-3 text-[13px] font-bold text-[#1F2A44]">
    {company.name}
  </div>);
const TitlePage = ({ content = DEFAULT_TITLE_PAGE }) => {
    const c = content;
    return (<div className="printSection mx-auto flex w-full flex-col justify-between bg-white px-12 py-10 shadow-sm print:shadow-none print:ring-0" style={A4_PAGE_STYLE}>
      {/* Header */}
      <div className="flex items-start gap-8">
        <div className="shrink-0">
          <img src={BIZPOLE_LOGO} alt="Bizpole" className="h-12 w-auto object-contain"/>
          {c.tagline && (<div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-[#F5C518]">
              {c.tagline}
            </div>)}
        </div>
        <div className="flex-1 pt-1">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-[#1F2A44]">
            {c.title}
          </h1>
          {c.company && <CompanyDetails company={c.company}/>}
        </div>
      </div>

      {/* Intro quote + hero image */}
      <div className="mt-8 grid grid-cols-2 gap-8 rounded-lg bg-[#F7F9FC] p-8">
        {c.quoteText && (<div className="flex flex-col justify-center">
            <div className="h-1 w-20 bg-[#F5C518]"/>
            <p className="mt-6 text-[17px] font-bold leading-relaxed text-[#1F2A44]">
              "{c.quoteText}"
            </p>
            {c.quoteAttribution && (<div className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                — {c.quoteAttribution}
              </div>)}
          </div>)}
        {c.heroImageUrl && (<img src={c.heroImageUrl} alt="" className="h-full w-full rounded-lg object-cover" onError={(e) => {
                e.target.style.display = "none";
            }}/>)}
      </div>

      {/* Key numbers */}
      {c.stats && c.stats.length > 0 && (<div className="mt-9 grid grid-cols-4 gap-6">
          {c.stats.map(({ icon, value, label }) => {
                const Icon = STAT_ICONS[icon];
                return (<div key={label} className="text-center">
                <Icon className="mx-auto h-6 w-6 text-[#F5C518]" strokeWidth={1.8}/>
                <div className="mt-3 text-[22px] font-extrabold leading-none text-[#1F2A44]">
                  {value}
                </div>
                <div className="mt-2 text-[10px] font-medium uppercase leading-snug tracking-wide text-gray-500">
                  {label}
                </div>
              </div>);
            })}
        </div>)}

      {/* Highlight tiles */}
      {c.highlights && c.highlights.length > 0 && (<div className="mt-6 grid grid-cols-2 gap-6">
          {c.highlights.map(({ icon, value, label }) => {
                const Icon = HIGHLIGHT_ICONS[icon];
                return (<div key={label} className="flex flex-col items-center justify-center bg-[#F5C518] px-6 py-7 text-center">
                <Icon className="h-5 w-5 text-[#1F2A44]" strokeWidth={1.8}/>
                <div className="mt-2 text-[20px] font-extrabold leading-none text-[#1F2A44]">
                  {value}
                </div>
                <div className="mt-2 text-[10px] font-medium uppercase tracking-wide text-[#1F2A44]">
                  {label}
                </div>
              </div>);
            })}
        </div>)}

      {/* Service pillars */}
      {c.pillars && c.pillars.length > 0 && (<div className="mt-8 bg-[#F7F9FC] px-8 py-9">
          {c.pillarsTitle && (<>
              <h2 className="text-center text-[22px] font-semibold text-[#1F2A44]">
                {c.pillarsTitle}
              </h2>
              <div className="mx-auto mt-3 h-1 w-16 bg-[#F5C518]"/>
            </>)}
          <div className="mt-6 grid grid-cols-4 gap-3">
            {c.pillars.map(({ icon, title, items }) => {
                const Icon = PILLAR_ICONS[icon];
                return (<div key={title} className="rounded-xl bg-white px-3 py-4 text-center shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
                <Icon className="mx-auto h-5 w-5 text-[#F5C518]" strokeWidth={1.8}/>
                <div className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-[#1F2A44]">
                  {title}
                </div>
                <ul className="mt-3 space-y-1 text-left">
                  {items.map((item) => (<li key={item} className="flex items-center gap-1.5 whitespace-nowrap text-[8.5px] leading-none text-gray-600">
                      <span className="h-[3px] w-[3px] shrink-0 rounded-full bg-[#E05A47]"/>
                      {item}
                    </li>))}
                </ul>
              </div>);
            })}
          </div>
        </div>)}

      <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-5 text-[11px] text-gray-400">
        <span>{c.footerLeft}</span>
        <span className="rounded-full bg-[#F7F9FC] px-4 py-1 font-semibold text-[#1F2A44]">
          {c.footerCenter}
        </span>
        <span>{c.footerRight}</span>
      </div>
    </div>);
};
export default TitlePage;
