import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiMail, FiLock } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import Logo from '../../assets/logo/logo.png';
import axiosClient from '../axioClient';
import { GoogleLogin } from '@react-oauth/google';

function SignIn() {
    const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate(location.state?.from?.pathname || '/', { replace: true });
    }
  }, [user, navigate, location]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    
    // Username is required (can be used for both admin and user)
    if (!formData.username) newErrors.username = 'Username or Email is required';
    
    // Password validation
    if (!formData.password) newErrors.password = 'Password is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!validateForm()) return;

    setIsLoading(true);
    try {
      // Check if input looks like username (no @ sign) or email (has @ sign)
      const isEmail = formData.username.includes('@');
      
      if (isEmail) {
        // Try user email login
        const userResponse = await fetch(`${axiosClient.defaults.baseURL}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: formData.username,
            password: formData.password
          })
        });

        const result = await userResponse.json();

        if (!userResponse.ok) throw new Error(result.error || 'Login failed');
        if (!result.data || !result.data.token || !result.data.user)
          throw new Error('Invalid response format from server');

        localStorage.setItem('token', result.data.token);
        login({ token: result.data.token, user: result.data.user });
        
        // Navigate based on role
        if (result.data.user.role === 'admin') {
          navigate('/admin/dashboard-new', { replace: true });
        } else {
          navigate(location.state?.from?.pathname || '/', { replace: true });
        }
      } else {
        // Try admin username login
        const adminResponse = await fetch(`${axiosClient.defaults.baseURL}/api/auth/admin/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: formData.username,
            password: formData.password
          })
        });

        if (adminResponse.ok) {
          const result = await adminResponse.json();
          if (result.data && result.data.token && result.data.admin) {
            localStorage.setItem('token', result.data.token);
            login({ 
              token: result.data.token, 
              user: { ...result.data.admin, role: 'admin' }
            });
            navigate('/admin/dashboard-new', { replace: true });
            return;
          }
        }

        throw new Error('Invalid username or password');
      }

    } catch (err) {
      console.error('Login error:', err);
      setSubmitError(
        err.message.includes('Invalid')
          ? err.message
          : 'Login failed. Please check your credentials.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Updated Google login
  const loginWithGoogle = async (credentialResponse) => {
    try {
      const res = await axiosClient.post('/api/auth/google', { token: credentialResponse.credential });
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        login({ token: res.data.token, user: res.data.user });
        navigate('/');
      } else {
        setSubmitError(res.data.message || 'Google login failed');
      }
    } catch (err) {
      console.error('Google login error:', err);
      setSubmitError('Google login failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-4 px-4 sm:py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <img className="mx-auto h-10 sm:h-16 w-auto" src={Logo} alt="Company Logo" />
        <h2 className="mt-4 sm:mt-6 text-center text-2xl sm:text-3xl font-extrabold text-gray-900">
          Sign in to your account
        </h2>
      </div>

      <div className="mt-6 sm:mt-8 mx-auto w-full max-w-md">
        <div className="bg-white py-6 sm:py-8 px-4 shadow rounded-lg sm:px-10">
          {submitError && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md text-sm">
              {submitError}
            </div>
          )}

          <form className="space-y-4 sm:space-y-6" onSubmit={handleSubmit}>
            {/* Username/Email input */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700">Username or Email</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiMail className="h-4 sm:h-5 w-4 sm:w-5 text-gray-400" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter admin username or user email"
                  value={formData.username}
                  onChange={handleChange}
                  className={`block w-full pl-10 pr-3 py-2.5 sm:py-2 text-base sm:text-sm border ${errors.username ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500`}
                />
              </div>
              {errors.username && <p className="mt-1 text-sm text-red-600">{errors.username}</p>}
            </div>

            {/* Password input */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">Password</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiLock className="h-4 sm:h-5 w-4 sm:w-5 text-gray-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`block w-full pl-10 pr-3 py-2.5 sm:py-2 text-base sm:text-sm border ${errors.password ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500`}
                />
              </div>
              {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
            </div>

            {/* Remember me / Forgot password */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">Remember me</label>
              </div>
              <div className="text-sm">
                <Link to="/forgot-password" className="font-medium text-purple-600 hover:text-purple-500">Forgot your password?</Link>
              </div>
            </div>

            {/* Submit button */}
            <div>
              <button
                type="submit"
                disabled={isLoading}
                className={`w-full flex justify-center py-2.5 sm:py-2 px-4 border border-transparent rounded-md shadow-sm text-base sm:text-sm font-medium text-white ${isLoading ? 'bg-purple-400' : 'bg-purple-600 hover:bg-purple-700'} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500`}
              >
                {isLoading ? 'Signing in...' : 'Sign in'}
              </button>
            </div>
          </form>

          {/* Google Login & Signup */}
          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or continue with</span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3">
              <GoogleLogin
                onSuccess={loginWithGoogle}
                onError={() => setSubmitError('Google login failed. Please try again.')}
              />

              <div>
                <Link
                  to="/signup"
                  className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Create new account
                </Link>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default SignIn;
