import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

export default function LoginPage() {
  const { role } = useParams(); // candidate / interviewer / admin
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
  try {
    const response = await axios.post('/api/auth/login', {
      email,
      password,
      role
    });

    const { token, user } = response.data.data;

    // Store token and user in localStorage
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));

    // Redirect based on role
    if (role === 'admin') {
      window.location.href = '/admin/dashboard';
    } else if (role === 'panelist') {
      window.location.href = '/panelist/dashboard';
    } else {
      window.location.href = '/candidate/dashboard';
    }
  } catch (error) {
    alert(
      error?.response?.data?.message ||
      'Login failed. Please check your credentials.'
    );
  }
};

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white p-4">
      <h1 className="text-3xl font-bold text-gray-800 mb-2">{role.charAt(0).toUpperCase() + role.slice(1)}</h1>
      <p className="text-gray-500 mb-6">Log in to your account</p>
      <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="Email" className="border px-4 py-2 mb-2 w-64 rounded-md" />
      <input value={password} onChange={e => setPassword(e.target.value)} type="password" placeholder="Password" className="border px-4 py-2 mb-4 w-64 rounded-md" />
      <button onClick={handleLogin} className="bg-blue-900 text-white px-6 py-2 rounded-md w-64">Log in</button>
      <a href="#" className="text-sm text-blue-700 mt-2">Forgot password?</a>
    </div>
  );
}
