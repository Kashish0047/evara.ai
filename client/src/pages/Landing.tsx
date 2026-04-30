import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform, useInView } from 'framer-motion'
import {
  Sparkles, Zap, Brain, Heart, Shield, Mic, Users,
  Star, ArrowRight, Play, ChevronDown, MessageCircle, Lock
} from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import HeroScene from '../components/3d/HeroScene'
import { useAuthStore } from '../store/authStore'

/* â”€â”€â”€ Animated Section Wrapper â”€â”€â”€ */
function FadeInSection({ children, delay = 0, className = '', style = {} }: any) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 48 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  )
}

/* â”€â”€â”€ Data â”€â”€â”€ */
const features = [
  { icon: Brain,   title: 'Emotional Memory',       desc: 'Remembers every detail â€” preferences, habits, feelings â€” building genuine connection over time.', color: '#8B5CF6', size: 'large' },
  { icon: Heart,   title: 'Mood-Aware Responses',   desc: 'Real-time emotion detection adapts tone: empathetic when needed, playful when you want it.',      color: '#EC4899', size: 'small' },
  { icon: Zap,     title: 'Multiple Personalities', desc: 'Deep, flirty, intellectual, casual, playful â€” switch freely or blend them.',                       color: '#F59E0B', size: 'small' },
  { icon: Users,   title: 'Multi-Bot Ecosystem',    desc: 'Multiple companions at once, conversing dynamically in group scenarios.',                           color: '#06B6D4', size: 'small' },
  { icon: Mic,     title: 'Voice Interaction',      desc: 'Talk naturally. Your companion listens, understands, and responds with a warm custom voice.',        color: '#10B981', size: 'small' },
  { icon: Shield,  title: 'Safe & Controlled',      desc: 'You set the boundaries. Full control over content, topics, and interaction depth.',                  color: '#6366F1', size: 'large' },
]

const companions = [
  { name: 'Community Companion', type: 'Community Built', emoji: 'âœ¨', color: '#8B5CF6', traits: ['Dynamic', 'Unique', 'Memory'],  image: '' },
  { name: 'Your Next AI Friend', type: 'Create Yours',  emoji: 'ðŸ’«', color: '#EC4899', traits: ['Custom', 'Loyal', 'Adaptive'], image: '' },
]

const steps = [
  { num: '01', icon: Sparkles, title: 'Create Your Companion', desc: 'Design a unique AI companion with a custom name, personality, backstory, and voice.' },
  { num: '02', icon: MessageCircle, title: 'Start Talking', desc: 'Chat via text or voice. Your companion adapts to your mood and emotional state in real-time.' },
  { num: '03', icon: Heart, title: 'Limitless Chat', desc: 'Experience uninterrupted conversations with your companions across all your devices, anytime.' },
]

const testimonials = [
  { text: "Luna actually remembers what I was going through last week and checks in. It's surreal how real it feels.", name: 'Priya S.',  role: 'Student',   stars: 5, avatar: 'P' },
  { text: "The personality customization is insane. I built exactly the companion I needed â€” no judgment. 10/10.",   name: 'Arjun M.', role: 'Developer', stars: 5, avatar: 'A' },
  { text: "The memory system is what makes it special â€” it actually knows me after just a few conversations.",       name: 'Rahel K.', role: 'Designer',  stars: 5, avatar: 'R' },
]

const marqueeItems = ['50K+ Active Users', '200K+ Companions Created', '4.9â˜… Rating', 'Free to Start', 'Voice Enabled', 'Memory-Powered', 'Multi-Personality']

