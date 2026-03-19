// interview-portal-frontend/src/services/auth.js

import axios from "axios";

const API_BASE = "http://localhost:3000/api/auth";  // Make sure this is correct (your backend runs on 3000? or 5000?)

// THIS IS THE CORRECT ONE FOR PANELIST REGISTRATION WITH RESUME
export const registerPanelist = async (formData) => {
  try {
    const res = await axios.post(`${API_BASE}/register`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",  // CRITICAL — let browser set the boundary
      },
    });
    return res.data;
  } catch (err) {
    console.error("Registration error:", err.response?.data);
    throw err.response?.data?.message || err.message || "Registration failed";
  }
};

// Keep the old one if you use it for admin/candidate
export const registerUser = async ({ email, password, role, firstName, lastName }) => {
  try {
    const res = await axios.post(`${API_BASE}/register`, {
      email,
      password,
      role,
      firstName,
      lastName,
    });
    return res.data;
  } catch (err) {
    throw err.response?.data?.message || "Registration failed";
  }
};

// Optional: login function
export const loginUser = async ({ email, password }) => {
  try {
    const res = await axios.post(`${API_BASE}/login`, { email, password });
    return res.data;
  } catch (err) {
    throw err.response?.data?.message || "Login failed";
  }
};