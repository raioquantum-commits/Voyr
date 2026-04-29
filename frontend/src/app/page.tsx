import React from "react";
import {
  PiPaperPlaneRightFill,
  PiCaretDownBold,
  PiGlobeFill,
  PiMagicWandFill,
  PiCalendarBlankFill,
  PiUsersFill,
  PiMapPinFill,
  PiShieldCheckFill,
  PiWalletFill,
  PiHeadsetFill,
  PiChatCircleDotsFill,
  PiCreditCardFill,
  PiBriefcaseFill,
  PiArrowRightBold,
} from "react-icons/pi";

const destinations = [
  {
    name: "Bali, Indonesia",
    price: "₹29,999",
    tag: "Bestseller",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Maldives",
    price: "₹49,999",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Dubai, UAE",
    price: "₹33,999",
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Switzerland",
    price: "₹79,999",
    image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=900&q=80",
  },
];

const features = [
  {
    icon: <PiMagicWandFill className="h-6 w-6" />,
    title: "AI-Powered Itineraries",
    body: "Smart recommendations tailored just for you",
    bg: "bg-violet-100",
    color: "text-violet-600",
  },
  {
    icon: <PiShieldCheckFill className="h-6 w-6" />,
    title: "Best Price Guarantee",
    body: "We ensure you get the best value always",
    bg: "bg-emerald-100",
    color: "text-emerald-600",
  },
  {
    icon: <PiWalletFill className="h-6 w-6" />,
    title: "Secure Payments",
    body: "100% secure payment and booking",
    bg: "bg-orange-100",
    color: "text-orange-500",
  },
  {
    icon: <PiHeadsetFill className="h-6 w-6" />,
    title: "24/7 Support",
    body: "We're here for you, anytime, anywhere",
    bg: "bg-blue-100",
    color: "text-blue-600",
  },
];

const steps = [
  {
    icon: <PiChatCircleDotsFill className="h-8 w-8" />,
    iconClass: "text-slate-600",
    title: "Tell Us Your Preferences",
    body: "Share your destination, dates, budget and travel style.",
  },
  {
    icon: <PiMagicWandFill className="h-8 w-8" />,
    iconClass: "text-amber-500",
    title: "AI Builds Your Itinerary",
    body: "Our AI creates a personalized itinerary just for you.",
  },
  {
    icon: <PiCreditCardFill className="h-8 w-8" />,
    iconClass: "text-orange-500",
    title: "Review & Book",
    body: "Customize if needed and secure your booking.",
  },
  {
    icon: <PiBriefcaseFill className="h-8 w-8" />,
    iconClass: "text-slate-700",
    title: "Pack Your Bags",
    body: "Get your vouchers and enjoy a hassle-free trip.",
  },
];

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-lg shadow-violet-200">
        <PiPaperPlaneRightFill className="h-5 w-5" />
      </div>
      <div>
        <div className="text-2xl font-bold tracking-tight text-slate-950">Tripora</div>
        <div className="text-xs font-medium text-slate-500">Travel Beyond Limits</div>
      </div>
    </div>
  );
}

