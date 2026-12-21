import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Dumbbell,
  Flame,
  HeartPulse,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import { enquirySchema, PlanRecord } from '../lib/domain';
import { GymSettingsRecord, submitEnquiry, TrainerRecord } from '../lib/gymStore';
import { BRAND_IMAGES, GoogleSignInButton, SafeImage } from './BrandAssets';

export type PublicPage =
  | 'home'
  | 'about'
  | 'plans'
  | 'trainers'
  | 'facilities'
  | 'programs'
  | 'gallery'
  | 'contact'
  | 'login'
  | 'join';

interface PublicSiteProps {
  activePage: PublicPage;
  onNavigate: (page: PublicPage) => void;
  plans: PlanRecord[];
  trainers: TrainerRecord[];
  settings: GymSettingsRecord | null;
  loadingPublic: boolean;
  onGoogleSignIn: () => void;
  isSigningIn: boolean;
  authNotice: string | null;
}

const FACILITIES = [
  {
    id: 'strength',
    title: '01. Olympic Strength Floor',
    description:
      'Calibrated steel plates, competition squat racks, deadlift platforms, and knurled dumbbells built for progressive overload.',
    image: BRAND_IMAGES.facilityStrength,
    specs: '8 Power Racks · Calibrated kg/lb · Platform Chalk Zones',
  },
  {
    id: 'cardio',
    title: '02. Conditioning & Sprint Turf',
    description:
      'Curved treadmills, air rowers, kettlebell bays, and a dedicated sprint lane designed for athletic energy systems.',
    image: BRAND_IMAGES.facilityCardio,
    specs: 'Curved Treadmills · Sled Track · Metabolic Circuit Bays',
  },
  {
    id: 'coaching',
    title: '03. Personal Training Studio',
    description:
      'Focused one-on-one coaching space with movement screening tools, cable stacks, and structured progress reviews.',
    image: BRAND_IMAGES.heroGym,
    specs: '1-on-1 Sessions · Biomechanics Review · Custom Periodization',
  },
];

const PROGRAMS = [
  {
    title: 'Hypertrophy Foundations',
    focus: 'Muscle Growth · 4–5 Days/Week',
    summary: 'Structured volume progression across compound and isolation lifts with weekly rep targets and tempo guidance.',
    icon: Dumbbell,
  },
  {
    title: 'Strength Powerbuilding',
    focus: 'Squat, Bench & Deadlift · 4 Days/Week',
    summary: 'Heavy primary strength blocks paired with targeted accessory work to raise total strength safely.',
    icon: ShieldCheck,
  },
  {
    title: 'Metabolic Conditioning',
    focus: 'Endurance & Fat Loss · 3–5 Days/Week',
    summary: 'Interval-based sled work, rowing splits, and circuit conditioning engineered to preserve lean muscle mass.',
    icon: Flame,
  },
  {
    title: 'Mobility & Longevity',
    focus: 'Joint Resilience · 2–3 Days/Week',
    summary: 'Controlled articular rotations, core stability, and loaded stretching to support injury-free heavy training.',
    icon: HeartPulse,
  },
  {
    title: 'Goal Transformation Coaching',
    focus: 'Custom Training & Nutrition · Daily Check-Ins',
    summary: 'Paired workout and meal schedules built around your work hours, recovery capacity, and body-composition goals.',
    icon: Target,
  },
];

const TESTIMONIALS = [
  {
    name: 'Karthik Subramanian',
    role: 'Member · 14 Months',
    quote:
      'Before joining Vishy Fitness Centre I jumped between random routines with no tracking. With my coach and weekly workout plan here, my squat increased by 35 kg and my attendance never drops below four days a week.',
  },
  {
    name: 'Divya Krishnan',
    role: 'Member · Personal Training',
    quote:
      'The gym floor is spotless, well-lit, and serious about proper form. Having both my nutrition plan and QR attendance history in one portal keeps me accountable every single week.',
  },
  {
    name: 'Arjun Nair',
    role: 'Member · Annual Plan',
    quote:
      'Every trainer genuinely checks in on posture and progress. Renewal reminders arrive cleanly before expiry, and the equipment quality rivals flagship studios at a fair local rate.',
  },
];

