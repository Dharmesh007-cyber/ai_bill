import React from "react";
import "./landing.css"; // retains base styles/reset; Tailwind utilities now available
import { AnimatedNavFramer } from "./components/blocks/AnimatedNavFramer";
import { ContainerScroll } from "./components/blocks/ContainerScroll";
import { AnimatedTestimonials } from "./components/blocks/AnimatedTestimonials";
import { GlowCard } from "./components/ui/spotlight-card";
import { Button } from "./components/ui/button";
import { AnimatedButton } from "./components/ui/animated-button";
import AnimatedGenerateButton from "./components/ui/animated-generate-button-shadcn-tailwind";
import { HeroGeometric } from "./components/ui/shape-landing-hero";

const heroImages = ["https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=1600&q=80","https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1600&q=80","https://images.unsplash.com/photo-1504439468489-c8920d796a29?auto=format&fit=crop&w=1600&q=80","https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1600&q=80"]; const heroImg = heroImages[Math.floor(Math.random()*heroImages.length)];

export default function Landing({ onCta, onLogin, onRegister }) {
    const aboutPoints = [
    { category: "Technical", title: "Upcoding", desc: "Spots procedure codes reflecting higher-intensity care than records support." },
    { category: "Technical", title: "Unbundling", desc: "Finds services billed separately that must be grouped by regulation." },
    { category: "Technical", title: "Record Match", desc: "Cross-checks your bill against clinical notes to surface unsupported charges." },
    { category: "Clerical", title: "Duplicates", desc: "Finds identical charges billed more than once — a very common mistake." },
    { category: "Clerical", title: "Math Validator", desc: "Double-checks every subtotal and total to catch hidden arithmetic errors." },
    { category: "Clerical", title: "Date Validator", desc: "Flags charges for dates outside your stay or overlapping services." },
    { category: "Pricing", title: "CMS Benchmark", desc: "Compares your charges against federal data to spot fair market rates." },
    { category: "Regulatory", title: "GFE Threshold", desc: "Automatic $400 violation detection for the No Surprises Act." },
    { category: "Facility", title: "Facility Behavior", desc: "Analyzes patterns to identify systemic facility-level overcharging." },
    { category: "Technical", title: "Quantity", desc: "Validates service durations and quantities against clinical norms." },
  ];

  const guardGradients = {
    Technical: "conic-gradient(from 120deg, #38bdf8, #6366f1, #38bdf8)",
    Clerical: "conic-gradient(from 120deg, #f59e0b, #fb7185, #f59e0b)",
    Pricing: "conic-gradient(from 120deg, #22c55e, #06b6d4, #22c55e)",
    Regulatory: "conic-gradient(from 120deg, #8b5cf6, #ec4899, #8b5cf6)",
    Facility: "conic-gradient(from 120deg, #14b8a6, #3b82f6, #14b8a6)",
  };

  const guardBorders = {
    Technical: "rgba(99, 102, 241, 0.5)",
    Clerical: "rgba(251, 146, 60, 0.55)",
    Pricing: "rgba(34, 197, 94, 0.55)",
    Regulatory: "rgba(168, 85, 247, 0.55)",
    Facility: "rgba(14, 165, 233, 0.55)",
  };

  const testimonials = [
    {
      id: 1,
      name: "Alex Johnson",
      role: "Billing Advocate",
      company: "TechFlow",
      content: "We launched a fair-billing workflow in a weekend with MomentextBills.",
      rating: 5,
      avatar: "https://randomuser.me/api/portraits/men/32.jpg",
    },
    {
      id: 2,
      name: "Sarah Miller",
      role: "Ops Lead",
      company: "DesignHub",
      content: "Clarity for patients and staff alike; disputes are now a guided path.",
      rating: 5,
      avatar: "https://randomuser.me/api/portraits/women/44.jpg",
    },
    {
      id: 3,
      name: "Michael Chen",
      role: "PM",
      company: "InnovateLabs",
      content: "Auto-drafted dispute kits saved us hours per case.",
      rating: 5,
      avatar: "https://randomuser.me/api/portraits/men/46.jpg",
    },
  ];

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-50 overflow-hidden">
      <AnimatedNavFramer />

      <main className="relative z-10">
        <HeroGeometric
          brand="amomentextBills"
          badge="AI Medical Bill Guardian"
          title1="MomentextBills"
          title2=""
          description="Upload a hospital bill, catch suspicious charges, and walk into disputes with a cleaner case file."
        >
          <div className="text-xs font-semibold uppercase tracking-[0.35em] text-sky-200/85">
            lets go
          </div>
          <AnimatedGenerateButton
            labelIdle="Sign in"
            labelActive="Opening"
            highlightHueDeg={197}
            ariaLabel="Sign in to MomentextBills"
            onClick={() => (onLogin || onCta)?.()}
          />
        </HeroGeometric>

        <ContainerScroll
          titleComponent={
            <div className="flex flex-col items-center gap-4 text-center">
              <span className="inline-flex items-center px-4 py-1 text-sm font-semibold rounded-full bg-white/10 text-sky-200 ring-1 ring-white/15">
                AI Medical Bill Guardian
              </span>
              <p className="text-2xl font-semibold tracking-tight text-white/95 md:text-3xl max-w-3xl">
                Stop overpaying. Upload, detect, and dispute in minutes.
              </p>
              <p className="text-slate-200/80 max-w-2xl">
                10-Guardian audit • No server storage • Dispute kit auto-built for every case.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <AnimatedButton label="Login" onClick={onLogin || onCta} />
                <AnimatedButton label="Register" onClick={onRegister || onCta} />
              </div>
            </div>
          }
        >
          <img
            src={heroImg}
            alt="MomentextBills hero"
            className="w-full h-full object-cover rounded-2xl"
            draggable={false}
          />
        </ContainerScroll>

        <section id="services" className="relative z-10 max-w-6xl mx-auto px-4 md:px-8 -mt-12 md:-mt-20 mb-20">
          <div className="grid gap-6 md:grid-cols-3">
            <GlowCard glowColor="blue" customSize className="min-h-[220px]">
              <div className="text-white font-semibold text-lg mb-2">Upload</div>
              <p className="text-slate-200/80">Photo, PDF, or camera — analyzed with privacy-first flow.</p>
            </GlowCard>
            <GlowCard glowColor="purple" customSize className="min-h-[220px]">
              <div className="text-white font-semibold text-lg mb-2">Detect</div>
              <p className="text-slate-200/80">Upcoding, unbundling, duplicates, math errors, date clashes.</p>
            </GlowCard>
            <GlowCard glowColor="green" customSize className="min-h-[220px]">
              <div className="text-white font-semibold text-lg mb-2">Dispute</div>
              <p className="text-slate-200/80">Auto-built letter + call script tailored to your strongest claims.</p>
            </GlowCard>
            <GlowCard glowColor="purple" customSize className="min-h-[220px]">
              <div className="text-white font-semibold text-lg mb-2">Review</div>
              <p className="text-slate-200/80">Plain-English findings so you understand every flag.</p>
            </GlowCard>
            <GlowCard glowColor="blue" customSize className="min-h-[220px]">
              <div className="text-white font-semibold text-lg mb-2">Optimize</div>
              <p className="text-slate-200/80">Prioritize strongest claims to maximize savings.</p>
            </GlowCard>
            <GlowCard glowColor="green" customSize className="min-h-[220px]">
              <div className="text-white font-semibold text-lg mb-2">Download</div>
              <p className="text-slate-200/80">Export dispute kit: PDF letter + call script, ready to send.</p>
            </GlowCard>
          </div>
        </section>

        <section id="about" className="relative z-10 max-w-6xl mx-auto px-4 md:px-8 mb-14">
          <div className="text-center space-y-3 mb-8">
            <div className="inline-flex items-center px-4 py-1 text-sm font-semibold rounded-full bg-white/10 text-sky-200 ring-1 ring-white/15">
              About
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white">Meet the 10 Guardians</h2>
            <p className="text-slate-200/80">Our patent-pending AI runs 10 types of checks on every bill — covering the most common ways patients get overcharged.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {aboutPoints.map((p, i) => (
              <div
                key={p.title}
                className="guardian-card visible"
                style={{
                  "--guard-grad": guardGradients[p.category] || guardGradients.Technical,
                  "--guard-border": guardBorders[p.category] || "rgba(99,102,241,0.5)",
                }}
              >
                <div className="text-lg font-semibold text-white mb-1">{p.title}</div>
                <p className="text-slate-200/80 text-sm leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="contact" className="relative z-10 max-w-6xl mx-auto px-4 md:px-8 mb-16">
          <div className="text-center space-y-2 mb-6">
            <div className="inline-flex items-center px-4 py-1 text-sm font-semibold rounded-full bg-white/10 text-sky-200 ring-1 ring-white/15">
              Contact
            </div>
            <h2 className="text-3xl font-bold text-white">Get in touch</h2>
            <p className="text-slate-200/80">We’re here to help with billing questions and disputes.</p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="guardian-card" style={{ "--guard-grad": guardGradients.Technical, "--guard-border": guardBorders.Technical }}>
              <div className="text-lg font-semibold text-white mb-2">Contact Details</div>
              <p className="text-slate-200/80 text-sm mb-2">Phone: <a href="tel:5712958800" className="text-sky-300 underline">571-295-8800</a></p>
              <p className="text-slate-200/80 text-sm mb-2">Email: <a href="mailto:kasha@fairmedbill.com" className="text-sky-300 underline">kasha@fairmedbill.com</a></p>
              <p className="text-slate-200/80 text-sm">Hours: Mon–Fri, 9am–6pm (local)</p>
            </div>
            <div className="rounded-2xl overflow-hidden border border-white/10 shadow-[0_14px_36px_rgba(0,0,0,0.35)]">
              <iframe
                title="Office map"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3105.001321630613!2d-77.03687068465096!3d38.90719227957015!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMzjCsDU0JzI2LjAiTiA3N8KwMDInMDYuNyJX!5e0!3m2!1sen!2sus!4v1616172694000!5m2!1sen!2sus"
                width="100%"
                height="300"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
            </div>
          </div>
        </section>

        <section className="relative z-10">
          <AnimatedTestimonials
            badgeText="Real results"
            title="Patients and teams who fought back"
            subtitle="Dispute kits, price checks, and clear English explanations — ready in minutes."
            testimonials={testimonials}
            trustedCompanies={[]}
          />
        </section>
      </main>
    </div>
  );
}

















