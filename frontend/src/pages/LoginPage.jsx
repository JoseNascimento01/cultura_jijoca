import React, { useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import McIcon from '../components/McIcon';
import ThemeLogo from '../components/ThemeLogo';
import { getAuthUser, loginUser, registerUser } from '../services/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/painel';

  const currentUser = getAuthUser();
  if (currentUser?.isLoggedIn) {
    return <Navigate to={redirectTo} replace />;
  }

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'login') {
        loginUser({ email, password });
      } else {
        registerUser({ name, email, password });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Não foi possível concluir o acesso.');
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__header">
          <ThemeLogo to="/" />
          <h1 className="login-card__title">
            {mode === 'login' ? 'Entrar no Painel de Controle' : 'Criar Conta Cultural'}
          </h1>
          <p className="login-card__subtitle">
            Acesse com sua conta para cadastrar e gerenciar oportunidades, agentes, eventos, espaços
            e projetos em Jijoca de Jericoacoara.
          </p>
        </div>

        <div className="login-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`login-tabs__btn ${mode === 'login' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`login-tabs__btn ${mode === 'register' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Criar Conta
          </button>
        </div>

        {error && (
          <div className="login-error" role="alert">
            {error}
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="login-form__field">
              <label htmlFor="login-name">Nome completo ou coletivo</label>
              <input
                id="login-name"
                type="text"
                required
                placeholder="Ex.: Maria Silva ou Coletivo Jeri"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="login-form__field">
            <label htmlFor="login-email">E-mail</label>
            <input
              id="login-email"
              type="email"
              required
              placeholder="seuemail@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="login-form__field">
            <label htmlFor="login-password">Senha</label>
            <input
              id="login-password"
              type="password"
              required
              minLength={4}
              placeholder="Digite sua senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="button button--primary button--lg login-form__submit">
            <McIcon name="user-plus" size={18} />
            <span>{mode === 'login' ? 'Entrar' : 'Cadastrar e Acessar'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
