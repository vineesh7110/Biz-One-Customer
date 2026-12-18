import React from "react";
// showHeader={false}: card only, no logo header bar (payment success).
const QuoteOutcomeLayout = ({ title, description, Icon, iconWrap, children, showHeader = true }) => (<div className="flex min-h-screen w-full flex-col bg-gradient-to-br from-slate-50 to-slate-100">
    {showHeader && (<header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center px-3 py-2 sm:px-4 sm:py-3">
          <img src="/image.png" alt="Bizpole Logo" className="h-10 w-auto object-contain sm:h-16"/>
        </div>
      </header>)}

    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E7E9EC] bg-white shadow-xl">
        <div className="h-1.5 bg-[#F5C518]"/>

        <div className="px-6 py-8 text-center sm:px-10 sm:py-10">
          <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ring-8 ${iconWrap}`}>
            <Icon className="h-8 w-8" strokeWidth={2}/>
          </div>

          <h1 className="mt-6 text-2xl font-semibold text-[#1F2A44]">{title}</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-gray-500">{description}</p>

          {children}
        </div>
      </div>
    </main>
  </div>);
export default QuoteOutcomeLayout;
