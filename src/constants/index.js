// Facts below come from the school's admission banner. Anything the banner does not
// state (email, founding year, social links, map, visiting hours) is left blank on
// purpose – fill it in here once confirmed and the whole site updates.
export const SCHOOL = {
  name: "Awutuman Preparatory School",
  shortName: "Awutuman Prep",
  tagline: "Knowledge is Power",
  motto: "Knowledge is Power",
  address: "Awutu Bawjiase (Kwaman), Central Region, Ghana",
  phone: ["0243325434", "0595288856"],
  email: process.env.REACT_APP_SCHOOL_EMAIL || "",
  admissionsEmail: process.env.REACT_APP_ADMISSIONS_EMAIL || process.env.REACT_APP_SCHOOL_EMAIL || "",
  website: "",
  founded: "", // e.g. "2005" – leave blank until confirmed
  mapEmbedUrl: "", // paste a Google Maps "Embed a map" URL
  social: {
    facebook: "",
    twitter: "",
    instagram: "",
    youtube: "",
    linkedin: "",
  },
  officeHours: {
    weekdays: "Monday – Friday (please call ahead to confirm visiting hours)",
    saturday: "",
    sunday: "",
  },
  vision:
    "To be a school where every child discovers that knowledge is power and grows into a confident, capable and responsible citizen.",
  mission:
    "To give children from Pre-School to Junior High School a sound education through great teachers, a caring environment and a range of extra-curricular activities.",
  whyChooseUs: [
    "Flexible Payment",
    "Great Teachers",
    "Buses Available",
    "Extra-Curricular Activities",
  ],
  // Shown in the hero bar and statistics section (only facts we know are true)
  highlights: [
    { value: "4", label: "School Levels", description: "Pre-School to JHS" },
    { value: "Buses", label: "Available", description: "Ask about your area" },
    { value: "Flexible", label: "Fee Payment", description: "Plans for families" },
    { value: "Extra", label: "Curricular Activities", description: "Beyond the classroom" },
  ],
};

export const USER_ROLES = {
  ADMIN: "admin",
  TEACHER: "teacher",
  PARENT: "parent",
  STUDENT: "student",
};

export const PROGRAMS = [
  {
    id: "preschool",
    name: "Pre-School",
    ageRange: "Early years",
    slug: "pre-school",
    description:
      "A warm, safe start to school life where young children learn through play, stories, songs and early language and number skills.",
    image:
      "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&q=80",
    color: "bg-rose-50 text-rose-700",
  },
  {
    id: "kindergarten",
    name: "Kindergarten",
    ageRange: "Ages 4 – 5 years",
    slug: "kindergarten",
    description:
      "Introducing literacy, numeracy, and science concepts through experiential and inquiry-based learning.",
    image:
      "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80",
    color: "bg-yellow-50 text-yellow-700",
  },
  {
    id: "primary",
    name: "Primary School",
    ageRange: "Ages 6 – 11 years",
    slug: "primary",
    description:
      "A comprehensive curriculum in core subjects, STEM, arts, and character development for holistic growth.",
    image:
      "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=800&q=80",
    color: "bg-blue-50 text-blue-700",
  },
  {
    id: "jhs",
    name: "Junior High School",
    ageRange: "Ages 12 – 15 years",
    slug: "junior-high",
    description:
      "Rigorous academic preparation for BECE and senior secondary, with leadership, ICT, and career guidance.",
    image:
      "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800&q=80",
    color: "bg-navy-50 text-navy-700",
  },
];

export const NAV_LINKS = [
  { label: "Home", path: "/" },
  {
    label: "About",
    path: "/about",
    children: [
      { label: "Our Story", path: "/about" },
      { label: "Vision & Mission", path: "/about#vision" },
      { label: "Leadership", path: "/about#leadership" },
      { label: "Staff", path: "/staff" },
    ],
  },
  {
    label: "Academics",
    path: "/academics",
    children: [
      { label: "Overview", path: "/academics" },
      { label: "Pre-School", path: "/academics/pre-school" },
      { label: "Kindergarten", path: "/academics/kindergarten" },
      { label: "Primary School", path: "/academics/primary" },
      { label: "Junior High School", path: "/academics/junior-high" },
    ],
  },
  { label: "Admissions", path: "/admissions" },
  { label: "Gallery", path: "/gallery" },
  {
    label: "News",
    path: "/news",
    children: [
      { label: "Latest News", path: "/news" },
      { label: "Events", path: "/events" },
    ],
  },
  { label: "Contact", path: "/contact" },
];

