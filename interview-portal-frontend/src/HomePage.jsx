import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white p-4">
      <h1 className="text-3xl font-bold text-gray-800 mb-2">AI Interview Scheduler</h1>
      <p className="text-gray-500 mb-6">Log in to your account</p>
      <button onClick={() => navigate('/login/candidate')} className="bg-blue-900 text-white px-6 py-3 rounded-md w-64 mb-4">Log in as Candidate</button>
      <button onClick={() => navigate('/login/interviewer')} className="bg-blue-900 text-white px-6 py-3 rounded-md w-64 mb-4">Log in as Interviewer</button>
      <button onClick={() => navigate('/login/admin')} className="bg-blue-900 text-white px-6 py-3 rounded-md w-64">Log in as Admin</button>
    </div>
  );
}
