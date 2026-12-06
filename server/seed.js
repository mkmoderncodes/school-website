// Starter data so a brand-new database is immediately usable.
// Only runs for tables that are empty – never overwrites your data.
const crypto = require("crypto");
const { getDb, tx } = require("./db");

const classes = [
  ["Pre-School", "Pre-School"],
  ["KG 1", "Kindergarten"],
  ["KG 2", "Kindergarten"],
  ...[1, 2, 3, 4, 5, 6].map((n) => [`Primary ${n}`, `Primary ${n}`]),
  ...[1, 2, 3].map((n) => [`JHS ${n}`, `JHS ${n}`]),
];

// level is the group used by the Results page: KG / Primary / JHS
const subjects = {
  KG: ["Numeracy", "Literacy", "Creative Arts", "Physical Education"],
  Primary: ["Mathematics", "English Language", "Science", "Our World & Our People", "ICT", "Creative Arts", "RME", "French", "Physical Education", "Ghanaian Language"],
  JHS: ["Mathematics", "English Language", "Integrated Science", "Social Studies", "ICT", "French", "RME", "Career Technology", "Ghanaian Language"],
};

const faqs = [
  ["admissions", "Which levels does the school offer?", "Awutuman Preparatory School offers Pre-School, Kindergarten, Primary and Junior High School."],
  ["admissions", "How do I enrol my child?", "Admission is in progress. Submit the application form on this website or call the school on 024 332 5434 or 059 528 8856, and our admissions team will guide you."],
  ["fees", "Can fees be paid in instalments?", "Yes. The school offers flexible payment. Please call the school to agree a plan that suits your family."],
  ["general", "Is there a school bus?", "Yes, school buses are available. Please call the school to confirm whether a bus covers your area."],
  ["general", "Are there extra-curricular activities?", "Yes. Pupils take part in a range of extra-curricular activities alongside their classroom learning."],
];

function seed() {
  const db = getDb();
  const empty = (t) => db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n === 0;
  tx((d) => {
    if (empty("classes")) {
      const ins = d.prepare("INSERT INTO classes (id, name, level, academic_year, capacity) VALUES (?,?,?,?,?)");
      for (const [name, level] of classes) ins.run(crypto.randomUUID(), name, level, "2025/2026", 35);
    }
    if (empty("subjects")) {
      const ins = d.prepare("INSERT INTO subjects (id, name, code, level) VALUES (?,?,?,?)");
      for (const [level, names] of Object.entries(subjects))
        for (const n of names) ins.run(crypto.randomUUID(), n, `${level}-${n.replace(/[^A-Za-z]+/g, "").slice(0, 8).toUpperCase()}`, level);
    }
    if (empty("faqs")) {
      const ins = d.prepare("INSERT INTO faqs (id, category, question, answer, order_index) VALUES (?,?,?,?,?)");
      faqs.forEach(([cat, q, a], i) => ins.run(crypto.randomUUID(), cat, q, a, i));
    }
  });
}
module.exports = { seed };
