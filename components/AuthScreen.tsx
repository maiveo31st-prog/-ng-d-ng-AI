import React, { useState, useEffect } from 'react';
import { getRememberedUser } from '../services/authService';
import UserIcon from './icons/UserIcon';
import LockIcon from './icons/LockIcon';

interface AuthScreenProps {
  onLogin: (username: string, pass: string, rememberMe: boolean) => boolean;
  onRegister: (username: string, pass: string) => boolean;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin, onRegister }) => {
  const [isLoginView, setIsLoginView] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const remembered = getRememberedUser();
    if (remembered) {
        setUsername(remembered.username);
        setPassword(remembered.password);
        setRememberMe(true);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username || !password) {
      setError('Vui lòng nhập tên đăng nhập và mật khẩu.');
      return;
    }

    let success = false;
    if (isLoginView) {
      success = onLogin(username, password, rememberMe);
      if (!success) {
        setError('Tên đăng nhập hoặc mật khẩu không chính xác.');
      }
    } else {
      if (username.length < 3) {
        setError('Tên đăng nhập phải có ít nhất 3 ký tự.');
        return;
      }
      success = onRegister(username, password);
      if (!success) {
        setError('Tên đăng nhập này đã được sử dụng. Vui lòng chọn tên khác.');
      }
    }
  };

  const toggleView = () => {
    setIsLoginView(!isLoginView);
    setError('');
    setUsername('');
    setPassword('');
    setRememberMe(false);
  };

  return (
    <div className="p-6 md:p-10 flex flex-col items-center justify-center h-full">
      <div className="w-full max-w-sm">
        <h2 className="text-3xl font-bold text-center text-gray-800 mb-4">
          {isLoginView ? 'Chào mừng trở lại!' : 'Tạo tài khoản'}
        </h2>
        <p className="text-center text-gray-600 mb-8">
          {isLoginView ? 'Đăng nhập để tiếp tục bài học của bạn.' : 'Lưu lại tiến trình học tập của bạn.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="relative">
            <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Tên đăng nhập"
              className="w-full p-4 pl-12 bg-white/80 border border-rose-200 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition duration-200"
              required
            />
          </div>
          <div className="relative">
            <LockIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu"
              className="w-full p-4 pl-12 bg-white/80 border border-rose-200 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition duration-200"
              required
            />
          </div>

          {isLoginView && (
            <div className="flex items-center">
                <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 text-pink-600 focus:ring-pink-500 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
                    Nhớ mật khẩu
                </label>
            </div>
          )}
          
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <button
            type="submit"
            className="w-full py-4 px-6 bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300"
          >
            {isLoginView ? 'Đăng nhập' : 'Đăng ký'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 mt-8">
          {isLoginView ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}
          <button onClick={toggleView} className="font-semibold text-pink-600 hover:underline ml-1">
            {isLoginView ? 'Đăng ký ngay' : 'Đăng nhập'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default AuthScreen;