const travelerAvatars = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=80&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=80&q=80",
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
          <Logo />
          <nav className="hidden items-center gap-10 text-sm font-medium text-slate-700 lg:flex">
            <a className="flex items-center gap-1 hover:text-violet-600" href="#destinations">Destinations <PiCaretDownBold className="h-4 w-4" /></a>
            <a className="hover:text-violet-600" href="#experiences">Experiences</a>
            <a className="hover:text-violet-600" href="#packages">Packages</a>
            <a className="hover:text-violet-600" href="#about">About Us</a>
            <a className="hover:text-violet-600" href="#support">Support</a>
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-sm font-medium text-slate-500 md:flex">
              <PiGlobeFill className="h-4 w-4" /> INR
            </span>
            <a href="/login" className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">Log in</a>
            <a href="/login" className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 hover:bg-violet-700">Sign up</a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0">
            <img
              src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=2400&q=90"
              alt="Tropical island coastline"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/85 to-white/5" />
            <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-white to-transparent" />
          </div>

          <div className="relative mx-auto max-w-7xl px-6 pb-28 pt-20 lg:px-10 lg:pt-28">
            <div className="max-w-2xl">
              <p className="mb-6 text-sm font-bold uppercase tracking-[0.25em] text-violet-600 animate-fade-in">AI-Powered Travel Planning</p>
              <h1 className="text-6xl font-extrabold leading-[1.05] tracking-tight text-slate-950 md:text-7xl animate-slide-up">
                Your Dream Trip,
                <span className="block text-violet-600 animate-slide-up stagger-2">Designed</span>
                <span className="block animate-slide-up stagger-4">by AI</span>
              </h1>
              <p className="mt-7 max-w-xl text-xl leading-8 text-slate-700 animate-fade-in stagger-6">
                Tell us what you love and our AI creates the perfect custom itinerary, tailored to your style and budget.
              </p>
            </div>

            {/* Trip Creation Form */}
            <div className="mt-10 max-w-6xl rounded-2xl border border-slate-200 bg-white/95 shadow-2xl shadow-slate-300/40 backdrop-blur-xl animate-slide-up stagger-8">
              <div className="flex border-b border-slate-200 px-6">
                <button className="flex items-center gap-2 border-b-2 border-violet-600 px-4 py-5 text-sm font-bold text-violet-600">
                  <PiMagicWandFill className="h-4 w-4" /> Create with AI
                </button>
                <a href="/chat" className="px-8 py-5 text-sm font-semibold text-slate-600 hover:text-slate-950 transition-colors">Build Your Own</a>
              </div>

              <div className="grid gap-5 px-6 py-7 lg:grid-cols-[1.2fr_1fr_1fr_1fr_auto]">
                <label className="block">
                  <span className="mb-3 block text-sm font-bold text-slate-700">Where to?</span>
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-4 text-slate-400">
                    <PiMapPinFill className="h-5 w-5" />
                    <span className="text-sm">e.g. Bali, Thailand</span>
                  </div>
                </label>
                <label className="block">
                  <span className="mb-3 block text-sm font-bold text-slate-700">When?</span>
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-4 text-slate-400">
                    <span className="text-sm">Select dates</span>
                    <PiCalendarBlankFill className="h-5 w-5" />
                  </div>
                </label>
                <label className="block">
                  <span className="mb-3 block text-sm font-bold text-slate-700">Travelers</span>
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-4 text-slate-600">
                    <span className="text-sm">2 Travelers</span>
                    <PiUsersFill className="h-5 w-5 text-slate-400" />
                  </div>
                </label>
                <label className="block">
                  <span className="mb-3 block text-sm font-bold text-slate-700">Budget</span>
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-4 text-slate-600">
                    <span className="font-semibold">₹</span>
                    <span className="text-sm">Any budget</span>
                  </div>
                </label>
                <div className="flex items-end">
                  <a href="/chat" className="btn-press flex h-[54px] min-w-48 items-center justify-center gap-2 rounded-xl bg-violet-600 px-7 text-sm font-bold text-white shadow-xl shadow-violet-200 transition-all duration-200 hover:bg-violet-700 hover:shadow-2xl hover:shadow-violet-300 hover:scale-[1.02]">
                    <PiMagicWandFill className="h-4 w-4" /> Create My Trip
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-4 px-8 pb-7 text-sm text-slate-500">
                <div className="flex -space-x-2">
                  {travelerAvatars.map((src) => (
                    <img key={src} src={src} alt="Traveler" className="h-8 w-8 rounded-full border-2 border-white object-cover" />
                  ))}
                </div>
                <span>10,000+ travelers already planned their dream trips with AI</span>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-14 md:grid-cols-2 lg:grid-cols-4 lg:px-10">
          {features.map((item, idx) => (
            <div key={item.title} className="flex items-center gap-5 animate-slide-up" style={{ animationDelay: `${idx * 100}ms` }}>
              <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${item.bg} ${item.color} transition-transform duration-300 hover:scale-110`}>
                {item.icon}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-950">{item.title}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">{item.body}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Destinations Section */}
        <section id="destinations" className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
          <div className="mb-7 flex items-end justify-between">
            <div>
              <p className="mb-3 text-sm font-bold uppercase tracking-[0.25em] text-violet-600">Popular Destinations</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-950 md:text-4xl">Explore Top Destinations</h2>
            </div>
            <a href="/chat" className="hidden items-center gap-2 text-sm font-semibold text-violet-600 md:flex">View all destinations <PiArrowRightBold className="h-4 w-4" /></a>
          </div>

          <div className="relative grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {destinations.map((d, idx) => (
              <article key={d.name} className="group relative h-72 overflow-hidden rounded-xl shadow-xl shadow-slate-200 card-hover animate-slide-up" style={{ animationDelay: `${idx * 100}ms` }}>
                <img src={d.image} alt={d.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                {d.tag && <div className="absolute left-5 top-5 rounded-full bg-violet-600 px-4 py-2 text-xs font-bold text-white">{d.tag}</div>}
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <h3 className="text-xl font-bold">{d.name}</h3>
                  <p className="mt-1 text-sm text-white/85">Starting from {d.price}</p>
                </div>
              </article>
            ))}
            <button className="absolute -right-7 top-1/2 hidden h-16 w-16 -translate-y-1/2 items-center justify-center rounded-full bg-white text-violet-600 shadow-2xl shadow-slate-300 lg:flex">
              <PiArrowRightBold className="h-6 w-6" />
            </button>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
          <div className="text-center">
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.25em] text-violet-600">How It Works</p>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-950 md:text-4xl">Plan. Book. Travel. Relax.</h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <div key={step.title} className="relative rounded-2xl border border-slate-200 bg-white p-8 shadow-sm card-hover animate-slide-up" style={{ animationDelay: `${index * 120}ms` }}>
                <div className="absolute -top-4 left-6 flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white shadow-lg shadow-violet-200">{index + 1}</div>
                <div className={`mb-8 ${step.iconClass}`}>{step.icon}</div>
                <h3 className="text-lg font-bold text-slate-950">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-500">{step.body}</p>
                {index !== steps.length - 1 && <PiArrowRightBold className="absolute -right-6 top-1/2 hidden h-5 w-5 text-slate-300 lg:block" />}
              </div>
            ))}
          </div>
        </section>

        {/* Partners Section */}
        <section className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
          <div className="grid items-center gap-8 rounded-2xl bg-slate-50 px-9 py-8 shadow-sm md:grid-cols-[1.2fr_repeat(5,1fr)]">
            <p className="text-sm font-medium leading-6 text-slate-600">Trusted by 10,000+ travelers and powered by industry-leading partners</p>
            {["Razorpay", "Stripe", "AWS", "Cloudflare", "Resend"].map((logo) => (
              <div key={logo} className="text-center text-lg font-bold tracking-tight text-slate-400">{logo}</div>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="mx-auto max-w-7xl px-6 pb-16 pt-8 lg:px-10">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-9 py-10 text-white shadow-2xl shadow-violet-200 md:px-12">
            <div className="absolute bottom-0 left-1/2 hidden -translate-x-1/2 opacity-10 md:block">
              <div className="flex items-center gap-5 text-7xl text-white">
                <PiPaperPlaneRightFill className="h-16 w-16" />
                <PiMagicWandFill className="h-12 w-12" />
                <PiMapPinFill className="h-10 w-10" />
              </div>
            </div>
            <div className="grid items-center gap-8 md:grid-cols-2">
              <div>
                <h2 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">Ready to plan your next adventure?</h2>
                <p className="mt-5 max-w-md text-base leading-7 text-white/85">Join thousands of happy travelers and let our AI design your perfect trip.</p>
              </div>
              <div className="flex flex-col gap-4 md:items-end">
                <a href="/chat" className="btn-press flex w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-white px-7 py-4 text-sm font-bold text-violet-600 shadow-lg transition-all duration-200 hover:bg-violet-50 hover:shadow-xl hover:scale-[1.02]">
                  Start Planning with AI <PiMagicWandFill className="h-4 w-4" />
                </a>
                <a href="/chat" className="btn-press w-full max-w-xs rounded-xl border border-white/60 px-7 py-4 text-center text-sm font-bold text-white transition-all duration-200 hover:bg-white/10 hover:border-white">Explore Packages</a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 text-white">
                  <PiPaperPlaneRightFill className="h-4 w-4" />
                </div>
                <span className="text-lg font-bold text-slate-900">Tripora</span>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-500">AI-powered travel planning that creates personalized itineraries tailored to your style.</p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Product</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                <li><a href="/chat" className="hover:text-violet-600 transition-colors">AI Planner</a></li>
                <li><a href="#destinations" className="hover:text-violet-600 transition-colors">Destinations</a></li>
                <li><a href="#" className="hover:text-violet-600 transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-violet-600 transition-colors">For Business</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Company</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                <li><a href="#" className="hover:text-violet-600 transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-violet-600 transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-violet-600 transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-violet-600 transition-colors">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Legal</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                <li><a href="#" className="hover:text-violet-600 transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-violet-600 transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-violet-600 transition-colors">Refund Policy</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 border-t border-slate-100 pt-6 flex items-center justify-between text-xs text-slate-400">
            <span>&copy; 2026 Tripora. All rights reserved.</span>
            <span>Made with AI in India</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
