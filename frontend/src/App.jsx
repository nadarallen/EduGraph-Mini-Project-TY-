import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import FacultyDashboard from './pages/FacultyDashboard';
import Quiz from './pages/Quiz';
import Result from './pages/Result';
import Expand from './pages/Expand';
import CreateAccount from './pages/CreateAccount';
import DescriptiveTest from './pages/DescriptiveTest';
import CodingTest from './pages/CodingTest';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Analytics from './pages/Analytics';
import PrerequisiteRoadmap from './pages/PrerequisiteRoadmap';
import Scores from './pages/Scores';
import MyTests from './pages/MyTests';
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/create-account" element={<CreateAccount />} />

        {/* Protected Routes */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
        <Route path="/faculty/dashboard" element={
          <ProtectedRoute>
            <FacultyDashboard />
          </ProtectedRoute>
        } />
        <Route path="/quiz" element={
          <ProtectedRoute>
            <Quiz />
          </ProtectedRoute>
        } />
        <Route path="/result" element={
          <ProtectedRoute>
            <Result />
          </ProtectedRoute>
        } />
        <Route path="/expand" element={
          <ProtectedRoute>
            <Expand />
          </ProtectedRoute>
        } />
        <Route path="/descriptive-test" element={
          <ProtectedRoute>
            <DescriptiveTest />
          </ProtectedRoute>
        } />
        <Route path="/coding-test" element={
          <ProtectedRoute>
            <CodingTest />
          </ProtectedRoute>
        } />
        <Route path="/analytics" element={
          <ProtectedRoute>
            <Analytics />
          </ProtectedRoute>
        } />
        <Route path="/prerequisites" element={
          <ProtectedRoute>
            <PrerequisiteRoadmap />
          </ProtectedRoute>
        } />
        <Route path="/scores" element={
          <ProtectedRoute>
            <Scores />
          </ProtectedRoute>
        } />
        <Route path="/my-tests" element={
          <ProtectedRoute>
            <MyTests />
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}

export default App;
