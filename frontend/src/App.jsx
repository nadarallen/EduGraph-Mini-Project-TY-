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
import AdminDashboard from './pages/AdminDashboard';
import ReportsDashboard from './pages/ReportsDashboard';
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/create-account" element={<CreateAccount />} />

        {/* ===== Student Routes ===== */}
        <Route path="/dashboard" element={
          <ProtectedRoute allowedRoles={['student']}>
            <Dashboard />
          </ProtectedRoute>
        } />
        <Route path="/quiz" element={
          <ProtectedRoute allowedRoles={['student']}>
            <Quiz />
          </ProtectedRoute>
        } />
        <Route path="/result" element={
          <ProtectedRoute allowedRoles={['student']}>
            <Result />
          </ProtectedRoute>
        } />
        <Route path="/expand" element={
          <ProtectedRoute allowedRoles={['student', 'faculty']}>
            <Expand />
          </ProtectedRoute>
        } />
        <Route path="/descriptive-test" element={
          <ProtectedRoute allowedRoles={['student']}>
            <DescriptiveTest />
          </ProtectedRoute>
        } />
        <Route path="/coding-test" element={
          <ProtectedRoute allowedRoles={['student']}>
            <CodingTest />
          </ProtectedRoute>
        } />
        <Route path="/analytics" element={
          <ProtectedRoute allowedRoles={['student']}>
            <Analytics />
          </ProtectedRoute>
        } />
        <Route path="/prerequisites" element={
          <ProtectedRoute allowedRoles={['student']}>
            <PrerequisiteRoadmap />
          </ProtectedRoute>
        } />
        <Route path="/scores" element={
          <ProtectedRoute allowedRoles={['student']}>
            <Scores />
          </ProtectedRoute>
        } />
        <Route path="/my-tests" element={
          <ProtectedRoute allowedRoles={['student']}>
            <MyTests />
          </ProtectedRoute>
        } />

        {/* ===== Faculty Routes ===== */}
        <Route path="/faculty/dashboard" element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyDashboard />
          </ProtectedRoute>
        } />
        <Route path="/faculty/reports/:testId" element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <ReportsDashboard />
          </ProtectedRoute>
        } />

        {/* ===== Admin Routes ===== */}
        <Route path="/admin" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}

export default App;
