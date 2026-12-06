import jsPDF from "jspdf";
import { SCHOOL, PROGRAMS } from "../constants";

/**
 * Generates a professional school prospectus PDF and triggers download.
 * Uses jsPDF to produce a real PDF file — no external upload needed.
 */
export const generateProspectus = () => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const ML = 20; // margin left
  const MR = W - 20; // margin right

  // ─── Colour palette ───────────────────────────────────────────────────────
  const NAVY = [10, 22, 40];
  const GOLD = [185, 134, 11];
  const WHITE = [255, 255, 255];
  const LGRAY = [245, 246, 248];
  const DGRAY = [80, 80, 80];

  const setFill = (c) => doc.setFillColor(...c);
  const setDraw = (c) => doc.setDrawColor(...c);
  const setTxt = (c) => doc.setTextColor(...c);
  const setFont = (style, size) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
  };

  // ─── Helpers ──────────────────────────────────────────────────────────────
  const centeredText = (text, y, size, style = "normal", color = WHITE) => {
    setFont(style, size);
    setTxt(color);
    doc.text(text, W / 2, y, { align: "center" });
  };

  const sectionTitle = (text, y) => {
    setFont("bold", 13);
    setTxt(NAVY);
    doc.text(text, ML, y);
    setFill(GOLD);
    doc.rect(ML, y + 1.5, 30, 0.8, "F");
    return y + 10;
  };

  const divider = (y) => {
    setDraw([220, 220, 220]);
    doc.setLineWidth(0.3);
    doc.line(ML, y, MR, y);
    return y + 5;
  };

  const bullet = (text, x, y, maxW = MR - ML - 4) => {
    setFont("normal", 9);
    setTxt(DGRAY);
    doc.text("•", x, y);
    const lines = doc.splitTextToSize(text, maxW);
    doc.text(lines, x + 4, y);
    return y + lines.length * 4.5;
  };

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // PAGE 1 – COVER
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  setFill(NAVY);
  doc.rect(0, 0, W, H, "F");

  // Gold accent band
  setFill(GOLD);
  doc.rect(0, H * 0.6, W, 2.5, "F");

  // School name
  centeredText(SCHOOL.name.toUpperCase(), 90, 28, "bold", WHITE);

  // Tagline
  centeredText(SCHOOL.tagline, 104, 11, "italic", [200, 175, 80]);

  // Motto
  centeredText(`"${SCHOOL.motto}"`, 118, 10, "normal", [180, 180, 200]);

  // Prospectus label
  setFill([255, 255, 255, 0.08]);
  doc.roundedRect(ML + 30, 135, W - ML * 2 - 60, 14, 2, 2, "F");
  centeredText("SCHOOL PROSPECTUS", 144, 12, "bold", GOLD);

  // Academic year
  centeredText("2025 / 2026 Academic Year", 160, 10, "normal", [160, 170, 190]);

  // Bottom contact strip
  setFill([20, 35, 60]);
  doc.rect(0, H - 30, W, 30, "F");
  centeredText(SCHOOL.address, H - 20, 9, "normal", [180, 190, 210]);
  centeredText(
    `${SCHOOL.phone[0]}   |   ${SCHOOL.email}`,
    H - 13,
    9,
    "normal",
    [180, 190, 210],
  );
  if (SCHOOL.founded) centeredText(`Est. ${SCHOOL.founded}`, H - 6, 8, "italic", [120, 130, 150]);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // PAGE 2 – WELCOME & VISION
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  doc.addPage();

  // Page header
  setFill(NAVY);
  doc.rect(0, 0, W, 18, "F");
  setFont("bold", 11);
  setTxt(WHITE);
  doc.text(SCHOOL.name, ML, 12);
  setFont("normal", 9);
  setTxt([180, 190, 210]);
  doc.text("School Prospectus 2025/2026", MR, 12, { align: "right" });

  let y = 34;
  y = sectionTitle("Welcome to " + SCHOOL.name, y);

  setFont("normal", 10);
  setTxt(DGRAY);
  const welcomeText = `Welcome to ${SCHOOL.name}. Our motto, "${SCHOOL.motto}", guides how we teach Pre-School, Kindergarten, Primary and Junior High School pupils. We help every child grow in knowledge, confidence and character, with great teachers, extra-curricular activities, school buses and flexible fee payment.`;
  const welcomeLines = doc.splitTextToSize(welcomeText, MR - ML);
  doc.text(welcomeLines, ML, y);
  y += welcomeLines.length * 5 + 8;

  y = divider(y);
  y = sectionTitle("Our Vision", y);
  setFont("italic", 10);
  setTxt(DGRAY);
  const visionLines = doc.splitTextToSize(SCHOOL.vision, MR - ML);
  doc.text(visionLines, ML, y);
  y += visionLines.length * 5 + 8;

  y = sectionTitle("Our Mission", y);
  const missionLines = doc.splitTextToSize(SCHOOL.mission, MR - ML);
  doc.text(missionLines, ML, y);
  y += missionLines.length * 5 + 8;

  y = divider(y);
  y = sectionTitle("Core Values", y);
  const values = [
    "Integrity – We uphold honesty and transparency in all dealings.",
    "Excellence – We pursue the highest standards in academics and character.",
    "Respect – We foster a culture of mutual respect for all persons.",
    "Innovation – We embrace creative thinking and modern learning practices.",
    "Inclusivity – We welcome and celebrate every learner.",
    "Service – We cultivate a heart for community and national development.",
  ];
  values.forEach((v) => {
    y = bullet(v, ML, y);
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // PAGE 3 – ACADEMIC PROGRAMMES
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  doc.addPage();
  setFill(NAVY);
  doc.rect(0, 0, W, 18, "F");
  setFont("bold", 11);
  setTxt(WHITE);
  doc.text(SCHOOL.name, ML, 12);
  setFont("normal", 9);
  setTxt([180, 190, 210]);
  doc.text("Academic Programmes", MR, 12, { align: "right" });

  y = 34;
  y = sectionTitle("Academic Programmes Overview", y);

  setFont("normal", 9);
  setTxt(DGRAY);
  const progIntro =
    "We offer a seamless educational pathway from early childhood through Junior High School, ensuring continuity and consistent quality at every stage of your child's development.";
  const progIntroLines = doc.splitTextToSize(progIntro, MR - ML);
  doc.text(progIntroLines, ML, y);
  y += progIntroLines.length * 5 + 10;

  PROGRAMS.forEach((prog) => {
    if (y > H - 40) {
      doc.addPage();
      setFill(NAVY);
      doc.rect(0, 0, W, 18, "F");
      setFont("bold", 11);
      setTxt(WHITE);
      doc.text(SCHOOL.name, ML, 12);
      y = 30;
    }

    setFill(LGRAY);
    doc.roundedRect(ML, y - 4, MR - ML, 28, 1.5, 1.5, "F");
    setFill(NAVY);
    doc.roundedRect(ML, y - 4, 4, 28, 1.5, 0, "F");

    setFont("bold", 10);
    setTxt(NAVY);
    doc.text(prog.name, ML + 8, y + 2);
    setFont("normal", 8);
    setTxt(GOLD);
    doc.text(prog.ageRange, ML + 8, y + 8);
    setFont("normal", 8);
    setTxt(DGRAY);
    const descLines = doc.splitTextToSize(prog.description, MR - ML - 12);
    doc.text(descLines, ML + 8, y + 14);
    y += 34;
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // PAGE 4 – CURRICULUM & FACILITIES
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  doc.addPage();
  setFill(NAVY);
  doc.rect(0, 0, W, 18, "F");
  setFont("bold", 11);
  setTxt(WHITE);
  doc.text(SCHOOL.name, ML, 12);
  setFont("normal", 9);
  setTxt([180, 190, 210]);
  doc.text("Curriculum & Facilities", MR, 12, { align: "right" });

  y = 34;
  y = sectionTitle("Curriculum Approach", y);
  setFont("normal", 9);
  setTxt(DGRAY);
  const currText =
    "Our curriculum follows the Ghana Education Service (GES) framework, enriched with international best practices, STEM education, coding, and critical thinking modules. We use a blend of direct instruction, inquiry-based learning, project work, and cooperative learning to develop well-rounded, academically capable graduates.";
  const currLines = doc.splitTextToSize(currText, MR - ML);
  doc.text(currLines, ML, y);
  y += currLines.length * 5 + 10;

  y = sectionTitle("Key Subjects – Junior High School", y);
  const jhsSubjects = [
    "Mathematics",
    "English Language",
    "Integrated Science",
    "Social Studies",
    "ICT & Computing",
    "French",
    "Religious & Moral Education",
    "Career Technology",
    "Ghanaian Language",
    "Physical Education",
  ];
  jhsSubjects.forEach((s, i) => {
    if (i % 2 === 0) {
      setFont("normal", 9);
      setTxt(DGRAY);
      doc.text(`• ${s}`, ML, y);
      if (jhsSubjects[i + 1]) doc.text(`• ${jhsSubjects[i + 1]}`, ML + 85, y);
      y += 5;
    }
  });
  y += 6;

  y = sectionTitle("Facilities & Resources", y);
  const facilities = [
    "Modern Science & Technology Laboratory",
    "120-seat ICT Centre with high-speed internet",
    "Fully stocked library with 10,000+ titles",
    "Dedicated STEM and Robotics Centre",
    "Multi-purpose sports complex and swimming pool",
    "Spacious, air-conditioned classrooms",
    "School auditorium (capacity 600)",
    "Safe, fenced and CCTV-monitored campus",
  ];
  facilities.forEach((f) => {
    y = bullet(f, ML, y);
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // PAGE 5 – ADMISSIONS & FEES
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  doc.addPage();
  setFill(NAVY);
  doc.rect(0, 0, W, 18, "F");
  setFont("bold", 11);
  setTxt(WHITE);
  doc.text(SCHOOL.name, ML, 12);
  setFont("normal", 9);
  setTxt([180, 190, 210]);
  doc.text("Admissions & Fees", MR, 12, { align: "right" });

  y = 34;
  y = sectionTitle("Admission Process", y);
  const admSteps = [
    "1. Submit the completed online or physical application form with required documents.",
    "2. Pay the non-refundable application processing fee.",
    "3. Attend a screening or assessment (level-appropriate).",
    "4. Attend a parent and student interview session at the school.",
    "5. Receive an offer letter if successful.",
    "6. Accept the offer and pay initial fees to confirm enrolment.",
  ];
  admSteps.forEach((s) => {
    y = bullet(s, ML, y, MR - ML - 4);
    y += 1;
  });
  y += 4;

  y = sectionTitle("Required Documents", y);
  const docs = [
    "Completed application form (signed by parent/guardian)",
    "Original and photocopy of birth certificate",
    "Last two terms' school reports (for transfers)",
    "4 recent passport-size photographs",
    "Immunisation/vaccination records",
    "Copy of parent/guardian national ID",
    "Non-refundable application processing fee receipt",
  ];
  docs.forEach((d) => {
    y = bullet(d, ML, y);
  });
  y += 6;

  y = sectionTitle("Fee Structure Overview", y);

  // Fee table header
  setFill(NAVY);
  doc.rect(ML, y, MR - ML, 8, "F");
  setFont("bold", 9);
  setTxt(WHITE);
  doc.text("Level", ML + 3, y + 5.5);
  doc.text("Tuition (per term)", ML + 50, y + 5.5);
  doc.text("Activity Fee", ML + 105, y + 5.5);
  doc.text("Development Levy", ML + 140, y + 5.5);
  y += 8;

  // Fee amounts are not published yet: parents are asked to call the school.
  const CALL = "Call the school";
  const feeRows = [
    ["Pre-School", CALL, CALL, CALL],
    ["Kindergarten", CALL, CALL, CALL],
    ["Primary 1–6", CALL, CALL, CALL],
    ["JHS 1–3", CALL, CALL, CALL],
  ];

  feeRows.forEach((row, i) => {
    setFill(i % 2 === 0 ? LGRAY : WHITE);
    doc.rect(ML, y, MR - ML, 7, "F");
    setFont(i === 0 ? "bold" : "normal", 9);
    setTxt(DGRAY);
    doc.text(row[0], ML + 3, y + 5);
    doc.text(row[1], ML + 50, y + 5);
    doc.text(row[2], ML + 105, y + 5);
    doc.text(row[3], ML + 140, y + 5);
    y += 7;
  });
  y += 4;

  setFont("italic", 8);
  setTxt([120, 120, 120]);
  doc.text(
    "* Fees are reviewed annually. Payment plans are available on request. Other levies may apply.",
    ML,
    y,
  );
  y += 10;

  y = sectionTitle("Contact Admissions", y);
  setFont("normal", 9);
  setTxt(DGRAY);
  if (SCHOOL.admissionsEmail) {
    doc.text(`Admissions Office: ${SCHOOL.admissionsEmail}`, ML, y);
    y += 6;
  }
  doc.text(`Phone: ${SCHOOL.phone[0]} / ${SCHOOL.phone[1]}`, ML, y);
  y += 6;
  doc.text(`Address: ${SCHOOL.address}`, ML, y);
  if (SCHOOL.website) {
    y += 6;
    doc.text(`Website: ${SCHOOL.website}`, ML, y);
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // PAGE 6 – EXTRACURRICULAR & CLOSING
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  doc.addPage();
  setFill(NAVY);
  doc.rect(0, 0, W, 18, "F");
  setFont("bold", 11);
  setTxt(WHITE);
  doc.text(SCHOOL.name, ML, 12);
  setFont("normal", 9);
  setTxt([180, 190, 210]);
  doc.text("Life at " + SCHOOL.name, MR, 12, { align: "right" });

  y = 34;
  y = sectionTitle("Extracurricular Activities", y);
  const extras = [
    "Football, Basketball, Swimming & Athletics",
    "Science Club & National Science Olympiad team",
    "Robotics & Coding Club",
    "Debate Society & Public Speaking",
    "Drama, Music & Cultural Arts",
    "Community Service & Social Impact Projects",
    "Scouts & Girls' Guide",
    "Mathematics Club & Olympiad preparation",
    "Reading Club & Library Programme",
    "School Choir & Cultural Dance Troupe",
  ];
  extras.forEach((e) => {
    y = bullet(e, ML, y);
  });
  y += 8;

  y = sectionTitle("School Hours", y);
  setFont("normal", 9);
  setTxt(DGRAY);
  [
    "School Opens: 7:00 AM",
    "Academic Sessions: 7:30 AM – 2:30 PM",
    "After-School Care: 2:30 PM – 5:30 PM",
    "Office Hours: Monday – Friday, 7:30 AM – 5:00 PM",
    "Saturday: 9:00 AM – 1:00 PM (admin only)",
  ].forEach((s) => {
    doc.text(`• ${s}`, ML, y);
    y += 5.5;
  });
  y += 8;

  y = sectionTitle("Recent Achievements", y);
  [
    "2024 – Best Basic School, Greater Accra Region (GES)",
    "2023 – National STEM Excellence Award (Ministry of Education)",
    "2022 – Top BECE Performance – Regional (WAEC Ghana)",
    "3 consecutive years – Regional Football Champions",
    "2024 – National Science Olympiad 1st Place (JHS 3)",
  ].forEach((a) => {
    y = bullet(a, ML, y);
  });

  // Back cover strip
  setFill(NAVY);
  doc.rect(0, H - 35, W, 35, "F");
  setFill(GOLD);
  doc.rect(0, H - 35, W, 1.5, "F");
  centeredText(SCHOOL.name, H - 22, 14, "bold", WHITE);
  centeredText(
    `${SCHOOL.address}   |   ${SCHOOL.phone[0]}   |   ${SCHOOL.email}`,
    H - 14,
    8,
    "normal",
    [180, 190, 210],
  );
  centeredText(SCHOOL.website, H - 8, 8, "normal", [140, 155, 180]);

  // ─── Add page numbers to all pages ────────────────────────────────────────
  const totalPages = doc.getNumberOfPages();
  for (let i = 2; i <= totalPages; i++) {
    doc.setPage(i);
    setFont("normal", 8);
    setTxt([160, 160, 160]);
    doc.text(`Page ${i} of ${totalPages}`, W / 2, H - 6, { align: "center" });
    setTxt([200, 200, 200]);
    doc.text(SCHOOL.name, ML, H - 6);
    doc.text("Confidential – Prospectus 2025/2026", MR, H - 6, {
      align: "right",
    });
  }

  // ─── Save ─────────────────────────────────────────────────────────────────
  const fileName = `${SCHOOL.name.replace(/\s+/g, "-")}-Prospectus-2025-2026.pdf`;
  doc.save(fileName);
  return fileName;
};