export function PublicSite({
  activePage,
  onNavigate,
  plans,
  trainers,
  settings,
  loadingPublic,
  onGoogleSignIn,
  isSigningIn,
  authNotice,
}: PublicSiteProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [planFilter, setPlanFilter] = useState<string>('ALL');

  // Join Now enquiry form state
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');
  const [address, setAddress] = useState('');
  const [interestedPlan, setInterestedPlan] = useState('');
  const [fitnessGoal, setFitnessGoal] = useState('');
  const [preferredJoinDate, setPreferredJoinDate] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [enquiryReceiptId, setEnquiryReceiptId] = useState<string | null>(null);
  const [enquiryServerError, setEnquiryServerError] = useState<string | null>(null);

  const gymPhone = settings?.phone || '+91 98765 00000';
  const gymEmail = settings?.email || 'contact@vishyfitness.com';
  const gymAddress = settings?.address || 'Main Road Fitness District, Open Daily';
  const gymHours = settings?.openingHours || 'Mon–Sat: 5:30 AM – 10:00 PM · Sun: 7:00 AM – 1:00 PM';

  const navClick = (page: PublicPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormErrors({});
    setEnquiryServerError(null);
    setEnquiryReceiptId(null);

    const parsedAge = age.trim() ? Number(age) : undefined;
    const result = enquirySchema.safeParse({
      fullName,
      mobile,
      email,
      age: parsedAge,
      gender: gender as 'Male' | 'Female' | 'Other' | 'Prefer not to say',
      address: address || undefined,
      interestedPlan: interestedPlan || undefined,
      fitnessGoal: fitnessGoal || undefined,
      preferredJoinDate: preferredJoinDate || undefined,
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setFormErrors(fieldErrors);
      return;
    }

    setSubmittingEnquiry(true);
    try {
      const id = await submitEnquiry(result.data);
      setEnquiryReceiptId(id);
      setFullName('');
      setMobile('');
      setEmail('');
      setAge('');
      setAddress('');
      setInterestedPlan('');
      setFitnessGoal('');
      setPreferredJoinDate('');
    } catch (err) {
      setEnquiryServerError(
        err instanceof Error ? 'Unable to submit enquiry right now. Please try again.' : 'Submission failed.'
      );
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  const filteredPlans =
    planFilter === 'ALL' ? plans : plans.filter((p) => p.category === planFilter);

  const planCategories = ['ALL', 'Monthly', 'Quarterly', 'Half-Yearly', 'Annual', 'Personal Training', 'Custom'];

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#262626] glass-surface">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand lockup */}
          <button
            type="button"
            onClick={() => navClick('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FFD400] rounded"
          >
            <img
              src={BRAND_IMAGES.logo}
              alt="Vishy Fitness Centre logo"
              className="h-9 w-9 rounded object-cover border border-[#262626]"
            />
            <span className="font-display text-2xl font-extrabold tracking-tight text-white">
              VISHY <span className="text-[#FFD400]">FITNESS</span>
            </span>
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#A3A3A3]">
            {[
              { id: 'plans' as PublicPage, label: 'Plans' },
              { id: 'trainers' as PublicPage, label: 'Trainers' },
              { id: 'facilities' as PublicPage, label: 'Facilities' },
              { id: 'programs' as PublicPage, label: 'Programs' },
              { id: 'login' as PublicPage, label: 'Login' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navClick(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                  activePage === item.id
                    ? 'text-white border-[#FFD400]'
                    : 'border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navClick('join')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#FFD400] px-4 py-2 text-xs font-bold tracking-wide text-[#050505] hover:bg-[#E6BF00] transition-all yellow-accent-glow whitespace-nowrap shrink-0"
            >
              Join Now
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg border border-[#262626] text-white"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-[#262626] bg-[#111111] px-4 py-4 space-y-1">
            {(
              [
                ['home', 'Home'],
                ['about', 'About Us'],
                ['plans', 'Membership Plans'],
                ['trainers', 'Trainers'],
                ['facilities', 'Facilities'],
                ['programs', 'Workout Programs'],
                ['gallery', 'Gallery'],
                ['contact', 'Contact Us'],
                ['login', 'Member & Staff Login'],
                ['join', 'Join Now'],
              ] as Array<[PublicPage, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => navClick(id)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  activePage === id
                    ? 'bg-[#FFD400] text-[#050505]'
                    : 'text-[#A3A3A3] hover:text-white hover:bg-[#181818]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HOME VIEW */}
        {activePage === 'home' && (
          <>
            {/* Hero */}
            <section className="relative min-h-[calc(100vh-4rem)] flex items-center overflow-hidden border-b border-[#262626]">
              <SafeImage
                src={BRAND_IMAGES.heroGym}
                alt="Vishy Fitness Centre dark strength and conditioning floor"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/95 via-[#050505]/75 to-[#050505]/45" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent" />

              <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-20 w-full">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-3 mb-6">
                    <img
                      src={BRAND_IMAGES.logo}
                      alt="Vishy Fitness Centre Emblem"
                      className="h-14 w-14 rounded-lg object-cover border border-[#FFD400]/40"
                    />
                    <div className="text-sm text-[#A3A3A3]">
                      <p className="font-semibold text-white tracking-wide">VISHY FITNESS CENTRE</p>
                      <p className="text-[#FFD400]">Your Trust Is Our Strength</p>
                    </div>
                  </div>
                  <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[0.98] tracking-tight text-balance">
                    BUILD YOUR STRENGTH.
                    <span className="block text-[#FFD400]">TRANSFORM YOUR LIFE.</span>
                  </h1>
                  <p className="mt-6 text-base sm:text-lg text-[#D4D4D4] max-w-xl leading-relaxed">
                    Precision strength equipment, structured personal coaching, digital QR attendance,
                    and personalized workout and nutrition tracking built for real, lasting results.
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => navClick('join')}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#FFD400] px-6 py-3.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00] transition-all yellow-accent-glow whitespace-nowrap shrink-0"
                    >
                      Join Now
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navClick('plans')}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-[#111111]/60 px-6 py-3.5 text-sm font-semibold text-white hover:border-[#FFD400] transition-colors whitespace-nowrap shrink-0"
                    >
                      View Membership
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Facilities Preview */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-[#262626]">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
                <div>
                  <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">
                    Training Environments
                  </p>
                  <h2 className="font-display text-4xl sm:text-5xl font-bold text-balance">
                    Engineered For Serious Progress
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navClick('facilities')}
                  className="text-sm font-medium text-[#A3A3A3] hover:text-[#FFD400] transition-colors whitespace-nowrap shrink-0"
                >
                  Explore all facilities →
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {FACILITIES.map((item) => (
                  <article
                    key={item.id}
                    className="group rounded-xl overflow-hidden border border-[#262626] bg-[#111111] flex flex-col"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#181818]">
                      <SafeImage
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <h3 className="font-display text-2xl font-bold text-white">{item.title}</h3>
                      <p className="mt-2 text-sm text-[#A3A3A3] leading-relaxed flex-1">
                        {item.description}
                      </p>
                      <p className="mt-4 pt-4 border-t border-[#262626] text-xs text-[#D4D4D4]">
                        {item.specs}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Membership Plans Preview (Never hardcoded prices) */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-[#262626]">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">
                    Live Membership Catalog
                  </p>
                  <h2 className="font-display text-4xl sm:text-5xl font-bold">
                    Membership Plans
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navClick('plans')}
                  className="text-sm font-medium text-[#A3A3A3] hover:text-[#FFD400] transition-colors whitespace-nowrap shrink-0"
                >
                  View full plan comparison →
                </button>
              </div>
              {loadingPublic ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-56 rounded-xl border border-[#262626] bg-[#111111] animate-pulse" />
                  ))}
                </div>
              ) : plans.length === 0 ? (
                <div className="rounded-xl border border-[#262626] bg-[#111111] p-10 text-center">
                  <h3 className="font-display text-2xl font-bold text-white">
                    Membership packages are configured by the gym administrator
                  </h3>
                  <p className="mt-2 text-sm text-[#A3A3A3] max-w-xl mx-auto">
                    We never display hardcoded pricing. Submit an enquiry for current rates or sign in as Admin to publish active Monthly, Quarterly, Half-Yearly, Annual, and Personal Training plans.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => navClick('join')}
                      className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00] transition-colors"
                    >
                      Request Pricing
                    </button>
                    <button
                      type="button"
                      onClick={() => navClick('login')}
                      className="rounded-lg border border-[#262626] px-5 py-2.5 text-sm font-medium text-white hover:border-[#FFD400] transition-colors"
                    >
                      Admin Login
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {plans.slice(0, 3).map((plan) => (
                    <article
                      key={plan.id}
                      className="rounded-xl border border-[#262626] bg-[#181818] p-6 flex flex-col"
                    >
                      <p className="text-xs text-[#FFD400] font-medium">
                        {plan.category} · {plan.durationDays} Days
                      </p>
                      <h3 className="mt-1 font-display text-3xl font-bold text-white">
                        {plan.name}
                      </h3>
                      <p className="mt-4 font-mono text-3xl font-semibold text-white tabular-nums">
                        ₹{plan.price.toLocaleString('en-IN')}
                      </p>
                      <p className="mt-2 text-sm text-[#A3A3A3]">{plan.description}</p>
                      <ul className="mt-5 space-y-2 flex-1">
                        {plan.benefits.slice(0, 4).map((b, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-[#D4D4D4]">
                            <Check className="h-4 w-4 text-[#FFD400] shrink-0 mt-0.5" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => {
                          setInterestedPlan(plan.name);
                          navClick('join');
                        }}
                        className="mt-6 w-full rounded-lg bg-[#FFD400] py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00] transition-colors"
                      >
                        Choose {plan.name}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Trainers Preview */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-[#262626]">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">
                    Coaching Roster
                  </p>
                  <h2 className="font-display text-4xl sm:text-5xl font-bold">
                    Train With Certified Specialists
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navClick('trainers')}
                  className="text-sm font-medium text-[#A3A3A3] hover:text-[#FFD400] transition-colors whitespace-nowrap shrink-0"
                >
                  Meet all trainers →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {(trainers.length > 0
                  ? trainers.slice(0, 3)
                  : [
                      {
                        id: 'preview-1',
                        name: 'Vikram Menon',
                        specialty: 'Strength & Powerlifting',
                        experienceYears: 9,
                        availability: 'Mon–Sat · 6:00 AM – 2:00 PM',
                        photoUrl: BRAND_IMAGES.trainerStrength,
                        bio: 'Specializes in barbell mechanics, progressive overload cycles, and safe competition prep.',
                      },
                      {
                        id: 'preview-2',
                        name: 'Ananya Rao',
                        specialty: 'Conditioning & Nutrition',
                        experienceYears: 7,
                        availability: 'Mon–Sat · 10:00 AM – 7:00 PM',
                        photoUrl: BRAND_IMAGES.trainerConditioning,
                        bio: 'Focuses on sustainable body recomposition, energy system development, and daily meal planning.',
                      },
                    ]
                ).map((trainer) => (
                  <article
                    key={trainer.id}
                    className="rounded-xl overflow-hidden border border-[#262626] bg-[#111111]"
                  >
                    <div className="aspect-[3/4] max-h-96 overflow-hidden bg-[#181818]">
                      <SafeImage
                        src={trainer.photoUrl || BRAND_IMAGES.trainerStrength}
                        alt={trainer.name}
                        className="w-full h-full object-cover object-top"
                        fallbackLabel={trainer.name}
                      />
                    </div>
                    <div className="p-6">
                      <p className="text-xs text-[#FFD400]">
                        {trainer.specialty} · {trainer.experienceYears} yrs exp
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-bold">{trainer.name}</h3>
                      {trainer.bio && (
                        <p className="mt-2 text-sm text-[#A3A3A3] leading-relaxed">{trainer.bio}</p>
                      )}
                      <p className="mt-4 text-xs text-[#D4D4D4]">{trainer.availability}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Testimonials */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-[#262626]">
              <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">
                Member Stories
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-bold mb-10">
                Built On Trust & Consistency
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {TESTIMONIALS.map((item) => (
                  <blockquote
                    key={item.name}
                    className="rounded-xl border border-[#262626] bg-[#111111] p-6 flex flex-col justify-between"
                  >
                    <p className="text-sm text-[#D4D4D4] leading-relaxed">“{item.quote}”</p>
                    <footer className="mt-6 pt-4 border-t border-[#262626]">
                      <p className="text-sm font-semibold text-white">{item.name}</p>
                      <p className="text-xs text-[#A3A3A3]">{item.role}</p>
                    </footer>
                  </blockquote>
                ))}
              </div>
            </section>

            {/* Contact Strip */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
              <div className="rounded-xl border border-[#262626] bg-[#111111] p-8 grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
                <div className="md:col-span-2 space-y-2">
                  <h2 className="font-display text-3xl sm:text-4xl font-bold">
                    Ready to Start Training?
                  </h2>
                  <p className="text-sm text-[#A3A3A3]">
                    {gymAddress} · {gymHours} · {gymPhone}
                  </p>
                </div>
                <div className="flex md:justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => navClick('join')}
                    className="rounded-lg bg-[#FFD400] px-6 py-3 text-sm font-bold text-[#050505] hover:bg-[#E6BF00] transition-colors whitespace-nowrap shrink-0"
                  >
                    Submit Enquiry
                  </button>
                  <button
                    type="button"
                    onClick={() => navClick('contact')}
                    className="rounded-lg border border-[#262626] px-5 py-3 text-sm font-medium text-white hover:border-[#FFD400] transition-colors whitespace-nowrap shrink-0"
                  >
                    Contact Us
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {/* ABOUT US */}
        {activePage === 'about' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch">
              <div className="flex flex-col justify-center">
                <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">About Us</p>
                <h1 className="font-display text-5xl font-extrabold leading-tight">
                  Your Trust Is Our Strength.
                </h1>
                <p className="mt-5 text-base text-[#D4D4D4] leading-relaxed">
                  Vishy Fitness Centre was created around one straightforward standard: disciplined training,
                  honest coaching, and transparent operations. From calibrated free weights to structured
                  nutrition tracking and automated attendance verification, every part of our gym exists to
                  help members build durable strength.
                </p>
                <p className="mt-4 text-sm text-[#A3A3A3] leading-relaxed">
                  Every member receives a personal QR attendance pass, clear renewal notices, verified payment
                  receipts, and direct access to assigned workout and diet programs inside the Member Portal.
                </p>
              </div>
              <div className="rounded-xl overflow-hidden border border-[#262626]">
                <SafeImage
                  src={BRAND_IMAGES.heroGym}
                  alt="Inside Vishy Fitness Centre"
                  className="w-full h-full object-cover min-h-[300px]"
                />
              </div>
            </div>
          </section>
        )}

        {/* MEMBERSHIP PLANS */}
        {activePage === 'plans' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
            <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">Dynamic Catalog</p>
            <h1 className="font-display text-5xl font-extrabold">Membership Plans</h1>
            <p className="mt-3 text-sm text-[#A3A3A3] max-w-2xl">
              All rates and durations are loaded directly from the Vishy Fitness Centre Firestore catalog and managed by the administration team.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-2">
              {planCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPlanFilter(cat)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    planFilter === cat
                      ? 'bg-[#FFD400] text-[#050505]'
                      : 'bg-[#111111] border border-[#262626] text-[#A3A3A3] hover:text-white'
                  }`}
                >
                  {cat === 'ALL' ? 'All Plans' : cat}
                </button>
              ))}
            </div>

            {filteredPlans.length === 0 ? (
              <div className="mt-10 rounded-xl border border-[#262626] bg-[#111111] p-12 text-center">
                <p className="font-display text-2xl font-bold text-white">No active plans found</p>
                <p className="mt-2 text-sm text-[#A3A3A3]">
                  Submit an enquiry below to receive current pricing, or sign in as Admin to create plans for this category.
                </p>
                <button
                  type="button"
                  onClick={() => navClick('join')}
                  className="mt-6 rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00]"
                >
                  Enquire Now
                </button>
              </div>
            ) : (
              <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPlans.map((plan) => (
                  <article
                    key={plan.id}
                    className="rounded-xl border border-[#262626] bg-[#181818] p-6 flex flex-col"
                  >
                    <p className="text-xs text-[#FFD400] font-medium">
                      {plan.category} · {plan.durationDays} Days
                    </p>
                    <h2 className="mt-1 font-display text-3xl font-bold">{plan.name}</h2>
                    <p className="mt-4 font-mono text-3xl font-semibold tabular-nums">
                      ₹{plan.price.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-2 text-sm text-[#A3A3A3]">{plan.description}</p>
                    <ul className="mt-5 space-y-2 flex-1">
                      {plan.benefits.map((b, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-[#D4D4D4]">
                          <Check className="h-4 w-4 text-[#FFD400] shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        setInterestedPlan(plan.name);
                        navClick('join');
                      }}
                      className="mt-6 w-full rounded-lg bg-[#FFD400] py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00]"
                    >
                      Join with {plan.name}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TRAINERS */}
        {activePage === 'trainers' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
            <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">Coaching Team</p>
            <h1 className="font-display text-5xl font-extrabold">Trainers</h1>
            <p className="mt-3 text-sm text-[#A3A3A3] max-w-2xl">
              Experienced coaches assigned directly to members for workout plans, nutrition guidance, and weekly progress tracking.
            </p>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(trainers.length > 0
                ? trainers
                : [
                    {
                      id: 't1',
                      name: 'Vikram Menon',
                      specialty: 'Strength & Powerlifting',
                      experienceYears: 9,
                      availability: 'Mon–Sat · 6:00 AM – 2:00 PM',
                      certifications: 'CSCS · Barbell Mechanics',
                      bio: 'Specializes in compound strength progression, injury-resilient form, and hypertrophy blocks.',
                      photoUrl: BRAND_IMAGES.trainerStrength,
                    },
                    {
                      id: 't2',
                      name: 'Ananya Rao',
                      specialty: 'Conditioning & Nutrition',
                      experienceYears: 7,
                      availability: 'Mon–Sat · 10:00 AM – 7:00 PM',
                      certifications: 'ACE-CPT · Sports Nutrition',
                      bio: 'Focuses on athletic conditioning, sustainable fat loss, and tailored daily meal structures.',
                      photoUrl: BRAND_IMAGES.trainerConditioning,
                    },
                  ]
              ).map((t) => (
                <article
                  key={t.id}
                  className="rounded-xl overflow-hidden border border-[#262626] bg-[#111111]"
                >
                  <div className="aspect-[3/4] max-h-96 overflow-hidden">
                    <SafeImage
                      src={t.photoUrl || BRAND_IMAGES.trainerStrength}
                      alt={t.name}
                      className="w-full h-full object-cover object-top"
                      fallbackLabel={t.name}
                    />
                  </div>
                  <div className="p-6">
                    <p className="text-xs text-[#FFD400]">
                      {t.specialty} · {t.experienceYears} years
                    </p>
                    <h2 className="mt-1 font-display text-3xl font-bold">{t.name}</h2>
                    {t.certifications && (
                      <p className="mt-1 text-xs text-[#A3A3A3]">{t.certifications}</p>
                    )}
                    {t.bio && <p className="mt-3 text-sm text-[#D4D4D4] leading-relaxed">{t.bio}</p>}
                    <p className="mt-4 pt-3 border-t border-[#262626] text-xs text-[#A3A3A3]">
                      Availability: {t.availability}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* FACILITIES */}
        {activePage === 'facilities' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-12">
            <div>
              <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">Spaces & Gear</p>
              <h1 className="font-display text-5xl font-extrabold">Facilities</h1>
            </div>
            <div className="space-y-8">
              {FACILITIES.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch rounded-xl border border-[#262626] bg-[#111111] overflow-hidden"
                >
                  <div className={`min-h-[260px] ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                    <SafeImage src={item.image} alt={item.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-8 flex flex-col justify-center">
                    <h2 className="font-display text-3xl font-bold text-white">{item.title}</h2>
                    <p className="mt-3 text-sm text-[#D4D4D4] leading-relaxed">{item.description}</p>
                    <p className="mt-5 text-xs text-[#FFD400] font-medium">{item.specs}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* WORKOUT PROGRAMS */}
        {activePage === 'programs' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
            <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">Structured Training</p>
            <h1 className="font-display text-5xl font-extrabold">Workout Programs</h1>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {PROGRAMS.map((prog) => {
                const Icon = prog.icon;
                return (
                  <article key={prog.title} className="rounded-xl border border-[#262626] bg-[#111111] p-6">
                    <Icon className="h-6 w-6 text-[#FFD400] mb-4" />
                    <p className="text-xs text-[#A3A3A3]">{prog.focus}</p>
                    <h2 className="mt-1 font-display text-2xl font-bold">{prog.title}</h2>
                    <p className="mt-3 text-sm text-[#D4D4D4] leading-relaxed">{prog.summary}</p>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* GALLERY */}
        {activePage === 'gallery' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
            <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">Inside the Centre</p>
            <h1 className="font-display text-5xl font-extrabold mb-10">Gallery</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                { src: BRAND_IMAGES.heroGym, alt: 'Main gym strength floor' },
                { src: BRAND_IMAGES.facilityStrength, alt: 'Olympic barbell and calibrated plates' },
                { src: BRAND_IMAGES.facilityCardio, alt: 'Conditioning turf and curved treadmills' },
                { src: BRAND_IMAGES.trainerStrength, alt: 'Strength coach portrait' },
                { src: BRAND_IMAGES.trainerConditioning, alt: 'Conditioning coach portrait' },
                { src: BRAND_IMAGES.logo, alt: 'Vishy Fitness Centre crest' },
              ].map((img) => (
                <figure key={img.src} className="rounded-xl overflow-hidden border border-[#262626] bg-[#111111]">
                  <div className="aspect-[4/3] overflow-hidden">
                    <SafeImage src={img.src} alt={img.alt} className="w-full h-full object-cover" />
                  </div>
                  <figcaption className="px-4 py-3 text-xs text-[#A3A3A3]">{img.alt}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* CONTACT US */}
        {activePage === 'contact' && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
            <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">Visit Us</p>
            <h1 className="font-display text-5xl font-extrabold">Contact Us</h1>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-5">
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[#FFD400] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Location</p>
                    <p className="text-sm text-[#A3A3A3] mt-0.5">{gymAddress}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-[#FFD400] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Phone</p>
                    <p className="text-sm text-[#A3A3A3] mt-0.5">{gymPhone}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-[#FFD400] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Email</p>
                    <p className="text-sm text-[#A3A3A3] mt-0.5">{gymEmail}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-[#FFD400] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Opening Hours</p>
                    <p className="text-sm text-[#A3A3A3] mt-0.5">{gymHours}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-[#262626] bg-[#111111] p-6 flex flex-col justify-between">
                <div>
                  <h2 className="font-display text-3xl font-bold">Start With a Gym Tour</h2>
                  <p className="mt-2 text-sm text-[#A3A3A3] leading-relaxed">
                    Submit your details through our Join Now enquiry form and our front-desk team will contact you with current plans and tour availability.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navClick('join')}
                  className="mt-6 w-full rounded-lg bg-[#FFD400] py-3 text-sm font-bold text-[#050505] hover:bg-[#E6BF00]"
                >
                  Open Join Now Form
                </button>
              </div>
            </div>
          </section>
        )}

        {/* MEMBER / STAFF LOGIN */}
        {activePage === 'login' && (
          <section className="max-w-lg mx-auto px-4 sm:px-6 py-20">
            <div className="rounded-2xl border border-[#262626] bg-[#111111] p-8 text-center">
              <img
                src={BRAND_IMAGES.logo}
                alt="Vishy Fitness Centre"
                className="h-16 w-16 rounded-xl mx-auto border border-[#FFD400]/30 object-cover"
              />
              <h1 className="mt-5 font-display text-4xl font-extrabold">Portal Sign In</h1>
              <p className="mt-2 text-sm text-[#A3A3A3] leading-relaxed">
                Access your Member Dashboard (QR pass, workouts, diet & receipts), Trainer Portal, or Admin & 13-Layer Security Console.
              </p>
              <p className="mt-3 text-xs text-[#A3A3A3]">
                Signing in with Google also grants optional access to Gmail & Google Calendar features when used by staff or trainers.
              </p>
              <div className="mt-7 flex justify-center">
                <GoogleSignInButton onClick={onGoogleSignIn} disabled={isSigningIn} />
              </div>
              {authNotice && (
                <p className="mt-4 text-xs text-red-400 bg-red-950/40 border border-red-900 rounded-lg px-3 py-2">
                  {authNotice}
                </p>
              )}
              <p className="mt-6 text-xs text-[#A3A3A3]">
                New to Vishy Fitness Centre?{' '}
                <button
                  type="button"
                  onClick={() => navClick('join')}
                  className="text-[#FFD400] hover:underline font-medium"
                >
                  Submit a Join Now enquiry
                </button>
              </p>
            </div>
          </section>
        )}

        {/* JOIN NOW ENQUIRY FORM */}
        {activePage === 'join' && (
          <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
            <p className="text-xs font-medium text-[#FFD400] tracking-wide mb-2">Membership Registration</p>
            <h1 className="font-display text-5xl font-extrabold">Join Now</h1>
            <p className="mt-2 text-sm text-[#A3A3A3]">
              Complete the form below to register your interest. Enquiries are validated and stored directly in Firestore for our Admin & Receptionist desk.
            </p>

            {enquiryReceiptId && (
              <div className="mt-6 rounded-xl border border-emerald-700/60 bg-emerald-950/40 p-5 text-sm text-emerald-200">
                <p className="font-semibold text-white">Enquiry submitted successfully.</p>
                <p className="mt-1">
                  Reference ID: <span className="font-mono text-[#FFD400]">{enquiryReceiptId}</span>. Our team will reach out shortly.
                </p>
              </div>
            )}

            {enquiryServerError && (
              <div className="mt-6 rounded-xl border border-red-800 bg-red-950/40 p-4 text-sm text-red-300">
                {enquiryServerError}
              </div>
            )}

            <form
              onSubmit={handleEnquirySubmit}
              noValidate
              className="mt-8 rounded-xl border border-[#262626] bg-[#111111] p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="join-fullName" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="join-fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rahul Verma"
                    className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFD400]"
                  />
                  {formErrors.fullName && <p className="mt-1 text-xs text-red-400">{formErrors.fullName}</p>}
                </div>

                <div>
                  <label htmlFor="join-mobile" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    id="join-mobile"
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 9876543210"
                    className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFD400]"
                  />
                  {formErrors.mobile && <p className="mt-1 text-xs text-red-400">{formErrors.mobile}</p>}
                </div>

                <div>
                  <label htmlFor="join-email" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="join-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFD400]"
                  />
                  {formErrors.email && <p className="mt-1 text-xs text-red-400">{formErrors.email}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="join-age" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                      Age
                    </label>
                    <input
                      id="join-age"
                      type="number"
                      min={10}
                      max={110}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="26"
                      className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFD400]"
                    />
                    {formErrors.age && <p className="mt-1 text-xs text-red-400">{formErrors.age}</p>}
                  </div>
                  <div>
                    <label htmlFor="join-gender" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                      Gender
                    </label>
                    <select
                      id="join-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFD400]"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="join-plan" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                    Interested Membership
                  </label>
                  <select
                    id="join-plan"
                    value={interestedPlan}
                    onChange={(e) => setInterestedPlan(e.target.value)}
                    className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFD400]"
                  >
                    <option value="">Select membership interest</option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name} ({p.category})
                      </option>
                    ))}
                    <option value="General Enquiry / Pricing Call">Request current rates</option>
                    <option value="Personal Training">Personal Training</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="join-date" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                    Preferred Joining Date
                  </label>
                  <input
                    id="join-date"
                    type="date"
                    value={preferredJoinDate}
                    onChange={(e) => setPreferredJoinDate(e.target.value)}
                    className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFD400]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="join-goal" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                  Fitness Goal
                </label>
                <input
                  id="join-goal"
                  type="text"
                  value={fitnessGoal}
                  onChange={(e) => setFitnessGoal(e.target.value)}
                  placeholder="e.g. Muscle gain, fat loss, strength prep"
                  className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFD400]"
                />
              </div>

              <div>
                <label htmlFor="join-address" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
                  Address
                </label>
                <textarea
                  id="join-address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Optional street or locality"
                  className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFD400]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingEnquiry}
                className="w-full sm:w-auto rounded-lg bg-[#FFD400] px-7 py-3 text-sm font-bold text-[#050505] hover:bg-[#E6BF00] disabled:opacity-60 transition-all yellow-accent-glow"
              >
                {submittingEnquiry ? 'Submitting...' : 'Submit Membership Enquiry'}
              </button>
            </form>
          </section>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#262626] bg-[#0B0B0B] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <img
                src={BRAND_IMAGES.logo}
                alt="Vishy Fitness Centre"
                className="h-8 w-8 rounded object-cover"
              />
              <span className="font-display text-xl font-bold text-white">
                VISHY <span className="text-[#FFD400]">FITNESS</span> CENTRE
              </span>
            </div>
            <p className="mt-3 text-sm text-[#A3A3A3] max-w-sm">
              Your Trust Is Our Strength. Strength training, conditioning, coaching, and transparent member operations.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-white mb-3">Website</p>
            <div className="flex flex-col items-start gap-2 text-xs text-[#A3A3A3]">
              {([
                ['about', 'About Us'],
                ['plans', 'Membership Plans'],
                ['trainers', 'Trainers'],
                ['facilities', 'Facilities'],
                ['programs', 'Workout Programs'],
                ['gallery', 'Gallery'],
              ] as Array<[PublicPage, string]>).map(([id, label]) => (
                <button key={id} type="button" onClick={() => navClick(id)} className="hover:text-[#FFD400]">
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-white mb-3">Portals & Contact</p>
            <div className="flex flex-col items-start gap-2 text-xs text-[#A3A3A3]">
              <button type="button" onClick={() => navClick('join')} className="hover:text-[#FFD400]">Join Now</button>
              <button type="button" onClick={() => navClick('login')} className="hover:text-[#FFD400]">Member & Staff Login</button>
              <button type="button" onClick={() => navClick('contact')} className="hover:text-[#FFD400]">Contact Us</button>
              <span className="pt-2">{gymPhone}</span>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-[#262626] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#A3A3A3]">
          <p>© {new Date().getFullYear()} VISHY FITNESS CENTRE. All rights reserved.</p>
          <p>Your Trust Is Our Strength</p>
        </div>
      </footer>
    </div>
  );
}
