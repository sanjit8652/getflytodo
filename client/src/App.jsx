import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import { Overview, TaskPage } from './pages/TaskViews';
import Profile from './pages/Profile';
import './styles.css';
function AppRoutes(){return <Routes><Route path="/" element={<Navigate to="/app" replace/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/signup" element={<AuthPage mode="signup"/>}/><Route element={<ProtectedRoute/>}><Route path="/app" element={<Dashboard/>}><Route index element={<Overview/>}/><Route path="pending" element={<TaskPage kind="pending"/>}/><Route path="completed" element={<TaskPage kind="completed"/>}/><Route path="overdue" element={<TaskPage kind="overdue"/>}/><Route path="upcoming" element={<TaskPage kind="upcoming"/>}/><Route path="profile" element={<Profile/>}/></Route></Route><Route path="*" element={<Navigate to="/app" replace/>}/></Routes>}
export default function App(){return <BrowserRouter><AuthProvider><AppRoutes/></AuthProvider></BrowserRouter>}
