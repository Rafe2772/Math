const grades = [
  { id: "p1", name: "الصف الأول الابتدائي", stage: "primary", number: "١" },
  { id: "p2", name: "الصف الثاني الابتدائي", stage: "primary", number: "٢" },
  { id: "p3", name: "الصف الثالث الابتدائي", stage: "primary", number: "٣" },
  { id: "p4", name: "الصف الرابع الابتدائي", stage: "primary", number: "٤" },
  { id: "p5", name: "الصف الخامس الابتدائي", stage: "primary", number: "٥" },
  { id: "p6", name: "الصف السادس الابتدائي", stage: "primary", number: "٦" },
  { id: "m1", name: "الصف الأول الإعدادي", stage: "prep", number: "١" },
  { id: "m2", name: "الصف الثاني الإعدادي", stage: "prep", number: "٢" },
  { id: "m3", name: "الصف الثالث الإعدادي", stage: "prep", number: "٣" }
];

const makeGradeCard = (grade) => {
  const button = document.createElement("button");
  button.className = "grade-card";
  button.type = "button";
  button.dataset.grade = grade.id;
  button.innerHTML = '<span class="grade-number">' + grade.number + '</span><span><strong>' + grade.name + '</strong><small>اضغط لاختيار الصف</small></span>';
  button.addEventListener("click", () => {
    document.querySelectorAll(".grade-card").forEach(card => {
      card.classList.remove("selected");
      card.setAttribute("aria-pressed", "false");
    });
    button.classList.add("selected");
    button.setAttribute("aria-pressed", "true");
    const message = document.getElementById("selectionMessage");
    message.textContent = "تم اختيار " + grade.name + ". سيتم إضافة دروس ومحتوى هذا الصف في الخطوات القادمة.";
  });
  button.setAttribute("aria-pressed", "false");
  return button;
};

const primaryContainer = document.getElementById("primaryGrades");
const prepContainer = document.getElementById("prepGrades");
grades.filter(grade => grade.stage === "primary").forEach(grade => primaryContainer.appendChild(makeGradeCard(grade)));
grades.filter(grade => grade.stage === "prep").forEach(grade => prepContainer.appendChild(makeGradeCard(grade)));

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
menuToggle.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});
mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));
document.getElementById("year").textContent = new Date().getFullYear();
