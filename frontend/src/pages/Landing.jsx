import React, { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronDown, Share2, BrainCircuit, Target, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Background3D from '../components/background/Background3D';
import HexagonBackground from '../components/background/HexagonBackground';
import GlassNetwork from '../components/visuals/GlassNetwork';

gsap.registerPlugin(ScrollTrigger);

// --- CONDENSED FEATURE CARD COMPONENT ---
function FeatureCard({ title, description, icon: Icon, onHover, onLeave, colorClass }) {
    return (
        <div 
            className="glass-card flex-1 feature-card !p-5 md:!p-6 flex flex-col justify-center cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:bg-white/50 dark:hover:bg-slate-800/60 group"
            onMouseEnter={onHover}
            onMouseLeave={onLeave}
        >
             <div className="flex items-center gap-4 mb-3">
                <div className={`p-3 rounded-xl transition-transform duration-300 group-hover:scale-110 ${colorClass}`}>
                    <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-100">{title}</h3>
             </div>
             <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-snug">
                {description}
             </p>
        </div>
    );
}

export default function Landing() {
  const container = useRef();
  const [activeCard, setActiveCard] = useState(null);
  
  useGSAP(() => {
    // Hero Section
    const tl = gsap.timeline();
    tl.to("#hero-title", {
      opacity: 1, y: 0, duration: 1, ease: "power3.out",
    }).to("#hero-sub", {
      opacity: 1, y: 0, duration: 1, delay: -0.5, ease: "power3.out",
    });

    // Hero Parallax
    gsap.to("#hero-content", {
      scrollTrigger: {
        trigger: "#hero-section",
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
      opacity: 0, scale: 0.9, y: -50,
    });

    // Section 2
    gsap.to(".section-title", {
      scrollTrigger: { trigger: "#sec-2", start: "top 70%" },
      opacity: 1, y: 0, duration: 1,
    });
    gsap.to(".section-desc", {
      scrollTrigger: { trigger: "#sec-2", start: "top 60%" },
      opacity: 1, y: 0, duration: 1, delay: 0.2,
    });

    // Section 3 Cards Animation Entrance
    const cards = gsap.utils.toArray(".feature-card");
    cards.forEach((card, i) => {
      gsap.to(card, {
        scrollTrigger: { trigger: "#sec-3", start: "top 75%" },
        opacity: 1, y: 0, duration: 1, delay: i * 0.2, ease: "back.out(1.7)",
      });
    });

    // CTA
    gsap.to(".cta-title", {
       scrollTrigger: { trigger: "#sec-4", start: "top 70%" },
       opacity: 1, scale: 1, duration: 0.8,
    });
    gsap.to(".cta-sub", {
        scrollTrigger: { trigger: "#sec-4", start: "top 65%" },
        opacity: 1, y: 0, duration: 0.8, delay: 0.2,
    });
    gsap.to(".cta-btn", {
        scrollTrigger: { trigger: "#sec-4", start: "top 60%" },
        opacity: 1, y: 0, duration: 0.5, delay: 0.4,
    });

  }, { scope: container });

  return (
    <div ref={container} className="min-h-screen text-slate-800 dark:text-slate-100 font-sans selection:bg-blue-200 dark:selection:bg-blue-900">
      <Background3D variant="default" />
      <Navbar type="landing" />

      <main>
        {/* Hexagon Wrapper for Slide 1 and 2 */}
        <div className="relative">
          <HexagonBackground />

          {/* Section 1: Introduction */}
          <section id="hero-section" className="min-h-screen flex flex-col justify-center items-center relative p-8 z-10 pointer-events-none">
            <div id="hero-content" className="flex flex-col items-center mt-16">
              <h1 id="hero-title" className="text-6xl md:text-9xl font-black text-center tracking-tighter opacity-0 translate-y-12 bg-gradient-to-br from-slate-900 to-blue-600 dark:from-white dark:to-blue-400 bg-clip-text text-transparent pb-4 drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]" style={{ fontFamily: 'Kefa, Georgia, serif' }}>
                Learning isn't<br />Linear.
              </h1>
              <p id="hero-sub" className="text-xl md:text-3xl font-medium text-slate-200 dark:text-slate-300 text-center mt-8 max-w-3xl opacity-0 translate-y-12 drop-shadow-md">
                Why force your brain into a straight line when knowledge is a network?
              </p>
            </div>
            <div className="absolute bottom-10 animate-bounce text-slate-400 dark:text-slate-500 z-10 pointer-events-none">
              <ChevronDown className="w-10 h-10" />
            </div>
          </section>

          {/* Section 2: Problem */}
          <section id="sec-2" className="min-h-screen flex flex-col justify-center items-center relative p-8 z-10 pointer-events-none">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="section-title opacity-0 translate-y-12 text-5xl md:text-7xl font-bold mb-8" style={{ fontFamily: 'Kefa, Georgia, serif' }}>
                  Traditional Ed is Broken.
              </h2>
              <p className="section-desc opacity-0 translate-y-12 text-xl md:text-2xl text-slate-500 dark:text-slate-400 leading-relaxed drop-shadow-md">
                  Textbooks treat concepts like isolated islands.<br/>
                  Chapter 1. Chapter 2. Chapter 3.<br/>
                  <span className="text-blue-600 dark:text-blue-400 font-bold">But that's not how memory works.</span>
              </p>
            </div>
          </section>
        </div>

        {/* Section 3: The Unified 30/70 Frosted Encasement */}
        <section id="sec-3" className="min-h-screen md:min-h-0 md:h-screen flex flex-col justify-center px-4 max-w-[110rem] mx-auto w-full py-12 md:py-20 relative z-10 w-full">
            
            {/* Master Frosted Panel */}
            <div className="flex flex-col md:flex-row items-stretch w-full h-auto md:h-[85vh] rounded-[2.5rem] overflow-hidden shadow-2xl border border-slate-200/60 dark:border-slate-700/50 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl mx-auto">

                {/* Left Panel (30%): Inner-Scrollable Content Cards */}
                <div className="w-full md:w-[35%] lg:w-[30%] flex flex-col gap-4 md:gap-5 justify-center px-6 md:px-10 py-10 md:py-8 border-b md:border-b-0 md:border-r border-slate-200/30 dark:border-slate-700/50 bg-white/20 dark:bg-slate-900/20">
                    <FeatureCard 
                        title="Connect the Dots" 
                        description="Hover this panel. See how neural nodes recursively pass information layer by layer." 
                        icon={Share2} 
                        colorClass="bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400"
                        onHover={() => setActiveCard(1)}
                        onLeave={() => setActiveCard(null)}
                    />
                    <FeatureCard 
                        title="Smart Prereqs" 
                        description="Hover to reveal pathfinding. Our AI maps the most efficient curriculum path through the network." 
                        icon={BrainCircuit} 
                        colorClass="bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400"
                        onHover={() => setActiveCard(2)}
                        onLeave={() => setActiveCard(null)}
                    />
                    <FeatureCard 
                        title="Adaptive Tests" 
                        description="Hover to see reverse feedback propagation. Knowledge gaps are instantly fed back to earlier nodes." 
                        icon={Target} 
                        colorClass="bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400"
                        onHover={() => setActiveCard(3)}
                        onLeave={() => setActiveCard(null)}
                    />
                </div>

                {/* Right Panel (70%): Transparent 3D Glass Network Visualization */}
                <div className="w-full md:w-[65%] lg:w-[70%] h-[60vh] md:h-full relative">
                    <GlassNetwork activeCard={activeCard} />
                </div>
                
            </div>
        </section>

        {/* Section 4: CTA */}
        <section id="sec-4" className="min-h-screen flex flex-col justify-center items-center p-8 bg-gradient-to-t from-blue-50 to-transparent dark:from-slate-900/80">
            <h2 className="cta-title opacity-0 scale-90 text-6xl md:text-8xl font-bold mb-10 text-center">
                Ready to Liftoff?
            </h2>
            <p className="cta-sub opacity-0 translate-y-8 text-2xl text-slate-500 dark:text-slate-400 mb-12 max-w-2xl text-center">
                Join thousands of students mastering Data Structures the smart way.
            </p>
            <Link to="/login" className="cta-btn opacity-0 translate-y-8 flex items-center gap-3 px-12 py-5 bg-blue-600 text-white rounded-full font-bold text-xl hover:bg-blue-700 hover:scale-105 transition-all shadow-xl shadow-blue-600/30">
                Enter the Graph <ArrowRight className="w-6 h-6" />
            </Link>
        </section>
      </main>
    </div>
  );
}
