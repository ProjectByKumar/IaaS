import React, { useState, useEffect } from "react";
// Import the full India state -> district mapping.  Place the JSON file in
// `src/data/india_districts.json` within your frontend project.  See the
// repository's README for instructions on generating this file.
import indiaDistricts from "../data/india_districts.json";

/*
 * Interviewer / Candidate registration page
 *
 * This component implements a two‑panel sign up form.  On large screens a
 * dark coloured left panel provides branding while a lighter right panel
 * contains the form.  On mobile the panels stack vertically.  The form
 * adapts to the selected role: candidates have a simple sign up while
 * panelists (interviewers) must provide additional details such as state,
 * city, years of experience, domain expertise, keywords and a resume.
 *
 * The component also includes optional OTP verification and a resume
 * uploader.  You must configure your backend with the corresponding
 * endpoints:
 *   POST /api/upload/resume     -> returns { success, filePath }
 *   POST /api/otp/send          -> returns { success, message }
 *   POST /api/otp/verify        -> returns { success, message }
 * and update your `registerUser` function to accept the additional fields.
 */

const roles = [
  { key: "candidate", label: "Candidate" },
  { key: "panelist", label: "Interviewer / Panelist" },
  { key: "admin", label: "Admin" },
];

// Domain choices for the interviewer sign up.  Only two values are allowed
// and only one may be selected at a time.
const DOMAIN_OPTIONS = [
  "IT",
  "Non-IT"
];

// Suggested keywords/skills shown when focusing on the keywords field.
const KEYWORD_SUGGESTIONS = [
  'Java',
  'Python',
  'React',
  'Node.js',
  'Selenium',
  'API Testing',
  'DevOps',
  'AWS'
];

