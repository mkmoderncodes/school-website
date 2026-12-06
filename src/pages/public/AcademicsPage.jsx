import React from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import {
  BookOpen,
  Users,
  Bus,
  CreditCard,
  Trophy,
  CheckCircle,
  ArrowRight,
} from "lucide-react";
import { PROGRAMS, SCHOOL } from "../../constants";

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

const COMMON_FEATURES = [
  "Great teachers",
  "Extra-curricular activities",
  "School buses available",
  "Flexible fee payment",
];

const programDetails = {
  "pre-school": {
    subjects: [
      "Language & Communication",
      "Early Numeracy",
      "Creative Arts",
      "Music & Movement",
      "Social Skills",
      "Play-based Learning",
    ],
    features: COMMON_FEATURES,
    approach:
      "Pre-School gently introduces young children to school through play, stories, songs and guided activities that build language, number skills and confidence.",
    image:
      "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&q=80",
  },
  kindergarten: {
    subjects: [
      "English Language",
      "Mathematics",
      "Our World & Our People",
      "Creative Arts",
      "Phonics & Reading",
      "Physical Education",
    ],
    features: COMMON_FEATURES,
    approach:
      "Kindergarten introduces core ideas in reading, number work and the world around us through hands-on, child-centred activities.",
    image:
      "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80",
  },
  primary: {
    subjects: [
      "English Language",
      "Mathematics",
      "Science",
      "Our World & Our People",
      "ICT",
      "Creative Arts",
      "RME / OWOP",
      "French",
      "Physical Education",
    ],
    features: COMMON_FEATURES,
    approach:
      "Our Primary programme builds strong foundations in the core subjects while encouraging curiosity, teamwork and a love of learning.",
    image:
      "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=800&q=80",
  },
  "junior-high": {
    subjects: [
      "English Language",
      "Mathematics",
      "Integrated Science",
      "Social Studies",
      "ICT",
      "French",
      "RME",
      "Career Technology",
      "Physical Education",
      "Ghanaian Language",
    ],
    features: COMMON_FEATURES,
    approach:
      "Junior High School prepares students for the BECE and for success in Senior High School, with an emphasis on critical thinking, self-discipline and responsibility.",
    image:
      "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800&q=80",
  },
};

