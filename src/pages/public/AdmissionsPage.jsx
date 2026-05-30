import React, { useState } from "react";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import {
  CheckCircle,
  Download,
  ClipboardList,
  UserCheck,
  Calendar,
  CreditCard,
  ArrowRight,
} from "lucide-react";
import { Input, Select, Textarea } from "../../components/forms/FormFields";
import Button from "../../components/ui/Button";
import { admissionsService } from "../../services/supabaseService";
import { PROGRAMS } from "../../constants";
import { MOCK_FAQS } from "../../data/mockData";
import { generateProspectus } from "../../utils/generateProspectus";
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

const admissionFaqs = MOCK_FAQS.filter((f) => f.category === "admissions");

const steps = [
  {
    icon: ClipboardList,
    step: "01",
    title: "Complete Application",
    desc: "Fill in the online application form with your child's details and attach required documents.",
  },
  {
    icon: UserCheck,
    step: "02",
    title: "Screening & Assessment",
    desc: "Selected applicants are invited for an assessment appropriate to their level of entry.",
  },
  {
    icon: Calendar,
    step: "03",
    title: "School Visit",
    desc: "Shortlisted families are invited to a school tour and parent interview session.",
  },
  {
    icon: CreditCard,
    step: "04",
    title: "Offer & Enrolment",
    desc: "Successful applicants receive an offer letter. Acceptance and fee payment confirm enrolment.",
  },
];

const requirements = [
  "Completed and signed application form",
  "Original and photocopy of birth certificate",
  "Last two terms' school reports (for transfer students)",
  "4 recent passport-size photographs",
  "Immunisation / vaccination records",
  "Copy of parent / guardian national ID",
  "Completed health information form",
  "Non-refundable application processing fee",
];

const initialForm = {
  child_first_name: "",
  child_last_name: "",
  date_of_birth: "",
  gender: "",
  programme: "",
  previous_school: "",
  parent_name: "",
  parent_email: "",
  parent_phone: "",
  relationship: "",
  address: "",
  additional_info: "",
};

const validate = (v) => {
  const e = {};
  if (!v.child_first_name) e.child_first_name = "First name is required";
  if (!v.child_last_name) e.child_last_name = "Last name is required";
  if (!v.date_of_birth) e.date_of_birth = "Date of birth is required";
  if (!v.gender) e.gender = "Please select gender";
  if (!v.programme) e.programme = "Please select a programme";
  if (!v.parent_name) e.parent_name = "Parent name is required";
  if (!v.parent_email || !/\S+@\S+\.\S+/.test(v.parent_email))
    e.parent_email = "Valid email is required";
  if (!v.parent_phone) e.parent_phone = "Phone number is required";
  if (!v.relationship) e.relationship = "Relationship is required";
  return e;
};

