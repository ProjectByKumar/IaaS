import { useState } from 'react';
import axios from 'axios';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('candidate'); // default role
  const [error, setError] = useState('');

 const handleLogin = async (e) => {
  e.preventDefault();
  setError('');
  try {
    const res = await axios.post('http://localhost:3000/api/auth/login', {
      email,
      password,
      role,
    });
    const { token, user } = res.data.data;

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));

    // Redirect based on role
    if (user.role === 'admin') window.location.href = '/admin-dashboard';
    else if (user.role === 'panelist') window.location.href = '/panel-dashboard';
    else if (user.role === 'candidate') window.location.href = '/candidate-dashboard';
  } catch (err) {
    setError(err.response?.data?.message || 'Login failed');
  }
};


  return (
    <form onSubmit={handleLogin}>
      <h2>Login</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required />
      <select value={role} onChange={(e) => setRole(e.target.value)}>
        <option value="candidate">Candidate</option>
        <option value="panelist">Panelist</option>
        <option value="admin">Admin</option>
      </select>
      <button type="submit">Login</button>
    </form>
  );
}
