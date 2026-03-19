const express = require("express");
const router = express.Router();

router.get("/", (req, res) => {
  res.json([
    "Java", "Python", "Selenium", "API Testing", "DevOps",
    "AWS", "Node", "React", "Cypress", "Manual Testing",
    "SQL", "Data Engineer", "Machine Learning", "AI"
  ]);
});

module.exports = router;