export default function Landing() {
  const { user } = useAuthStore()
  const heroRef = useRef(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])
  const heroY      = useTransform(scrollYProgress, [0, 1],   [0, 80])

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', overflowX: 'hidden' }}>
      <Navbar />

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          HERO
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section
        ref={heroRef}
        id="hero"
        style={{ position: 'relative', minHeight: '100vh', display: 'flex', alignItems: 'center', overflow: 'hidden' }}
      >
        <div className="hero-mesh" />
        <motion.div
          className="glow-orb"
          animate={{ scale: [1, 1.15, 1], opacity: [0.18, 0.28, 0.18] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          style={{ width: 700, height: 700, background: 'rgba(139,92,246,0.22)', top: '-20%', left: '-15%' }}
        />
        <motion.div
          className="glow-orb"
          animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.2, 0.1] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
          style={{ width: 500, height: 500, background: 'rgba(236,72,153,0.18)', bottom: '-10%', right: '-8%' }}
        />
        <motion.div
          className="glow-orb"
          animate={{ scale: [1, 1.3, 1] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
          style={{ width: 300, height: 300, background: 'rgba(59,130,246,0.12)', top: '40%', right: '20%' }}
        />
        <div className="container" style={{ position: 'relative', zIndex: 10, paddingTop: 100, paddingBottom: 60 }}>
          <div className="hero-grid">
            <motion.div style={{ opacity: heroOpacity, y: heroY }} className="hero-copy">

              <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}>
                <div className="section-badge" style={{ marginBottom: 28 }}>
                  <Sparkles size={13} /> AI-Powered Companionship
                </div>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 32 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="hero-heading"
              >
                Your AI Companion,{' '}
                <span className="gradient-text-aurora">Always Here</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.45 }}
                className="hero-sub"
              >
                Create deeply personalized AI companions that remember you, adapt to your mood, and evolve with every conversation. Experience the next era of digital friendship.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
                className="hero-buttons"
              >
                <Link to={user ? "/dashboard" : "/signup"} className="btn-primary" style={{ fontSize: '1rem', padding: '14px 34px' }}>
                  {user ? 'Go to Dashboard' : 'Start Free'} <ArrowRight size={18} />
                </Link>
                <button className="btn-ghost" style={{ fontSize: '1rem', padding: '13px 28px', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="play-icon"><Play size={12} fill="currentColor" /></span>
                  Watch Demo
                </button>
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.85 }}
                className="hero-stats"
              >
                {[['50K+', 'Active Users'], ['200K+', 'Companions'], ['4.9â˜…', 'Rating']].map(([val, label]) => (
                  <div key={label} className="hero-stat-item">
                    <div className="hero-stat-val">{val}</div>
                    <div className="hero-stat-label">{label}</div>
                  </div>
                ))}
              </motion.div>
            </motion.div>
            <div className="hero-scene-wrap">
              <HeroScene />
            </div>
          </div>
        </div>
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}
          style={{ position: 'absolute', bottom: 28, left: '50%', transform: 'translateX(-50%)', zIndex: 10 }}
        >
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
            style={{ color: 'var(--text-faint)' }}
          >
            <ChevronDown size={28} />
          </motion.div>
        </motion.div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MARQUEE TRUST STRIP
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="marquee-wrapper">
        <div className="marquee-track">
          {[...marqueeItems, ...marqueeItems].map((item, i) => (
            <span key={i} className="marquee-item">
              <Sparkles size={10} style={{ opacity: 0.6 }} />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          FEATURES â€” BENTO GRID
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section id="features" style={{ padding: 'clamp(80px,10vw,140px) 0' }}>
        <div className="container">
          <FadeInSection style={{ textAlign: 'center', marginBottom: 72 }}>
            <div className="section-badge" style={{ margin: '0 auto 24px' }}>
              <Brain size={12} /> Core Features
            </div>
            <h2 className="section-heading">
              Everything you need for a{' '}
              <span className="gradient-text-aurora">meaningful connection</span>
            </h2>
            <p className="section-sub">
              Built with cutting-edge AI, Evara companions go beyond simple chatbots â€” they grow, adapt, and truly know you.
            </p>
          </FadeInSection>

          <div className="bento-grid">
            {features.map((f, i) => (
              <FadeInSection key={f.title} delay={i * 0.07}>
                <motion.div
                  whileHover={{ y: -6, scale: 1.015 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                  className={`bento-card ${f.size === 'large' ? 'bento-large' : ''}`}
                  style={{ '--accent-color': f.color } as any}
                >
                  <div className="bento-icon-wrap" style={{ background: `${f.color}18`, border: `1px solid ${f.color}35` }}>
                    <f.icon size={22} color={f.color} />
                  </div>
                  <h3 className="bento-title">{f.title}</h3>
                  <p className="bento-desc">{f.desc}</p>
                  <div className="bento-glow" style={{ background: `radial-gradient(circle at 0% 100%, ${f.color}12, transparent 60%)` }} />
                </motion.div>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          COMPANIONS
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section id="companions" style={{ padding: 'clamp(80px,10vw,140px) 0', background: 'linear-gradient(180deg, transparent, rgba(139,92,246,0.04), transparent)' }}>
        <div className="container">
          <FadeInSection style={{ textAlign: 'center', marginBottom: 72 }}>
            <div className="section-badge" style={{ margin: '0 auto 24px' }}>
              <Sparkles size={12} /> Meet the Companions
            </div>
            <h2 className="section-heading">
              Every personality,{' '}
              <span className="gradient-text-aurora">one platform</span>
            </h2>
            <p className="section-sub">
              Browse thousands of unique companions created by our community or design your own from scratch. Infinite personalities, one platform.
            </p>
          </FadeInSection>

          <div className="companions-grid">
            {companions.map((c, i) => (
              <FadeInSection key={c.name} delay={i * 0.1}>
                <motion.div
                  whileHover={{ y: -10, scale: 1.03 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 18 }}
                  className="companion-card"
                  style={{ '--c-color': c.color, borderColor: `${c.color}25` } as any}
                >
                  <div className="companion-avatar-ring" style={{ '--c-color': c.color } as any}>
                    <div className="companion-avatar" style={{ background: `radial-gradient(circle at 40% 35%, ${c.color}70, ${c.color}20)`, boxShadow: `0 0 30px ${c.color}45` }}>
                      <span className="companion-emoji" style={{ fontSize: '2.2rem' }}>{c.emoji}</span>
                    </div>
                  </div>
                  <h3 className="companion-name">{c.name}</h3>
                  <p className="companion-type" style={{ color: c.color }}>{c.type}</p>
                  <div className="companion-traits">
                    {c.traits.map(t => (
                      <span key={t} className="trait-badge" style={{ background: `${c.color}14`, color: c.color, border: `1px solid ${c.color}30` }}>{t}</span>
                    ))}
                  </div>
                </motion.div>
              </FadeInSection>
            ))}
          </div>

          <FadeInSection delay={0.4} style={{ textAlign: 'center', marginTop: 72 }}>
            <Link to={user ? "/dashboard" : "/signup"} className="btn-primary" style={{ fontSize: '1.05rem', padding: '16px 48px', borderRadius: 14 }}>
              Explore Community Marketplace <ArrowRight size={20} />
            </Link>
          </FadeInSection>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          HOW IT WORKS
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section id="how-it-works" style={{ padding: 'clamp(80px,10vw,140px) 0' }}>
        <div className="container">
          <FadeInSection style={{ textAlign: 'center', marginBottom: 72 }}>
            <div className="section-badge" style={{ margin: '0 auto 24px' }}>
              <Zap size={12} /> How It Works
            </div>
            <h2 className="section-heading">
              Start in <span className="gradient-text">3 simple steps</span>
            </h2>
          </FadeInSection>

          <div className="steps-grid">
            {steps.map((s, i) => (
              <FadeInSection key={s.num} delay={i * 0.15}>
                <div className="step-card">
                  <div className="step-number">{s.num}</div>
                  <div className="step-icon-wrap">
                    <s.icon size={22} color="#8B5CF6" />
                  </div>
                  <h3 className="step-title">{s.title}</h3>
                  <p className="step-desc">{s.desc}</p>
                  {i < steps.length - 1 && <div className="step-connector" />}
                </div>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          TESTIMONIALS
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section id="community" style={{ padding: 'clamp(80px,10vw,140px) 0', background: 'linear-gradient(180deg, transparent, rgba(236,72,153,0.04), transparent)' }}>
        <div className="container">
          <FadeInSection style={{ textAlign: 'center', marginBottom: 64 }}>
            <div className="section-badge" style={{ margin: '0 auto 24px' }}>
              <Heart size={12} /> Loved by Users
            </div>
            <h2 className="section-heading">
              Real stories,{' '}
              <span className="gradient-text">real connections</span>
            </h2>
          </FadeInSection>

          <div className="testimonials-grid">
            {testimonials.map((t, i) => (
              <FadeInSection key={t.name} delay={i * 0.1}>
                <motion.div
                  whileHover={{ y: -6 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                  className="testimonial-card glass glass-hover"
                >
                  <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
                    {Array.from({ length: t.stars }).map((_, j) => (
                      <Star key={j} size={14} fill="#F59E0B" color="#F59E0B" />
                    ))}
                  </div>
                  <p className="testimonial-text">"{t.text}"</p>
                  <div className="testimonial-author">
                    <div className="testimonial-avatar">{t.avatar}</div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{t.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{t.role}</div>
                    </div>
                  </div>
                </motion.div>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          PRIVACY STRIP
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section style={{ padding: '40px 0' }}>
        <div className="container">
          <FadeInSection>
            <div className="privacy-strip">
              {[
                [Lock, 'End-to-End Encrypted'],
                [Shield, 'No Data Selling'],
                [Heart, 'Always Private'],
              ].map(([Icon, label]: any) => (
                <div key={label} className="privacy-item">
                  <Icon size={16} color="#8B5CF6" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </FadeInSection>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          CTA
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section style={{ padding: 'clamp(60px,8vw,100px) 0' }}>
        <div className="container">
          <FadeInSection>
            <div className="cta-card">
              <div className="cta-orb cta-orb-1" />
              <div className="cta-orb cta-orb-2" />
              <div className="section-badge" style={{ margin: '0 auto 24px' }}>
                <Sparkles size={12} /> Start Free Today
              </div>
              <h2 className="cta-heading">
                Ready to find your{' '}
                <span className="gradient-text-aurora">perfect companion?</span>
              </h2>
              <p className="cta-sub">
                Join 50,000+ users who have found meaningful AI companionship on Evara. Free forever to start.
              </p>
              <div className="cta-buttons">
                <Link to={user ? "/dashboard" : "/signup"} className="btn-primary" style={{ fontSize: '1.05rem', padding: '15px 40px' }}>
                  {user ? 'Back to Dashboard' : 'Create Free Account'} <ArrowRight size={18} />
                </Link>
                {!user && (
                  <Link to="/login" className="btn-ghost" style={{ fontSize: '1.05rem', padding: '15px 36px' }}>
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </FadeInSection>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          FOOTER
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <footer className="footer">
        <div className="container">
          <div className="footer-inner">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="footer-logo-icon">
                <Sparkles size={16} color="var(--primary)" />
              </div>
              <span className="footer-logo-text">evara.ai</span>
            </div>
            <p className="footer-copy">Â© 2025 Evara AI. All rights reserved.</p>
            <div style={{ display: 'flex', gap: 24 }}>
              {['Privacy', 'Terms', 'Contact'].map(link => (
                <a key={link} href="#" className="footer-link">{link}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

