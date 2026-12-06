import {
  FacebookIcon,
  TwitterIcon,
  InstagramIcon,
  YoutubeIcon,
} from "../../components/ui/SocialIcons";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { MapPin, Phone, Mail, Clock, Send } from "lucide-react";
import { SCHOOL } from "../../constants";
import {
  contactService,
  eventsService,
  teacherService,
  faqService,
} from "../../services/supabaseService";
import { Input, Textarea, Select } from "../../components/forms/FormFields";
import Button from "../../components/ui/Button";
import toast from "react-hot-toast";

const FadeIn = ({ children, delay = 0, className = "" }) => {
  const [ref, inView] = useInView({ triggerOnce: true, threshold: 0.1 });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const PageHero = ({ title, subtitle, image }) => (
  <div className="relative h-64 overflow-hidden">
    <img src={image} alt={title} className="w-full h-full object-cover" />
    <div className="absolute inset-0 bg-navy-950/75" />
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
      <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-2">
        {subtitle}
      </p>
      <h1 className="font-serif text-4xl md:text-5xl text-white">{title}</h1>
    </div>
  </div>
);

// ─── Events Page ──────────────────────────────────────────────────────────────
export const EventsPage = () => {
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState("all");
  const categories = [
    "all",
    "academic",
    "sports",
    "graduation",
    "admissions",
    "cultural",
  ];

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const data = await eventsService.getAll();
        setEvents(data || []);
      } catch (err) {
        console.error("Error loading events:", err);
      }
    };
    fetchEvents();
  }, []);

  const filtered =
    filter === "all" ? events : events.filter((e) => e.category === filter);

  return (
    <div>
      <PageHero
        title="Events & Calendar"
        subtitle="School Calendar"
        image="https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1400&q=80"
      />
      <section className="section-padding bg-white">
        <div className="container-max">
          <div className="flex flex-wrap gap-2 mb-10">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`font-sans text-xs px-4 py-2 rounded-sm border capitalize transition-all ${filter === cat ? "bg-navy-900 text-white border-navy-900" : "border-gray-300 text-gray-600 hover:border-navy-700 hover:text-navy-700"}`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((event, i) => (
              <FadeIn key={event.id} delay={i * 0.08}>
                <div className="group border border-gray-200 rounded-sm overflow-hidden hover:shadow-xl transition-all duration-300">
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={event.image}
                      alt={event.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-4 left-4 bg-navy-950/90 text-white px-3 py-2 rounded-sm text-center min-w-[60px]">
                      <div className="font-serif text-2xl leading-tight">
                        {new Date(event.date).getDate()}
                      </div>
                      <div className="font-sans text-xs uppercase tracking-wide">
                        {new Date(event.date).toLocaleString("en", {
                          month: "short",
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="p-5">
                    <span className="font-sans text-xs text-gold-600 uppercase tracking-wide capitalize">
                      {event.category}
                    </span>
                    <h3 className="font-serif text-lg text-navy-900 mt-1 mb-2">
                      {event.title}
                    </h3>
                    <p className="font-sans text-sm text-gray-600 leading-relaxed mb-3">
                      {event.description}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-400 font-sans">
                      <Clock size={12} />
                      <span>{event.time}</span>
                      <span>·</span>
                      <MapPin size={12} />
                      <span>{event.location}</span>
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

// ─── Staff Page ───────────────────────────────────────────────────────────────
export const StaffPage = () => {
  const [staff, setStaff] = useState([]);

  useEffect(() => {
    const fetchStaff = async () => {
      try {
        const data = await teacherService.getAll();
        setStaff(data || []);
      } catch (err) {
        console.error("Error loading staff:", err);
      }
    };
    fetchStaff();
  }, []);

  const leadership = staff.filter((s) => s.isLeadership);
  const teachers = staff.filter((s) => !s.isLeadership);
  const depts = [...new Set(teachers.map((t) => t.department))];

  return (
    <div>
      <PageHero
        title="Our Staff"
        subtitle="Meet the Team"
        image="https://images.unsplash.com/photo-1577896851231-70ef18881754?w=1400&q=80"
      />
      <section className="section-padding bg-white">
        <div className="container-max">
          <FadeIn className="text-center mb-12">
            <p className="section-label">School Leadership</p>
            <h2 className="section-title">The Leadership Team</h2>
            <div className="gold-divider-center" />
          </FadeIn>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {leadership.map((member, i) => (
              <FadeIn key={member.id} delay={i * 0.1}>
                <div className="text-center p-6 border border-gray-200 rounded-sm hover:shadow-lg transition-shadow">
                  <img
                    src={member.image}
                    alt={member.name}
                    className="w-32 h-32 rounded-full object-cover mx-auto mb-4 border-4 border-white shadow-md"
                  />
                  <h3 className="font-serif text-xl text-navy-900 mb-1">
                    {member.name}
                  </h3>
                  <p className="font-sans text-sm text-gold-700 mb-1">
                    {member.role}
                  </p>
                  <p className="font-sans text-xs text-gray-500 mb-3">
                    {member.qualification}
                  </p>
                  {member.bio && (
                    <p className="font-sans text-sm text-gray-600 leading-relaxed">
                      {member.bio}
                    </p>
                  )}
                </div>
              </FadeIn>
            ))}
          </div>

          {depts.map((dept) => (
            <div key={dept} className="mb-12">
              <FadeIn>
                <h3 className="font-serif text-2xl text-navy-900 mb-2">
                  {dept}
                </h3>
                <div className="gold-divider" />
              </FadeIn>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {teachers
                  .filter((t) => t.department === dept)
                  .map((member, i) => (
                    <FadeIn key={member.id} delay={i * 0.07}>
                      <div className="text-center p-4 bg-gray-50 border border-gray-200 rounded-sm hover:shadow-md transition-shadow">
                        <img
                          src={member.image}
                          alt={member.name}
                          className="w-20 h-20 rounded-full object-cover mx-auto mb-3"
                        />
                        <h4 className="font-sans text-sm font-600 text-navy-900 mb-0.5">
                          {member.name}
                        </h4>
                        <p className="font-sans text-xs text-gold-700 mb-1">
                          {member.role}
                        </p>
                        <p className="font-sans text-xs text-gray-500">
                          {member.qualification}
                        </p>
                      </div>
                    </FadeIn>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

// ─── FAQ Page ─────────────────────────────────────────────────────────────────
export const FAQPage = () => {
  const [open, setOpen] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [faqs, setFaqs] = useState([]);
  const categories = ["all", "admissions", "academics", "fees", "general"];

  useEffect(() => {
    const loadFaqs = async () => {
      try {
        const data = await faqService.getAll({ published: true });
        setFaqs(data || []);
      } catch (err) {
        console.error("Error loading FAQs:", err);
      }
    };
    loadFaqs();
  }, []);

  const filtered =
    activeTab === "all" ? faqs : faqs.filter((f) => f.category === activeTab);

  return (
    <div>
      <PageHero
        title="Frequently Asked Questions"
        subtitle="Help Centre"
        image="https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1400&q=80"
      />
      <section className="section-padding bg-white">
        <div className="container-max max-w-3xl">
          <div className="flex flex-wrap gap-2 justify-center mb-10">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveTab(cat)}
                className={`font-sans text-xs px-4 py-2 rounded-sm border capitalize transition-all ${activeTab === cat ? "bg-navy-900 text-white border-navy-900" : "border-gray-300 text-gray-600 hover:border-navy-700 hover:text-navy-700"}`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {filtered.map((faq, i) => (
              <FadeIn key={faq.id} delay={i * 0.04}>
                <div className="border border-gray-200 rounded-sm overflow-hidden">
                  <button
                    onClick={() => setOpen(open === faq.id ? null : faq.id)}
                    className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50 transition-colors"
                  >
                    <span className="font-sans text-sm font-600 text-navy-900 pr-4">
                      {faq.question}
                    </span>
                    <span className="text-gold-600 text-xl flex-shrink-0">
                      {open === faq.id ? "−" : "+"}
                    </span>
                  </button>
                  {open === faq.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                    >
                      <div className="px-6 pb-5 font-sans text-sm text-gray-600 leading-relaxed border-t border-gray-100">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

// ─── Contact Page ─────────────────────────────────────────────────────────────
export const ContactPage = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const validate = (v) => {
    const e = {};
    if (!v.name) e.name = "Name is required";
    if (!v.email || !/\S+@\S+\.\S+/.test(v.email))
      e.email = "Valid email required";
    if (!v.subject) e.subject = "Subject is required";
    if (!v.message || v.message.length < 20)
      e.message = "Please provide a message (min 20 characters)";
    return e;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setLoading(true);
    try {
      await contactService.submit(form);
      setSent(true);
      toast.success("Message sent successfully!");
    } catch {
      toast.error("Failed to send message. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHero
        title="Contact Us"
        subtitle="Get in Touch"
        image="https://images.unsplash.com/photo-1497366216548-37526070297c?w=1400&q=80"
      />
      <section className="section-padding bg-white">
        <div className="container-max">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
            {/* Info */}
            <FadeIn className="lg:col-span-2 space-y-6">
              <div>
                <p className="section-label">Contact Information</p>
                <h2 className="font-serif text-3xl text-navy-900 mb-4">
                  We'd Love to Hear From You
                </h2>
                <div className="gold-divider" />
              </div>
              {[
                { icon: MapPin, label: "Address", value: SCHOOL.address },
                {
                  icon: Phone,
                  label: "Phone",
                  value: SCHOOL.phone.join(" / "),
                },
                { icon: Mail, label: "Email", value: SCHOOL.email },
                {
                  icon: Clock,
                  label: "Visiting Hours",
                  value: [SCHOOL.officeHours.weekdays, SCHOOL.officeHours.saturday].filter(Boolean).join("\n"),
                },
              ].filter((item) => item.value).map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-navy-900 rounded-sm flex items-center justify-center flex-shrink-0">
                    <Icon size={16} className="text-gold-400" />
                  </div>
                  <div>
                    <p className="font-sans text-xs text-gray-400 uppercase tracking-wide mb-0.5">
                      {label}
                    </p>
                    <p className="font-sans text-sm text-navy-800 whitespace-pre-line">
                      {value}
                    </p>
                  </div>
                </div>
              ))}
              <div>
                <p className="font-sans text-xs text-gray-400 uppercase tracking-wide mb-3">
                  Follow Us
                </p>
                <div className="flex gap-3">
                  {[
                    { icon: FacebookIcon, href: SCHOOL.social.facebook },
                    { icon: TwitterIcon, href: SCHOOL.social.twitter },
                    { icon: InstagramIcon, href: SCHOOL.social.instagram },
                    { icon: YoutubeIcon, href: SCHOOL.social.youtube },
                  ].filter(({ href }) => href).map(({ icon: Icon, href }) => (
                    <a
                      key={href}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="w-9 h-9 rounded-sm bg-navy-900 flex items-center justify-center text-gray-400 hover:bg-gold-600 hover:text-white transition-all"
                    >
                      <Icon size={15} />
                    </a>
                  ))}
                </div>
              </div>
            </FadeIn>

            {/* Form */}
            <FadeIn delay={0.2} className="lg:col-span-3">
              {sent ? (
                <div className="bg-green-50 border border-green-200 rounded-sm p-10 text-center">
                  <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Send size={24} className="text-green-600" />
                  </div>
                  <h3 className="font-serif text-2xl text-navy-900 mb-2">
                    Message Received
                  </h3>
                  <p className="font-sans text-sm text-gray-600">
                    Thank you for reaching out. We will respond to your message
                    within 1–2 working days.
                  </p>
                  <button
                    onClick={() => {
                      setSent(false);
                      setForm({
                        name: "",
                        email: "",
                        phone: "",
                        subject: "",
                        message: "",
                      });
                    }}
                    className="mt-6 btn-outline text-xs"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <div className="bg-white border border-gray-200 rounded-sm p-8">
                  <h3 className="font-serif text-2xl text-navy-900 mb-6">
                    Send a Message
                  </h3>
                  <form onSubmit={handleSubmit} noValidate>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                      <Input
                        label="Full Name"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        error={errors.name}
                        required
                        placeholder="Your full name"
                      />
                      <Input
                        label="Email Address"
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={handleChange}
                        error={errors.email}
                        required
                        placeholder="email@example.com"
                      />
                      <Input
                        label="Phone (Optional)"
                        name="phone"
                        type="tel"
                        value={form.phone}
                        onChange={handleChange}
                        placeholder="+233 XX XXX XXXX"
                      />
                      <Select
                        label="Subject"
                        name="subject"
                        value={form.subject}
                        onChange={handleChange}
                        error={errors.subject}
                        required
                        options={[
                          "General Enquiry",
                          "Admissions",
                          "Academic Matters",
                          "Fees & Payments",
                          "Complaints",
                          "Other",
                        ]}
                      />
                    </div>
                    <Textarea
                      label="Message"
                      name="message"
                      value={form.message}
                      onChange={handleChange}
                      error={errors.message}
                      required
                      rows={5}
                      placeholder="How can we help you?"
                    />
                    <Button
                      type="submit"
                      loading={loading}
                      fullWidth
                      size="lg"
                      icon={<Send size={16} />}
                    >
                      Send Message
                    </Button>
                  </form>
                </div>
              )}
            </FadeIn>
          </div>

          {/* Map (shown once SCHOOL.mapEmbedUrl is set in constants) */}
          {SCHOOL.mapEmbedUrl && (
          <FadeIn className="mt-14">
            <div className="rounded-sm overflow-hidden border border-gray-200 shadow-sm h-80">
              <iframe
                src={SCHOOL.mapEmbedUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="School location map"
              />
            </div>
          </FadeIn>
          )}
        </div>
      </section>
    </div>
  );
};
