import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import Login from './pages/Login';
import RegisterPage from './pages/RegisterPage';
import InterviewerLogin from './pages/interviewerLogin';

function App() {
  return (
    <Router>
      <ToastContainer position="top-center" autoClose={3000} hideProgressBar={false} />
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/interviewer-login" element={<InterviewerLogin />} />
      </Routes>
    </Router>
  );
}

export default App;