export const ADMIN_NAV = [
  { label: "Dashboard", path: "/admin", icon: "LayoutDashboard" },
  { label: "Students", path: "/admin/students", icon: "Users" },
  { label: "Teachers", path: "/admin/teachers", icon: "GraduationCap" },
  { label: "Classes", path: "/admin/classes", icon: "BookOpen" },
  { label: "Admissions", path: "/admin/admissions", icon: "ClipboardList" },
  { label: "Attendance", path: "/admin/attendance", icon: "CalendarCheck" },
  { label: "Results", path: "/admin/results", icon: "BarChart2" },
  { label: "Fees", path: "/admin/fees", icon: "CreditCard" },
  { label: "Announcements", path: "/admin/announcements", icon: "Bell" },
  { label: "Blog / News", path: "/admin/blog", icon: "FileText" },
  { label: "Gallery", path: "/admin/gallery", icon: "Image" },
  { label: "Events", path: "/admin/events", icon: "Calendar" },
  { label: "Timetable", path: "/admin/timetable", icon: "Clock" },
  { label: "Settings", path: "/admin/settings", icon: "Settings" },
];

export const TEACHER_NAV = [
  { label: "Dashboard", path: "/admin", icon: "LayoutDashboard" },
  { label: "Students", path: "/admin/students", icon: "Users" },
  { label: "Attendance", path: "/admin/attendance", icon: "CalendarCheck" },
  { label: "Results", path: "/admin/results", icon: "BarChart2" },
  { label: "Timetable", path: "/admin/timetable", icon: "Clock" },
  { label: "Announcements", path: "/admin/announcements", icon: "Bell" },
];

export const PARENT_NAV = [
  { label: "Dashboard", path: "/parent", icon: "LayoutDashboard" },
  { label: "My Children", path: "/parent/children", icon: "Users" },
  { label: "Attendance", path: "/parent/attendance", icon: "CalendarCheck" },
  { label: "Results", path: "/parent/results", icon: "BarChart2" },
  { label: "Homework", path: "/parent/homework", icon: "BookOpen" },
  { label: "Timetable", path: "/parent/timetable", icon: "Clock" },
  { label: "Fees", path: "/parent/fees", icon: "CreditCard" },
  { label: "Notices", path: "/parent/notices", icon: "Bell" },
  { label: "Report Cards", path: "/parent/reports", icon: "FileText" },
];

export const STUDENT_NAV = [
  { label: "Dashboard", path: "/student", icon: "LayoutDashboard" },
  { label: "My Subjects", path: "/student/subjects", icon: "BookOpen" },
  { label: "Assignments", path: "/student/assignments", icon: "ClipboardList" },
  { label: "Results", path: "/student/results", icon: "BarChart2" },
  { label: "Attendance", path: "/student/attendance", icon: "CalendarCheck" },
  { label: "Timetable", path: "/student/timetable", icon: "Clock" },
  { label: "Notices", path: "/student/notices", icon: "Bell" },
];

export const GALLERY_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "campus", label: "Campus" },
  { id: "events", label: "Events" },
  { id: "sports", label: "Sports" },
  { id: "academics", label: "Academics" },
  { id: "graduation", label: "Graduation" },
  { id: "clubs", label: "Clubs & Activities" },
];

export const BLOG_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "news", label: "School News" },
  { id: "academics", label: "Academics" },
  { id: "events", label: "Events" },
  { id: "sports", label: "Sports" },
  { id: "community", label: "Community" },
];

export const ACADEMIC_TERMS = [
  { id: 1, name: "First Term", start: "September", end: "December" },
  { id: 2, name: "Second Term", start: "January", end: "April" },
  { id: 3, name: "Third Term", start: "May", end: "August" },
];

export const GRADE_SCALE = [
  { grade: "A1", min: 90, max: 100, remark: "Excellent" },
  { grade: "B2", min: 80, max: 89, remark: "Very Good" },
  { grade: "B3", min: 70, max: 79, remark: "Good" },
  { grade: "C4", min: 60, max: 69, remark: "Credit" },
  { grade: "C5", min: 55, max: 59, remark: "Credit" },
  { grade: "C6", min: 50, max: 54, remark: "Credit" },
  { grade: "D7", min: 45, max: 49, remark: "Pass" },
  { grade: "E8", min: 40, max: 44, remark: "Pass" },
  { grade: "F9", min: 0, max: 39, remark: "Fail" },
];

export const FEE_TYPES = [
  "Tuition",
  "Activity Fee",
  "PTA Levy",
  "Examination Fee",
  "Development Levy",
  "Bus Fee",
  "Uniform Fee",
  "Books & Materials",
];

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

export const PERIODS = [
  { id: 1, label: "Period 1", start: "07:30", end: "08:20" },
  { id: 2, label: "Period 2", start: "08:20", end: "09:10" },
  { id: 3, label: "Period 3", start: "09:10", end: "10:00" },
  { id: 4, label: "Break", start: "10:00", end: "10:20", isBreak: true },
  { id: 5, label: "Period 4", start: "10:20", end: "11:10" },
  { id: 6, label: "Period 5", start: "11:10", end: "12:00" },
  { id: 7, label: "Lunch", start: "12:00", end: "12:50", isBreak: true },
  { id: 8, label: "Period 6", start: "12:50", end: "13:40" },
  { id: 9, label: "Period 7", start: "13:40", end: "14:30" },
];