const ProgramDetail = ({ slug }) => {
  const program = PROGRAMS.find((p) => p.slug === slug);
  const details = programDetails[slug];

  if (!program || !details)
    return (
      <div className="section-padding text-center">
        <p>Programme not found.</p>
      </div>
    );

  return (
    <div>
      <div className="relative h-72 overflow-hidden">
        <img
          src={details.image}
          alt={program.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-navy-950/75" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-2">
            {program.ageRange}
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-white">
            {program.name}
          </h1>
        </div>
      </div>

      <section className="section-padding bg-white">
        <div className="container-max">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-14">
            <FadeIn>
              <p className="section-label">Programme Overview</p>
              <h2 className="section-title mb-4">{program.name} Programme</h2>
              <div className="gold-divider" />
              <p className="font-sans text-gray-600 leading-relaxed mb-8">
                {details.approach}
              </p>
              <h3 className="font-serif text-xl text-navy-900 mb-4">
                Key Features
              </h3>
              <ul className="space-y-3">
                {details.features.map((f) => (
                  <li key={f} className="flex items-start gap-3">
                    <CheckCircle
                      size={16}
                      className="text-gold-600 mt-0.5 flex-shrink-0"
                    />
                    <span className="font-sans text-sm text-gray-700">{f}</span>
                  </li>
                ))}
              </ul>
            </FadeIn>

            <FadeIn delay={0.2}>
              <h3 className="font-serif text-xl text-navy-900 mb-6">
                Subjects Offered
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {details.subjects.map((s) => (
                  <div
                    key={s}
                    className="bg-gray-50 border border-gray-200 px-4 py-3 rounded-sm flex items-center gap-2"
                  >
                    <BookOpen
                      size={14}
                      className="text-gold-600 flex-shrink-0"
                    />
                    <span className="font-sans text-sm text-navy-800">{s}</span>
                  </div>
                ))}
              </div>
              <div className="mt-8 p-6 bg-navy-900 rounded-sm">
                <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-2">
                  Ready to Enrol?
                </p>
                <h4 className="font-serif text-xl text-white mb-3">
                  Apply for {program.name}
                </h4>
                <p className="font-sans text-sm text-gray-400 mb-4">
                  Secure your child's place for the upcoming academic year.
                </p>
                <Link to="/admissions" className="btn-primary text-xs">
                  Begin Application
                </Link>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>
    </div>
  );
};

const AcademicsOverview = () => {
  const extras = [
    {
      icon: Users,
      title: "Great Teachers",
      description:
        "Caring, committed teachers who know their pupils and help each child make progress.",
    },
    {
      icon: Trophy,
      title: "Extra-Curricular Activities",
      description:
        "Activities beyond the classroom that build teamwork, confidence and talent.",
    },
    {
      icon: Bus,
      title: "School Buses",
      description:
        "School buses are available. Call the school to confirm whether a bus covers your area.",
    },
    {
      icon: CreditCard,
      title: "Flexible Payment",
      description:
        "Flexible fee payment options so that more families can give their children a good education.",
    },
    {
      icon: BookOpen,
      title: "Core Curriculum",
      description:
        "English, Mathematics, Science, ICT, Creative Arts, RME and more, taught at every level.",
    },
  ];

  return (
    <div>
      <div className="relative h-72 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1400&q=80"
          alt="Academics"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-navy-950/75" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-2">
            Learning at {SCHOOL.name}
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-white">
            Academic Programmes
          </h1>
        </div>
      </div>

      <section className="section-padding bg-white">
        <div className="container-max">
          <FadeIn className="text-center max-w-2xl mx-auto mb-14">
            <p className="section-label">Our Levels</p>
            <h2 className="section-title">Education from Start to Finish</h2>
            <div className="gold-divider-center" />
            <p className="font-sans text-gray-600 mt-4 leading-relaxed">
              We offer a seamless educational journey from Pre-School to JHS 3,
              ensuring continuity, familiarity, and consistent academic
              standards at every stage.
            </p>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
            {PROGRAMS.map((prog, i) => (
              <FadeIn key={prog.id} delay={i * 0.08}>
                <Link
                  to={`/academics/${prog.slug}`}
                  className="group block overflow-hidden border border-gray-200 hover:border-gold-400 hover:shadow-xl transition-all duration-300 rounded-sm"
                >
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={prog.image}
                      alt={prog.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-navy-950/30" />
                    <span className="absolute top-3 left-3 font-sans text-xs font-600 text-white bg-gold-600 px-3 py-1 rounded-sm uppercase">
                      {prog.ageRange}
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="font-serif text-lg text-navy-900 mb-2 group-hover:text-gold-700 transition-colors">
                      {prog.name}
                    </h3>
                    <p className="font-sans text-sm text-gray-600 leading-relaxed mb-3">
                      {prog.description}
                    </p>
                    <span className="font-sans text-xs font-600 text-navy-700 group-hover:text-gold-600 inline-flex items-center gap-1 transition-colors">
                      View Programme <ArrowRight size={12} />
                    </span>
                  </div>
                </Link>
              </FadeIn>
            ))}
          </div>

          <FadeIn className="text-center mb-12">
            <p className="section-label">Beyond the Classroom</p>
            <h2 className="section-title">Enrichment & Facilities</h2>
            <div className="gold-divider-center" />
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {extras.map((item, i) => {
              const Icon = item.icon;
              return (
                <FadeIn key={item.title} delay={i * 0.07}>
                  <div className="p-6 bg-gray-50 border border-gray-200 rounded-sm hover:bg-white hover:shadow-md transition-all">
                    <Icon size={24} className="text-gold-600 mb-4" />
                    <h3 className="font-serif text-lg text-navy-900 mb-2">
                      {item.title}
                    </h3>
                    <p className="font-sans text-sm text-gray-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

const AcademicsPage = () => {
  const { slug } = useParams();
  return slug ? <ProgramDetail slug={slug} /> : <AcademicsOverview />;
};

export default AcademicsPage;