const AdmissionsPage = () => {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);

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
      await admissionsService.create({
        ...form,
        status: "pending",
        created_at: new Date().toISOString(),
        applicant_name: `${form.child_first_name} ${form.child_last_name}`,
      });
      setSubmitted(true);
      toast.success("Application submitted successfully!");
    } catch {
      toast.error(
        "Submission failed. Please try again or contact us directly.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Hero */}
      <div className="relative h-72 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1400&q=80"
          alt="Admissions"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-navy-950/75" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-2">
            2025 / 2026 Academic Year
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-white">
            Admissions
          </h1>
        </div>
      </div>

      {/* Process */}
      <section className="section-padding bg-white">
        <div className="container-max">
          <FadeIn className="text-center max-w-2xl mx-auto mb-14">
            <p className="section-label">How to Apply</p>
            <h2 className="section-title">The Admissions Process</h2>
            <div className="gold-divider-center" />
          </FadeIn>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((s, i) => {
              const Icon = s.icon;
              return (
                <FadeIn key={s.step} delay={i * 0.1}>
                  <div className="relative p-6 border border-gray-200 rounded-sm hover:shadow-md transition-shadow">
                    <div className="absolute -top-4 left-6 bg-gold-600 text-white font-sans text-xs font-700 px-3 py-1 rounded-sm">
                      {s.step}
                    </div>
                    <div className="w-12 h-12 bg-navy-50 rounded-sm flex items-center justify-center mb-4 mt-2">
                      <Icon size={22} className="text-navy-800" />
                    </div>
                    <h3 className="font-serif text-lg text-navy-900 mb-2">
                      {s.title}
                    </h3>
                    <p className="font-sans text-sm text-gray-600 leading-relaxed">
                      {s.desc}
                    </p>
                  </div>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </section>

      {/* Requirements + Application Form */}
      <section className="section-padding bg-gray-50">
        <div className="container-max">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
            {/* Requirements */}
            <FadeIn className="lg:col-span-2">
              <p className="section-label">What You Need</p>
              <h2 className="font-serif text-3xl text-navy-900 mb-4">
                Required Documents
              </h2>
              <div className="gold-divider" />
              <ul className="space-y-3 mt-2">
                {requirements.map((r) => (
                  <li key={r} className="flex items-start gap-3">
                    <CheckCircle
                      size={16}
                      className="text-gold-600 flex-shrink-0 mt-0.5"
                    />
                    <span className="font-sans text-sm text-gray-700">{r}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 p-5 bg-navy-900 rounded-sm text-white">
                <h4 className="font-serif text-lg mb-2">Download Prospectus</h4>
                <p className="font-sans text-sm text-gray-400 mb-4">
                  Get full details on programmes, fees, and school policies.
                </p>
                <button
                  onClick={generateProspectus}
                  className="btn-primary text-xs inline-flex items-center gap-2"
                >
                  <Download size={14} /> Download PDF
                </button>
              </div>

              <div className="mt-4 p-5 bg-white border border-gray-200 rounded-sm">
                <h4 className="font-serif text-lg text-navy-900 mb-2">
                  Book a School Tour
                </h4>
                <p className="font-sans text-sm text-gray-600 mb-4">
                  Visit our campus and meet our staff in person.
                </p>
                <a
                  href="mailto:admissions@brightlandacademy.edu.gh"
                  className="btn-outline text-xs inline-flex items-center gap-2"
                >
                  Request a Visit <ArrowRight size={14} />
                </a>
              </div>
            </FadeIn>

            {/* Application Form */}
            <FadeIn delay={0.2} className="lg:col-span-3">
              {submitted ? (
                <div className="bg-white border border-gray-200 rounded-sm p-10 text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
                    <CheckCircle size={32} className="text-green-600" />
                  </div>
                  <h3 className="font-serif text-2xl text-navy-900 mb-3">
                    Application Received
                  </h3>
                  <p className="font-sans text-sm text-gray-600 max-w-sm mx-auto leading-relaxed mb-6">
                    Thank you for applying. Our admissions team will review your
                    application and contact you within 3–5 working days at{" "}
                    <strong>{form.parent_email}</strong>.
                  </p>
                  <p className="font-sans text-xs text-gray-400">
                    Application reference:{" "}
                    <strong>BLA-{Date.now().toString().slice(-6)}</strong>
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setForm(initialForm);
                    }}
                    className="mt-6 btn-outline text-xs"
                  >
                    Submit Another Application
                  </button>
                </div>
              ) : (
                <div className="bg-white border border-gray-200 rounded-sm p-8">
                  <h2 className="font-serif text-2xl text-navy-900 mb-6">
                    Online Application Form
                  </h2>
                  <form onSubmit={handleSubmit} noValidate>
                    <p className="font-sans text-xs text-gold-700 uppercase tracking-widest mb-4 pb-2 border-b border-gray-100">
                      Child Information
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                      <Input
                        label="First Name"
                        name="child_first_name"
                        value={form.child_first_name}
                        onChange={handleChange}
                        error={errors.child_first_name}
                        required
                        placeholder="Child's first name"
                      />
                      <Input
                        label="Last Name"
                        name="child_last_name"
                        value={form.child_last_name}
                        onChange={handleChange}
                        error={errors.child_last_name}
                        required
                        placeholder="Child's last name"
                      />
                      <Input
                        label="Date of Birth"
                        name="date_of_birth"
                        type="date"
                        value={form.date_of_birth}
                        onChange={handleChange}
                        error={errors.date_of_birth}
                        required
                      />
                      <Select
                        label="Gender"
                        name="gender"
                        value={form.gender}
                        onChange={handleChange}
                        error={errors.gender}
                        required
                        options={[
                          { value: "male", label: "Male" },
                          { value: "female", label: "Female" },
                        ]}
                      />
                      <Select
                        label="Programme Applying For"
                        name="programme"
                        value={form.programme}
                        onChange={handleChange}
                        error={errors.programme}
                        required
                        className="md:col-span-2"
                        options={PROGRAMS.map((p) => ({
                          value: p.id,
                          label: p.name,
                        }))}
                      />
                      <Input
                        label="Previous School (if applicable)"
                        name="previous_school"
                        value={form.previous_school}
                        onChange={handleChange}
                        placeholder="Name of previous school"
                        className="md:col-span-2"
                      />
                    </div>

                    <p className="font-sans text-xs text-gold-700 uppercase tracking-widest mb-4 pb-2 border-b border-gray-100 mt-2">
                      Parent / Guardian Information
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                      <Input
                        label="Full Name"
                        name="parent_name"
                        value={form.parent_name}
                        onChange={handleChange}
                        error={errors.parent_name}
                        required
                        placeholder="Parent/Guardian full name"
                        className="md:col-span-2"
                      />
                      <Input
                        label="Email Address"
                        name="parent_email"
                        type="email"
                        value={form.parent_email}
                        onChange={handleChange}
                        error={errors.parent_email}
                        required
                        placeholder="email@example.com"
                      />
                      <Input
                        label="Phone Number"
                        name="parent_phone"
                        type="tel"
                        value={form.parent_phone}
                        onChange={handleChange}
                        error={errors.parent_phone}
                        required
                        placeholder="+233 XX XXX XXXX"
                      />
                      <Select
                        label="Relationship to Child"
                        name="relationship"
                        value={form.relationship}
                        onChange={handleChange}
                        error={errors.relationship}
                        required
                        options={["Father", "Mother", "Guardian", "Other"]}
                      />
                      <Input
                        label="Home Address"
                        name="address"
                        value={form.address}
                        onChange={handleChange}
                        placeholder="Residential address"
                      />
                    </div>

                    <Textarea
                      label="Additional Information"
                      name="additional_info"
                      value={form.additional_info}
                      onChange={handleChange}
                      rows={3}
                      placeholder="Any relevant information about your child (medical needs, special requirements, etc.)"
                    />

                    <Button
                      type="submit"
                      loading={loading}
                      fullWidth
                      size="lg"
                      className="mt-2"
                    >
                      Submit Application
                    </Button>
                    <p className="font-sans text-xs text-gray-400 text-center mt-3">
                      By submitting, you agree to our privacy policy. All
                      information is treated with strict confidentiality.
                    </p>
                  </form>
                </div>
              )}
            </FadeIn>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section-padding bg-white">
        <div className="container-max max-w-3xl">
          <FadeIn className="text-center mb-12">
            <p className="section-label">Common Questions</p>
            <h2 className="section-title">Admissions FAQs</h2>
            <div className="gold-divider-center" />
          </FadeIn>
          <div className="space-y-3">
            {admissionFaqs.map((faq, i) => (
              <FadeIn key={faq.id} delay={i * 0.05}>
                <div className="border border-gray-200 rounded-sm overflow-hidden">
                  <button
                    onClick={() =>
                      setOpenFaq(openFaq === faq.id ? null : faq.id)
                    }
                    className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50 transition-colors"
                  >
                    <span className="font-sans text-sm font-600 text-navy-900 pr-4">
                      {faq.question}
                    </span>
                    <span className="text-gold-600 text-xl flex-shrink-0">
                      {openFaq === faq.id ? "−" : "+"}
                    </span>
                  </button>
                  {openFaq === faq.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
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

export default AdmissionsPage;
