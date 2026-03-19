import india from "../data/india.json" assert { type: "json" };

export const getStates = (req, res) => {
  res.json(Object.keys(india));
};

export const getCities = (req, res) => {
  const { state } = req.params;
  res.json(india[state] || []);
};

export const getDomains = (req, res) => {
  res.json([
    "Java",
    "Python",
    "QA Testing",
    "SDET",
    "DevOps",
    "Cloud",
    "React",
    "Node",
    "Machine Learning",
    "AI",
    "Data Engineer"
  ]);
};

export const skillSuggestions = (req, res) => {
  const allSkills = [
    "Java",
    "JavaScript",
    "Python",
    "Selenium",
    "TestNG",
    "API Testing",
    "React",
    "Node.js",
    "AWS",
    "MongoDB",
    "Docker",
    "Kubernetes",
    "DevOps",
    "CI/CD"
  ];

  const q = req.query.q.toLowerCase();

  const filtered = allSkills.filter((skill) =>
    skill.toLowerCase().includes(q)
  );

  res.json(filtered);
};
