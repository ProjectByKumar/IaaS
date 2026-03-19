const express = require("express");
const router = express.Router();

const skills = [
  "Java", "Python", "JavaScript", "React", "Node.js", "Selenium", "TestNG",
  "API Automation", "Cucumber", "Git", "Docker", "Kubernetes", "MongoDB",
  "MySQL", "Postman", "CI/CD", "Linux", "AWS", "Terraform"
];

router.get("/suggest", (req, res) => {
  const q = (req.query.q || "").toLowerCase();
  const filtered = skills.filter(s => s.toLowerCase().includes(q));
  res.json(filtered);
});

module.exports = router;
