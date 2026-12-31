import { A4_PAGE_STYLE } from "./a4Page";
import { Shield, Building2, Infinity as InfinityIcon, ArrowLeftRight, Wallet, Users, TrendingUp, Landmark, BadgeCheck, } from "lucide-react";
const ICONS = {
    shield: Shield,
    building: Building2,
    infinity: InfinityIcon,
    transfer: ArrowLeftRight,
    wallet: Wallet,
    users: Users,
    growth: TrendingUp,
    bank: Landmark,
    badge: BadgeCheck,
};
// eslint-disable-next-line react-refresh/only-export-components
export const DEFAULT_SERVICE_BENEFITS = {
    eyebrow: "Section C",
    title: "Benefits of",
    titleAccent: "Private Limited Company",
    subtitle: "Strategic advantages designed to help your startup scale with confidence, credibility, and security.",
    benefits: [
        {
            icon: "shield",
            title: "Limited Liability Protection",
            description: "The liability of shareholders is limited to their shareholding in the company. Their personal assets are protected from business debts and liabilities. This ensures that personal wealth remains separate from business risks.",
        },
        {
            icon: "building",
            title: "Separate Legal Entity",
            description: "A Private Limited Company is a separate legal entity distinct from its shareholders and directors. It can own property, enter into contracts, sue and be sued in its own name. The company continues to exist regardless of changes in ownership or management.",
        },
        {
            icon: "infinity",
            title: "Perpetual Succession",
            description: "The company continues to exist perpetually until it is legally dissolved. Change in membership or death/insolvency of members does not affect the existence of the company. The company's existence is not impacted by the death or departure of any member.",
        },
        {
            icon: "transfer",
            title: "Easy Transferability of Shares",
            description: "Shares of a Private Limited Company can be easily transferred subject to the provisions of Articles of Association. This makes it easier for shareholders to exit or for new investors to enter the company.",
        },
        {
            icon: "wallet",
            title: "Tax Benefits",
            description: "Private Limited Companies are taxed at flat rates (lower than individual tax rates in many cases). They are eligible for various tax deductions under Income Tax Act. Better tax planning opportunities are available compared to other business structures.",
        },
        {
            icon: "users",
            title: "Ownership and Management",
            description: "The ownership (shareholders) and management (directors) can be separate. Professional management can be appointed to run the company. This allows for better corporate governance and professionalization of the business.",
        },
    ],
    footerLeft: "Project Proposal",
    footerCenter: "04 / 04",
    footerRight: "Confidential Document",
};
const BIZPOLE_LOGO = "/image.png";
const ServiceBenefitsPage = ({ content = DEFAULT_SERVICE_BENEFITS, }) => {
    const c = content;
    return (<div className="printSection mx-auto flex w-full flex-col bg-white shadow-sm print:shadow-none print:ring-0" style={A4_PAGE_STYLE}>
      {/* Dark hero band */}
      <div className="bg-[#1C1C1C] px-10 py-9 text-center">
        {c.eyebrow && (<div className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-[#F5C518]">
            <span className="h-px w-4 bg-[#F5C518]"/>
            {c.eyebrow}
            <span className="h-px w-4 bg-[#F5C518]"/>
          </div>)}
        <h1 className="mt-4 text-[28px] font-extrabold leading-tight tracking-tight text-white">
          {c.title}
        </h1>
        {c.titleAccent && (<div className="text-[28px] font-extrabold leading-tight tracking-tight text-[#F5C518]">
            {c.titleAccent}
          </div>)}
        {c.subtitle && (<p className="mx-auto mt-3 max-w-[26rem] text-[10.5px] leading-relaxed text-gray-400">
            {c.subtitle}
          </p>)}
      </div>

      {/* Benefit cards */}
      <div className="grid flex-1 grid-cols-2 content-evenly gap-6 px-10 py-9">
        {c.benefits.map((b, i) => {
            const Icon = ICONS[b.icon] || Shield;
            return (<div key={b.title} className="relative overflow-hidden rounded-lg border border-gray-200 px-5 py-5">
              {/* Ghost index in the corner */}
              <span className="pointer-events-none absolute right-4 top-2 text-[34px] font-extrabold leading-none text-gray-100">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#1C1C1C]">
                <Icon className="h-4 w-4 text-[#F5C518]" strokeWidth={2}/>
              </div>
              <h3 className="relative mt-5 text-[13px] font-bold text-[#1F2A44]">
                {b.title}
              </h3>
              <p className="mt-3 text-[10.5px] leading-relaxed text-gray-600">
                {b.description}
              </p>
            </div>);
        })}
      </div>

      {/* Brand + footer */}
      <div className="px-10">
        <div className="flex justify-end pb-3">
          <img src={BIZPOLE_LOGO} alt="Bizpole" className="h-10 w-auto object-contain"/>
        </div>
        <div className="flex items-center justify-between border-t border-gray-100 py-4 text-[9px] font-bold uppercase tracking-[0.15em] text-gray-400">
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
export default ServiceBenefitsPage;
