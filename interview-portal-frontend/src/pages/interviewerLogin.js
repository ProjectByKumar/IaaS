import React, { useState } from 'react';
import { toast } from 'react-toastify';  // ensure react-toastify is installed

export default function InterviewerLogin() {
  // State for form fields and loading indicator
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Handler for form submission
  const handleLogin = (e) => {
    e.preventDefault();
    if (!email || !password) {
      // Show error toast if fields are empty
      toast.error('Please enter both email and password.');
      return;
    }
    // Simulate login process with loading feedback
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      // For now, just show a success toast (placeholder for real auth logic)
      toast.success('Login successful!');
      // TODO: integrate real authentication and navigation on success
    }, 1500);
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      {/* Left Section: Branding / Illustration */}
      <div className="hidden md:flex w-1/2 flex-col justify-center items-center bg-gray-100 p-8">
        <h1 className="text-4xl font-bold text-black mb-4">AI Interview Scheduler</h1>
        <p className="text-lg text-gray-700 text-center px-6">
          Streamline your hiring process with AI-driven interview scheduling.
        </p>
      </div>

      {/* Right Section: Login Form */}
      <div className="flex flex-col justify-center items-center w-full md:w-1/2 p-8">
        {/* Brand logo text for mobile (hidden on desktop) */}
        <h1 className="text-2xl font-bold text-black mb-6 md:hidden">AI Interview Scheduler</h1>
        <div className="w-full max-w-md">  {/* Container to constrain form width */}
          <h2 className="text-2xl font-semibold mb-6">Interviewer Login</h2>
          <form onSubmit={handleLogin}>
            {/* Email Input */}
            <input 
              type="email" 
              placeholder="Email ID" 
              className="w-full mb-4 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required 
            />

            {/* Password Input with visibility toggle */}
            <div className="relative w-full mb-4">
              <input 
                type={showPassword ? 'text' : 'password'} 
                placeholder="Password" 
                className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)} 
                className="absolute inset-y-0 right-3 flex items-center text-gray-600"
                tabIndex={-1}  /* remove button from tab order if desired */
              >
                {/* Eye icon SVG for show/hide password (uses Heroicons outline paths) */}
                {showPassword ? (
                  /* Eye-slash icon (password visible) */
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" 
                       strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" 
                          d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" 
                    />
                  </svg>
                ) : (
                  /* Eye icon (password hidden) */
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" 
                       strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" 
                          d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" 
                    />
                    <path strokeLinecap="round" strokeLinejoin="round" 
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" 
                    />
                  </svg>
                )}
              </button>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between mb-6">
              <label className="flex items-center text-sm text-gray-700">
                <input type="checkbox" className="mr-2" /> Remember Me
              </label>
              <a href="#!" className="text-sm text-blue-600 hover:underline">
                Forgot Password?
              </a>
            </div>

            {/* Login (Submit) Button */}
            <button 
              type="submit" 
              className="w-full flex items-center justify-center bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? (
                <>
                  {/* Loading spinner */}
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></div>
                  Logging in...
                </>
              ) : (
                "Login"
              )}
            </button>

            {/* OR LOGIN WITH divider */}
            <div className="flex items-center my-6">
              <hr className="flex-grow border-gray-300" />
              <span className="px-2 text-sm text-gray-500">OR LOGIN WITH</span>
              <hr className="flex-grow border-gray-300" />
            </div>

            {/* Login with OTP (placeholder button) */}
            <button 
              type="button" 
              className="w-full border border-gray-400 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-100"
              onClick={() => toast.info('OTP login is not set up yet.')}
            >
              Login with OTP
            </button>

            {/* Sign-up and Employer login links */}
            <p className="text-sm text-center mt-6 text-gray-700">
              Don’t have an account? <a href="#!" className="text-blue-600 hover:underline">Sign Up</a>
            </p>
            <p className="text-sm text-center mt-2 text-gray-700">
              Are you an Employer? <a href="#!" className="text-blue-600 hover:underline">Click Here to Login</a>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