export default function RegisterPage() {
  // Current role selected on the page.  Defaults to candidate.
  const [role, setRole] = useState("candidate");
  // Message displayed below the form (success or error)
  const [message, setMessage] = useState("");

  // Holds the values from the form fields.  When adding new fields, declare
  // them here and provide appropriate defaults.  `domain` is an array since
  // multiple domains can be selected.  `resume` holds a File object when
  // uploading a resume.
  const [values, setValues] = useState({
    name: "",
    email: "",
    // prefill +91 country code for Indian contact numbers
    phone: "+91 ",
    password: "",
    confirmPassword: "",
    companyName: "",  // optional for panelists
    state: "",
    city: "",
    experience: "",
    domain: "",
    resume: null,
  });

  // Maintain a list of keywords (tags) selected by the user.  A separate
  // state holds the current text being typed into the keywords input.
  const [keywords, setKeywords] = useState([]);
  const [keywordInput, setKeywordInput] = useState("");

  // Filter the keyword suggestions based on the current input and exclude
  // already selected keywords.  This list is used to render the suggestions
  // dropdown below the keywords input.
  const filteredSuggestions = KEYWORD_SUGGESTIONS.filter((kw) =>
    kw.toLowerCase().includes(keywordInput.toLowerCase()) && !keywords.includes(kw)
  );

  // Computes the list of cities for the selected state.  If no state is
  // selected or the state is not in the dataset, returns an empty array.
  const availableCities = values.state && indiaDistricts[values.state]
    ? indiaDistricts[values.state]
    : [];

  // Called whenever an input field changes.  Handles both simple values
  // (strings) and complex types (File objects and arrays).
  const update = (field) => (e) => {
    let value;
    if (field === "domain") {
      // A single select drop‑down – assign the selected value directly.
      value = e.target.value;
    } else if (field === "resume") {
      value = e.target.files[0] || null;
    } else if (field === "keywords") {
      // The raw keywords field isn’t stored in `values` any more.  Update
      // the keywordInput state instead.  The actual tags live in the
      // `keywords` array; `keywordInput` holds what the user is typing.
      value = e.target.value;
      setKeywordInput(value);
      return;
    } else {
      value = e.target.value;
    }
    setValues((prev) => ({ ...prev, [field]: value }));
    // If changing state, clear the city selection so that stale city values
    // aren’t submitted when the state changes.
    if (field === "state") setValues((prev) => ({ ...prev, city: "" }));
  };

  /**
   * Add a keyword to the list of selected keywords.  Duplicate values
   * and empty strings are ignored.  After adding, clear the keywordInput.
   */
  const addKeyword = (kw) => {
    const trimmed = kw.trim();
    if (!trimmed) return;
    // Prevent duplicates
    if (keywords.includes(trimmed)) {
      setKeywordInput("");
      return;
    }
    setKeywords((prev) => [...prev, trimmed]);
    setKeywordInput("");
  };

  /**
   * Remove a keyword from the list of selected keywords.
   */
  const removeKeyword = (kw) => {
    setKeywords((prev) => prev.filter((k) => k !== kw));
  };

  /**
   * When pressing Enter or comma in the keyword input, add the current
   * input as a tag.  Prevent the default submission behaviour.
   */
  const handleKeywordKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === ',')) {
      e.preventDefault();
      addKeyword(keywordInput);
    }
  };


  // Handles the form submission.  Validates the inputs, uploads the
  // resume file, and then submits the registration payload to the
  // backend via the `registerUser` service.  Displays messages on
  // success or failure.
    const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    // Password match check
    if (values.password !== values.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    // Panelist validation
    if (role === "panelist") {
      if (!values.resume) return setMessage("Please upload your resume.");
      if (!values.state || !values.city) return setMessage("Please select state and city.");
      if (!values.experience) return setMessage("Please enter experience.");
      if (!values.domain) return setMessage("Please select domain.");
      if (keywords.length === 0) return setMessage("Please add at least one keyword.");
    }

    try {
      // Build FormData — this is what backend expects
      const formData = new FormData();
      
      // Split name
      const [firstName, ...lastNameParts] = values.name.trim().split(/\s+/);
      const lastName = lastNameParts.join(" ") || "Panelist";

      // Common fields
      formData.append("contactNumber", values.phone.replace(/\s/g, ""));
      formData.append("password", values.password);
      formData.append("companyName", values.companyName || "Upgrade Solutions");

      if (role === "panelist") {
        formData.append("state", values.state);
        formData.append("city", values.city);
        formData.append("experience", values.experience);
        formData.append("domain", values.domain);
        formData.append("keywords", keywords.join(","));
        formData.append("resume", values.resume); // This sends the actual file
      }

      // Direct register with FormData — NO separate upload!
      const res = await fetch("http://localhost:3000/api/auth/register", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Registration failed");
      }

      setMessage("Registration successful! Welcome aboard!");
      console.log("Success:", data);

      // Optional: redirect after 2 seconds
      setTimeout(() => {
        window.location.href = "/login";
      }, 2000);

    } catch (err) {
      setMessage("Registration failed: " + (err.message || "Server error"));
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-gradient-to-b from-white to-slate-50" style={{ fontFamily: 'Calibri, sans-serif' }}>
      {/* Left branding panel – 25% width on large screens.  This panel contains
         a light blue background with a mission statement centred in it. */}
      <div className="hidden lg:flex flex-col justify-center items-center lg:w-1/4 bg-blue-200 p-10 text-slate-900">
        <h2 className="text-2xl font-semibold text-center mb-2">
          Building the hiring solution for the next billions.
        </h2>
        <p className="text-center text-sm opacity-90 max-w-md">
          Join thousands of companies and candidates who trust our AI powered
          platform to schedule interviews effortlessly and hire better.
        </p>
      </div>
      {/* Right form panel – 75% width on large screens */}
      <div className="flex-1 flex flex-col items-center px-6 py-10 lg:p-16 lg:w-3/4">
        {/* Header */}
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            AI Interview Scheduler
          </h1>
          <p className="mt-1 text-slate-500">Create your account</p>
        </header>
        {/* Role selector */}
        <div className="w-full max-w-2xl space-y-3 mb-8">
          {roles.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRole(r.key)}
              className={`w-full rounded-2xl px-6 py-3 text-base font-semibold border transition ${
                role === r.key
                  ? "bg-slate-900 text-white shadow-md"
                  : "bg-white text-slate-900 border-slate-300 hover:bg-slate-50"
              }`}
              aria-pressed={role === r.key}
            >
              Register as {r.label}
            </button>
          ))}
        </div>
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          {/* Title per role */}
          <h2 className="mb-1 text-xl font-semibold capitalize text-slate-900">
            {role === "panelist" ? "Panelist details" : role + " details"}
          </h2>
          <p className="mb-6 text-sm text-slate-500">
            Fill the information below to create your account.
          </p>
          {/* Fields grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Name */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-slate-700">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                placeholder="John Doe"
                required
                value={values.name}
                onChange={update("name")}
                className="mt-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-300"
              />
            </div>
            {/* Email */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-slate-700">
                Email {role === "candidate" && <span className="text-rose-500">*</span>}
              </label>
              <input
                type="email"
                name="email"
                placeholder="you@example.com"
                required
                value={values.email}
                onChange={update("email")}
                className="mt-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-300"
              />
            </div>
            {/* Phone / Contact Number */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-slate-700">
                Contact Number {role !== "admin" && <span className="text-rose-500">*</span>}
              </label>
              <input
                type="tel"
                name="contactNumber"
                placeholder="e.g., +91 98765 43210"
                required={role !== "admin"}
                pattern="^[\\+0-9 ()-]{7,}$"
                value={values.phone}
                onChange={update("phone")}
                className="mt-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-300"
              />
            </div>
            {/* Company Name for panelists */}
            {role === "panelist" && (
              <div className="flex flex-col">
                <label className="text-sm font-medium text-slate-700">
                  Company Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="companyName"
                  placeholder="Enter Your Company Name"
                  value={values.companyName}
                  onChange={update("companyName")}
                  className="mt-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-300"
                />
              </div>
            )}
            {/* Password */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-slate-700">
                Password <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                name="password"
                placeholder="Enter Your Password"
                required
                value={values.password}
                onChange={update("password")}
                className="mt-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-300"
              />
            </div>
            {/* Confirm Password */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-slate-700">
                Confirm Password <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                name="confirmPassword"
                placeholder="Re‑enter Your Password"
                required
                value={values.confirmPassword}
                onChange={update("confirmPassword")}
                className="mt-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-300"
              />
            </div>
            {/* State */}
            {role === "panelist" && (
              <div className="flex flex-col">
                <label className="text-sm font-medium text-slate-700">
                  State <span className="text-rose-500">*</span>
                </label>
                <select
                  name="state"
                  required
                  value={values.state}
                  onChange={update("state")}
                  className="mt-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-300"
                >
                  <option value="">Select...</option>
                  {Object.keys(indiaDistricts).map((stateKey) => (
                    <option key={stateKey} value={stateKey}>
                      {stateKey}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {/* City */}
            {role === "panelist" && (
              <div className="flex flex-col">
                <label className="text-sm font-medium text-slate-700">
                  City <span className="text-rose-500">*</span>
                </label>
                <select
                  name="city"
                  required
                  value={values.city}
                  onChange={update("city")}
                  disabled={!values.state}
                  className="mt-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-300"
                >
                  <option value="">Select...</option>
                  {availableCities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {/* Experience */}
            {role === "panelist" && (
              <div className="flex flex-col">
                <label className="text-sm font-medium text-slate-700">
                  Experience <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  name="experience"
                  min="0"
                  placeholder="Enter Work Experience (years)"
                  value={values.experience}
                  onChange={update("experience")}
                  className="mt-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-300"
                />
              </div>
            )}
            {/* Domain select (single choice) */}
            {role === "panelist" && (
              <div className="flex flex-col">
                <label className="text-sm font-medium text-slate-700">
                  Domain <span className="text-rose-500">*</span>
                </label>
                <select
                  name="domain"
                  required
                  value={values.domain}
                  onChange={update("domain")}
                  className="mt-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-300"
                >
                  <option value="">Select…</option>
                  {DOMAIN_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <small className="text-xs text-slate-500 mt-1">
                  Choose IT or Non‑IT
                </small>
              </div>
            )}
            {/* Keywords input with tag display and suggestions */}
            {role === "panelist" && (
              <div className="flex flex-col md:col-span-2">
                <label className="text-sm font-medium text-slate-700">
                  Keywords <span className="text-rose-500">*</span>
                </label>
                {/* Tags container with input */}
                <div className="mt-1 rounded-xl border border-slate-300 bg-white px-3 py-2 flex flex-wrap items-center gap-2">
                  {keywords.map((kw) => (
                    <span key={kw} className="flex items-center bg-slate-200 text-slate-700 rounded-full px-2 py-1 text-sm">
                      {kw}
                      <button
                        type="button"
                        className="ml-1 text-xs text-slate-600 hover:text-slate-900"
                        onClick={() => removeKeyword(kw)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={handleKeywordKeyDown}
                    className="flex-1 min-w-[120px] py-1 outline-none"
                    placeholder={keywords.length === 0 ? "Enter keywords..." : ""}
                  />
                </div>
                {/* Suggestions dropdown */}
                {keywordInput && filteredSuggestions.length > 0 && (
                  <ul className="border border-slate-300 rounded-md bg-white mt-1 max-h-32 overflow-y-auto">
                    {filteredSuggestions.map((kw) => (
                      <li
                        key={kw}
                        className="px-3 py-1 hover:bg-slate-100 cursor-pointer"
                        onMouseDown={() => addKeyword(kw)}
                      >
                        {kw}
                      </li>
                    ))}
                  </ul>
                )}
                <small className="text-xs text-slate-500 mt-1">
                  Example: Java, Selenium, API Testing
                </small>
              </div>
            )}
            {/* Resume upload */}
            {role === "panelist" && (
              <div className="flex flex-col md:col-span-2">
                <label className="text-sm font-medium text-slate-700">
                  Upload Resume <span className="text-rose-500">*</span>
                </label>
                <input
                  type="file"
                  name="resume"
                  accept=".pdf,.doc,.docx"
                  onChange={update("resume")}
                  className="mt-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none cursor-pointer focus:border-slate-400 focus:ring-2 focus:ring-slate-300"
                />
                {values.resume && (
                  <p className="text-xs text-slate-500 mt-1">
                    Selected: {values.resume.name}
                  </p>
                )}
                <small className="text-xs text-slate-500 mt-1">
                  Supported file types are .pdf, .docx, .doc
                </small>
              </div>
            )}
            {/* OTP fields removed as per requirements */}
          </div>
          {/* Terms and conditions */}
          <label className="mt-4 inline-flex items-start gap-3 text-sm text-slate-700">
            <input
              type="checkbox"
              required
              className="mt-1.5 h-4 w-4 rounded border-slate-300"
            />
            <span>
              I agree to the
              <a className="underline px-1" href="#">
                Terms &amp; Conditions
              </a>
              &amp;
              <a className="underline px-1" href="#">
                Privacy Policy
              </a>
              .
            </span>
          </label>
          {/* Submit button */}
          <button
            type="submit"
            className="mt-4 w-full rounded-2xl bg-slate-900 px-6 py-3 text-base font-semibold text-white shadow-md transition hover:opacity-95 active:scale-[.99]"
          >
            {role === "panelist" ? "Sign Up" : "Create account"}
          </button>
          {message && (
            <p className="mt-4 text-center text-sm text-slate-600">{message}</p>
          )}
        </form>
        {/* Bottom links */}
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <a className="font-medium text-slate-900 underline" href="/login">
            Log in
          </a>
        </p>
        <p className="mt-2 text-center text-sm text-indigo-600">
          Want to join us as an Employer?{" "}
          <a className="font-medium underline" href="/employer-register">
            Click here to Create Account
          </a>
        </p>
      </div>
    </div>
  );
}