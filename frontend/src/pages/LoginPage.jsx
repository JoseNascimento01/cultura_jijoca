import React, { useRef, useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import McIcon from '../components/McIcon';
import ThemeLogo from '../components/ThemeLogo';
import { INITIAL_CONFIG, getAuthUser, loginUser, registerUser } from '../services/api';

function resizePreviewImage(file, maxW, maxH) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const areas = INITIAL_CONFIG.taxonomies?.area?.terms || [
    'Música',
    'Dança',
    'Artes Visuais',
    'Artesanato',
    'Teatro',
    'Literatura',
    'Cultura Popular',
    'Audiovisual',
  ];

  const currentUser = getAuthUser();
  const isAdminProfile = ['admin', 'gestor', 'avaliador'].includes(currentUser?.role);
  const redirectTo =
    location.state?.from?.pathname || (isAdminProfile ? '/painel/admin' : '/painel');

  if (currentUser?.isLoggedIn) {
    return <Navigate to={redirectTo} replace />;
  }

  const [mode, setMode] = useState('login');
  const [accountType, setAccountType] = useState('visitor'); // 'visitor' | 'agent'
  const [agentStep, setAgentStep] = useState(1); // 1 | 2
  const [agentKind, setAgentKind] = useState('individual'); // 'individual' | 'collective'

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [area, setArea] = useState(areas[0] || 'Cultura Popular');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [error, setError] = useState('');

  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);

  const handleImagePick = async (e, setter, maxW, maxH) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizePreviewImage(file, maxW, maxH);
      setter(dataUrl);
    } catch (_) {
      // ignore invalid image
    }
    e.target.value = '';
  };

  const handleNextAgentStep = (e) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Informe um e-mail válido para continuar.');
      return;
    }
    if (!password || password.length < 4) {
      setError('A senha deve ter pelo menos 4 caracteres.');
      return;
    }
    setAgentStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'login') {
        const session = await loginUser({ email, password });
        const hasAdminAccess = ['admin', 'gestor', 'avaliador'].includes(session?.role);
        const targetPath = location.state?.from?.pathname
          ? location.state.from.pathname
          : hasAdminAccess
            ? '/painel/admin'
            : '/painel';
        navigate(targetPath, { replace: true });
        return;
      }

      if (accountType === 'visitor') {
        registerUser({ name, email, password, accountType: 'visitor' });
        navigate(redirectTo, { replace: true });
        return;
      }

      // Agente Cultural - Etapa 2
      if (!name.trim()) {
        setError(
          agentKind === 'collective'
            ? 'Informe o nome do grupo ou coletivo.'
            : 'Informe o nome de exibição do agente.'
        );
        return;
      }

      registerUser({
        name,
        email,
        password,
        accountType: 'agent',
        agentKind,
        area,
        bio: bio.trim(),
        avatarUrl,
        coverUrl,
      });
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

        {mode === 'login' && (
          <form className="login-form" onSubmit={handleSubmit}>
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
              <span>Entrar</span>
            </button>
          </form>
        )}

        {mode === 'register' && (
          <div className="login-register-wrap">
            {/* Seletor de Tipo de Conta */}
            <div className="login-account-types" role="radiogroup" aria-label="Tipo de conta">
              <button
                type="button"
                role="radio"
                aria-checked={accountType === 'visitor'}
                className={`login-account-type ${accountType === 'visitor' ? 'is-selected' : ''}`}
                onClick={() => {
                  setAccountType('visitor');
                  setError('');
                }}
              >
                <strong>Visitante</strong>
                <span>Para avaliar e interagir no mapa</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={accountType === 'agent'}
                className={`login-account-type ${accountType === 'agent' ? 'is-selected' : ''}`}
                onClick={() => {
                  setAccountType('agent');
                  setAgentStep(1);
                  setError('');
                }}
              >
                <strong>Agente Cultural</strong>
                <span>Para divulgar trabalho, espaços e eventos</span>
              </button>
            </div>

            {/* Fluxo Visitante */}
            {accountType === 'visitor' && (
              <form className="login-form" onSubmit={handleSubmit}>
                <div className="login-form__field">
                  <label htmlFor="reg-visitor-name">Nome completo</label>
                  <input
                    id="reg-visitor-name"
                    type="text"
                    required
                    placeholder="Ex.: Maria Silva"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="login-form__field">
                  <label htmlFor="reg-visitor-email">E-mail</label>
                  <input
                    id="reg-visitor-email"
                    type="email"
                    required
                    placeholder="seuemail@exemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="login-form__field">
                  <label htmlFor="reg-visitor-password">Senha</label>
                  <input
                    id="reg-visitor-password"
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
                  <span>Cadastrar e Acessar</span>
                </button>
              </form>
            )}

            {/* Fluxo Agente Cultural - 2 Etapas */}
            {accountType === 'agent' && (
              <>
                <div className="login-step-indicator">
                  <span>Etapa {agentStep} de 2</span>
                  <span>{agentStep === 1 ? 'Acesso' : 'Perfil Cultural'}</span>
                </div>

                {agentStep === 1 ? (
                  <form className="login-form" onSubmit={handleNextAgentStep}>
                    <div className="login-form__field">
                      <label htmlFor="reg-agent-email">E-mail</label>
                      <input
                        id="reg-agent-email"
                        type="email"
                        required
                        placeholder="seuemail@exemplo.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>

                    <div className="login-form__field">
                      <label htmlFor="reg-agent-password">Senha</label>
                      <input
                        id="reg-agent-password"
                        type="password"
                        required
                        minLength={4}
                        placeholder="Mínimo 4 caracteres"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>

                    <button type="submit" className="button button--primary button--lg login-form__submit">
                      <span>Continuar →</span>
                    </button>
                  </form>
                ) : (
                  <form className="login-form" onSubmit={handleSubmit}>
                    <div className="login-form__field">
                      <label>Tipo de agente</label>
                      <div className="login-kind-toggle" role="radiogroup" aria-label="Tipo de agente">
                        <button
                          type="button"
                          role="radio"
                          aria-checked={agentKind === 'individual'}
                          className={`login-kind-btn ${agentKind === 'individual' ? 'is-active' : ''}`}
                          onClick={() => setAgentKind('individual')}
                        >
                          Individual
                        </button>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={agentKind === 'collective'}
                          className={`login-kind-btn ${agentKind === 'collective' ? 'is-active' : ''}`}
                          onClick={() => setAgentKind('collective')}
                        >
                          Coletivo
                        </button>
                      </div>
                      {agentKind === 'collective' && (
                        <p className="login-form__hint">
                          Grupos informais também podem ser cadastrados — não é necessário possuir CNPJ.
                        </p>
                      )}
                    </div>

                    <div className="login-form__field">
                      <label htmlFor="reg-agent-name">
                        {agentKind === 'collective' ? 'Nome do grupo' : 'Nome de exibição'}
                      </label>
                      <input
                        id="reg-agent-name"
                        type="text"
                        required
                        placeholder={
                          agentKind === 'collective'
                            ? 'Nome do coletivo ou associação'
                            : 'Nome artístico ou cultural'
                        }
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>

                    <div className="login-form__field">
                      <label htmlFor="reg-agent-area">Área de atuação</label>
                      <select
                        id="reg-agent-area"
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                      >
                        {areas.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="login-form__field">
                      <label htmlFor="reg-agent-bio">Descrição curta</label>
                      <textarea
                        id="reg-agent-bio"
                        rows={3}
                        placeholder={
                          agentKind === 'collective'
                            ? 'Apresentação do grupo'
                            : 'Apresentação resumida do agente'
                        }
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                      />
                    </div>

                    <div className="login-form__field">
                      <label>Imagens (Opcional)</label>
                      <div className="login-uploads-row">
                        <input
                          ref={avatarInputRef}
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => handleImagePick(e, setAvatarUrl, 260, 260)}
                        />
                        <input
                          ref={coverInputRef}
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => handleImagePick(e, setCoverUrl, 1200, 400)}
                        />

                        <button
                          type="button"
                          className="login-upload-box"
                          onClick={() => avatarInputRef.current?.click()}
                        >
                          {avatarUrl ? (
                            <img src={avatarUrl} alt="Prévia perfil" className="login-upload-box__avatar" />
                          ) : (
                            <span className="login-upload-box__placeholder login-upload-box__placeholder--circle">
                              <McIcon name="camera" size={16} />
                            </span>
                          )}
                          <span className="login-upload-box__label">Imagem de perfil</span>
                          {agentKind === 'collective' && (
                            <span className="login-upload-box__hint">Identificação visual</span>
                          )}
                        </button>

                        <button
                          type="button"
                          className="login-upload-box"
                          onClick={() => coverInputRef.current?.click()}
                        >
                          {coverUrl ? (
                            <img src={coverUrl} alt="Prévia capa" className="login-upload-box__cover" />
                          ) : (
                            <span className="login-upload-box__placeholder">
                              <McIcon name="camera" size={16} />
                            </span>
                          )}
                          <span className="login-upload-box__label">Imagem de capa</span>
                        </button>
                      </div>
                    </div>

                    <div className="login-step-actions">
                      <button
                        type="button"
                        className="button login-step-actions__back"
                        onClick={() => {
                          setAgentStep(1);
                          setError('');
                        }}
                      >
                        Voltar
                      </button>
                      <button type="submit" className="button button--primary login-step-actions__finish">
                        Finalizar Cadastro
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
