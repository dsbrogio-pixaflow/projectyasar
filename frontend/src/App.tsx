import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ApiError,
  getCurrentUser,
  login,
  logout,
  register,
} from './services/auth'
import type { User } from './services/auth'
import CustomersPage from './CustomersPage'
import ProductsPage from './ProductsPage'
import InventoryPage from './InventoryPage'
import SalesPage from './SalesPage'
import DeliveriesPage from './DeliveriesPage'
import FinancePage from './FinancePage'
import DashboardPage from './DashboardPage'
import CalendarPage from './CalendarPage'
import AdminUsersPage from './AdminUsersPage'
import type { AdminUser } from './services/adminUsers'
import './App.css'

type AuthMode = 'login' | 'register'
type BusinessModule =
  | 'customers'
  | 'products'
  | 'inventory'
  | 'sales'
  | 'deliveries'
  | 'finance'
  | 'dashboard'
  | 'calendar'
  | 'admin-users'
  | null
type Notice = { kind: 'error' | 'success'; message: string }

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'E-mail ou senha inválidos.'
    if (error.status === 409) return 'Já existe uma conta com este e-mail.'
    if (error.status === 422) {
      return 'Revise os dados. A senha deve ter ao menos 6 caracteres e começar com uma letra maiúscula.'
    }
    if (error.status === 429) {
      const wait = error.retryAfterSeconds
      return wait
        ? `Muitas tentativas. Aguarde ${wait} ${wait === 1 ? 'segundo' : 'segundos'} e tente novamente.`
        : 'Muitas tentativas. Aguarde um pouco e tente novamente.'
    }
    if (error.status >= 500) {
      return 'O serviço de autenticação está indisponível. Tente novamente mais tarde.'
    }
    return error.message
  }

  if (error instanceof TypeError) {
    return 'Não foi possível conectar à API. Verifique se o backend está em execução.'
  }
  return 'Não foi possível concluir a solicitação. Tente novamente.'
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [activeModule, setActiveModule] = useState<BusinessModule>(null)
  const [mode, setMode] = useState<AuthMode>('login')
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(() => {
    let isMounted = true

    getCurrentUser()
      .then((currentUser) => {
        if (isMounted) setUser(currentUser)
      })
      .catch((error: unknown) => {
        if (isMounted && !(error instanceof ApiError && error.status === 401)) {
          setNotice({ kind: 'error', message: getErrorMessage(error) })
        }
      })
      .finally(() => {
        if (isMounted) setIsCheckingSession(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setNotice(null)

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')

    try {
      if (mode === 'register') {
        await register({
          full_name: String(formData.get('full_name') ?? '').trim(),
          email,
          password,
        })
        setMode('login')
        setNotice({
          kind: 'success',
          message: 'Cadastro concluído. Entre com seu e-mail e sua senha.',
        })
      } else {
        const authenticatedUser = await login({ email, password })
        setUser(authenticatedUser)
      }
    } catch (error: unknown) {
      setNotice({ kind: 'error', message: getErrorMessage(error) })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleLogout() {
    setIsSubmitting(true)
    setNotice(null)
    try {
      await logout()
      setUser(null)
      setActiveModule(null)
      setMode('login')
      setNotice({ kind: 'success', message: 'Você saiu da sua conta.' })
    } catch (error: unknown) {
      setNotice({ kind: 'error', message: getErrorMessage(error) })
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleAdminUserUpdated(updatedUser: AdminUser, accessChanged: boolean) {
    if (user?.id !== updatedUser.id) return
    if (accessChanged) {
      setUser(null)
      setActiveModule(null)
      setMode('login')
      setNotice({
        kind: 'success',
        message: 'Seu perfil ou status foi alterado. Entre novamente para continuar.',
      })
      return
    }
    setUser(updatedUser)
  }

  function handleAdminUserDeleted() {
    setUser(null)
    setActiveModule(null)
    setMode('login')
    setNotice({
      kind: 'success',
      message: 'Sua conta foi excluída. Entre com outra conta, se disponível.',
    })
  }

  return (
    <div className={`page-shell${user ? ' page-shell-authenticated' : ''}`}>
      <header className="topbar">
        <a className="brand" href="/" aria-label="Yasar, página inicial">
          <span className="brand-mark" aria-hidden="true">Y</span>
          <span>yasar</span>
        </a>
        <span className="topbar-caption">Gestão simples, feita para você</span>
      </header>

      <main className={user ? 'workspace-layout' : 'auth-layout'}>
        {!user && (
          <div className="intro-panel">
            <p className="eyebrow">GESTÃO DO SEU NEGÓCIO</p>
            <h1>Mais clareza para cuidar do que você construiu.</h1>
            <p className="intro-copy">
              Clientes, produtos, vendas e entregas em um só lugar. Entre para continuar
              organizando o seu dia.
            </p>
            <ul className="feature-list" aria-label="Recursos do sistema">
              <li><span aria-hidden="true">01</span> Clientes e aniversários</li>
              <li><span aria-hidden="true">02</span> Produtos e estoque</li>
              <li><span aria-hidden="true">03</span> Vendas, entregas e financeiro</li>
              <li><span aria-hidden="true">04</span> Painel de indicadores</li>
              <li><span aria-hidden="true">05</span> Calendário e aniversários</li>
            </ul>
            <div className="decorative-orbit" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}

        <section
          className={user ? 'workspace-sidebar' : 'auth-card'}
          aria-labelledby="auth-heading"
        >
          {isCheckingSession ? (
            <div className="session-loading" role="status">
              Verificando sua sessão…
            </div>
          ) : user ? (
            <div className="account-panel">
              <span className="eyebrow">SESSÃO AUTENTICADA</span>
              <h2 id="auth-heading">Olá, {user.full_name.split(' ')[0]}.</h2>
              <p className="account-email">{user.email}</p>
              <span className="role-badge">
                {user.role === 'admin' ? 'Administrador' : 'Usuário'}
              </span>
              <p className="account-note">
                Sua conta está conectada. Gerencie clientes, produtos, estoque,
                vendas, entregas, financeiro, calendário e indicadores do seu negócio.
              </p>
              <nav className="account-actions" aria-label="Menu principal">
                <button
                  className="secondary-button"
                  type="button"
                  aria-current={activeModule === 'dashboard' ? 'page' : undefined}
                  onClick={() => setActiveModule('dashboard')}
                >
                  Ver painel
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  aria-current={activeModule === 'customers' ? 'page' : undefined}
                  onClick={() => setActiveModule('customers')}
                >
                  Gerenciar clientes
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  aria-current={activeModule === 'products' ? 'page' : undefined}
                  onClick={() => setActiveModule('products')}
                >
                  Gerenciar produtos
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  aria-current={activeModule === 'inventory' ? 'page' : undefined}
                  onClick={() => setActiveModule('inventory')}
                >
                  Gerenciar estoque
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  aria-current={activeModule === 'sales' ? 'page' : undefined}
                  onClick={() => setActiveModule('sales')}
                >
                  Gerenciar vendas
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  aria-current={activeModule === 'deliveries' ? 'page' : undefined}
                  onClick={() => setActiveModule('deliveries')}
                >
                  Gerenciar entregas
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  aria-current={activeModule === 'finance' ? 'page' : undefined}
                  onClick={() => setActiveModule('finance')}
                >
                  Gerenciar financeiro
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  aria-current={activeModule === 'calendar' ? 'page' : undefined}
                  onClick={() => setActiveModule('calendar')}
                >
                  Abrir calendário
                </button>
                {user.role === 'admin' && (
                  <button
                    className="secondary-button"
                    type="button"
                    aria-current={activeModule === 'admin-users' ? 'page' : undefined}
                    onClick={() => setActiveModule('admin-users')}
                  >
                    Administrar usuários
                  </button>
                )}
              </nav>
              <button
                className="secondary-button logout-button"
                type="button"
                onClick={handleLogout}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saindo…' : 'Sair da conta'}
              </button>
            </div>
          ) : (
            <>
              <div className="auth-heading">
                <span className="eyebrow">BEM-VINDO(A)</span>
                <h2 id="auth-heading">
                  {mode === 'login' ? 'Acesse sua conta' : 'Crie sua conta'}
                </h2>
                <p>
                  {mode === 'login'
                    ? 'Entre para acessar o espaço do seu negócio.'
                    : 'Preencha seus dados para começar.'}
                </p>
              </div>

              <div
                className="auth-switch"
                role="group"
                aria-label="Acesso ou cadastro"
              >
                <button
                  type="button"
                  aria-pressed={mode === 'login'}
                  onClick={() => {
                    setMode('login')
                    setNotice(null)
                  }}
                  disabled={isSubmitting}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  aria-pressed={mode === 'register'}
                  onClick={() => {
                    setMode('register')
                    setNotice(null)
                  }}
                  disabled={isSubmitting}
                >
                  Cadastre-se
                </button>
              </div>

              {notice && (
                <p className={`notice notice-${notice.kind}`} role="alert">
                  {notice.message}
                </p>
              )}

              <form
                key={mode}
                className="auth-form"
                aria-label={mode === 'login' ? 'Entrar na conta' : 'Criar uma conta'}
                onSubmit={handleSubmit}
              >
                {mode === 'register' && (
                  <div className="form-field">
                    <label htmlFor="full_name">Nome completo</label>
                    <input
                      id="full_name"
                      name="full_name"
                      type="text"
                      autoComplete="name"
                      maxLength={200}
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                )}
                <div className="form-field">
                  <label htmlFor="email">E-mail</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={320}
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="password">Senha</label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    minLength={mode === 'register' ? 6 : 1}
                    maxLength={128}
                    required
                    disabled={isSubmitting}
                  />
                  {mode === 'register' && (
                    <span className="field-hint">
                      Mínimo de 6 caracteres; comece com uma letra maiúscula.
                    </span>
                  )}
                </div>
                <button
                  className="primary-button"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? 'Aguarde…'
                    : mode === 'login'
                      ? 'Entrar'
                      : 'Criar conta'}
                </button>
              </form>

              <p className="auth-footnote">
                {mode === 'login'
                  ? 'Ainda não tem uma conta?'
                  : 'Já tem uma conta?'}{' '}
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login')
                    setNotice(null)
                  }}
                  disabled={isSubmitting}
                >
                  {mode === 'login' ? 'Cadastre-se' : 'Faça login'}
                </button>
              </p>
            </>
          )}
        </section>
        {user && (
          <section className="workspace-content" aria-label="Conteúdo do módulo">
            {activeModule === null && (
              <section className="workspace-welcome">
                <span className="eyebrow">ESPAÇO DO SEU NEGÓCIO</span>
                <h1>Escolha uma área para começar.</h1>
                <p>Escolha uma opção no menu para começar.</p>
              </section>
            )}
            {activeModule === 'customers' && <CustomersPage />}
            {activeModule === 'products' && <ProductsPage />}
            {activeModule === 'inventory' && <InventoryPage />}
            {activeModule === 'sales' && <SalesPage />}
            {activeModule === 'deliveries' && <DeliveriesPage />}
            {activeModule === 'finance' && <FinancePage />}
            {activeModule === 'dashboard' && <DashboardPage />}
            {activeModule === 'calendar' && <CalendarPage />}
            {activeModule === 'admin-users' && user.role === 'admin' && (
              <AdminUsersPage
                currentUserId={user.id}
                onCurrentUserUpdated={handleAdminUserUpdated}
                onCurrentUserDeleted={handleAdminUserDeleted}
              />
            )}
          </section>
        )}
      </main>

      <footer className="page-footer">
        <span>Yasar · Gestão do seu negócio</span>
        <span>Seus dados protegidos em cada acesso</span>
      </footer>
    </div>
  )
}

export default App
