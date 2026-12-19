import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Users } from 'lucide-react';
import { Password8Input } from './components/Password8Input';
import { PinInput } from './components/PinInput';
import { ConnectingScreen } from './components/ConnectingScreen';
import { AccountConfirmedView, AccountRecord } from './components/AccountConfirmedView';
import { formatCpf, isValidCpfFormat, sanitizeDigits } from './utils/validation';

type FlowStage = 'form' | 'connecting' | 'confirmed';

interface FormErrors {
  username?: string;
  cpf?: string;
  password?: string;
  pin?: string;
}

const ACCOUNTS_STORAGE_KEY = 'orbital_terminal_accounts_v1';
const LEGACY_STORAGE_KEY = 'orbital_terminal_account_v1';
const ACTIVE_ID_STORAGE_KEY = 'orbital_terminal_active_account_id_v1';

function createAccountId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `acc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadSavedAccounts(): { accounts: AccountRecord[]; activeId: string | null } {
  try {
    const rawList = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    let list: AccountRecord[] = [];

    if (rawList) {
      const parsed = JSON.parse(rawList) as AccountRecord[];
      if (Array.isArray(parsed)) {
        list = parsed.filter(
          (item) => item?.username && item?.cpf && item?.password && item?.pin,
        );
      }
    } else {
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as Omit<AccountRecord, 'id'>;
        if (legacy?.username && legacy?.cpf && legacy?.password && legacy?.pin) {
          list = [{ ...legacy, id: createAccountId() }];
          window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(list));
          window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        }
      }
    }

    const storedActiveId = window.localStorage.getItem(ACTIVE_ID_STORAGE_KEY);
    const activeExists = storedActiveId && list.some((acc) => acc.id === storedActiveId);
    const activeId = activeExists ? storedActiveId : (list[0]?.id ?? null);
    return { accounts: list, activeId };
  } catch {
    return { accounts: [], activeId: null };
  }
}

export default function App() {
  const [stage, setStage] = useState<FlowStage>('form');
  const [username, setUsername] = useState('');
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const [savedAccounts, setSavedAccounts] = useState<AccountRecord[]>([]);
  const [activeAccountId, setActiveAccountId] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'register' | 'login' | 'reset'>('register');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  const cpfInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const firstPinInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const { accounts, activeId } = loadSavedAccounts();
    if (accounts.length > 0 && activeId) {
      setSavedAccounts(accounts);
      setActiveAccountId(activeId);
      setStage('confirmed');
    }
  }, []);

  const persistAccounts = (nextAccounts: AccountRecord[], nextActiveId: string | null) => {
    setSavedAccounts(nextAccounts);
    setActiveAccountId(nextActiveId);
    try {
      window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(nextAccounts));
      if (nextActiveId) {
        window.localStorage.setItem(ACTIVE_ID_STORAGE_KEY, nextActiveId);
      } else {
        window.localStorage.removeItem(ACTIVE_ID_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const activeAccount =
    savedAccounts.find((acc) => acc.id === activeAccountId) ?? savedAccounts[0] ?? null;

  const handleFocusScroll = (element: HTMLElement) => {
    window.setTimeout(() => {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 180);
  };

  const validateForm = (): FormErrors => {
    const nextErrors: FormErrors = {};
    const trimmedUser = username.trim();

    if (trimmedUser.length < 3) {
      nextErrors.username = 'Informe um nome de usuário com pelo menos 3 caracteres.';
    }

    if (!isValidCpfFormat(cpf)) {
      nextErrors.cpf = 'Informe um CPF válido com 11 dígitos.';
    }

    if (password.length !== 8) {
      nextErrors.password = 'A senha deve conter exatamente 8 dígitos numéricos.';
    }

    if (pin.length !== 4) {
      nextErrors.pin = 'O PIN deve conter exatamente 4 dígitos numéricos.';
    }

    return nextErrors;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setLoginError(null);
    setResetSuccess(null);

    if (authMode === 'reset') {
      const cleanCpf = sanitizeDigits(cpf, 11);
      const nextErrors: FormErrors = {};
      if (cleanCpf.length !== 11) {
        nextErrors.cpf = 'Informe um CPF válido com 11 dígitos.';
      }
      if (pin.length !== 4) {
        nextErrors.pin = 'Informe o PIN de 4 dígitos.';
      }
      if (password.length !== 8) {
        nextErrors.password = 'Informe a nova senha de 8 dígitos.';
      }
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }

      const matched = savedAccounts.find(
        (acc) => sanitizeDigits(acc.cpf, 11) === cleanCpf && acc.pin === pin
      );

      if (!matched) {
        setLoginError('CPF ou PIN de 4 dígitos incorretos.');
        return;
      }

      const updatedAccounts = savedAccounts.map((acc) =>
        acc.id === matched.id ? { ...acc, password } : acc
      );
      persistAccounts(updatedAccounts, matched.id);
      setPassword('');
      setPin('');
      setResetSuccess('Senha alterada com sucesso! Agora você pode entrar.');
      setAuthMode('login');
      return;
    }

    if (authMode === 'login') {
      const cleanCpf = sanitizeDigits(cpf, 11);
      const nextErrors: FormErrors = {};
      if (cleanCpf.length !== 11) {
        nextErrors.cpf = 'Informe um CPF válido com 11 dígitos.';
      }
      if (password.length !== 8) {
        nextErrors.password = 'Informe a senha de 8 dígitos.';
      }
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }

      const matched = savedAccounts.find(
        (acc) => sanitizeDigits(acc.cpf, 11) === cleanCpf && acc.password === password
      );

      if (!matched) {
        setLoginError('CPF ou senha de 8 dígitos incorretos.');
        return;
      }

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      persistAccounts(savedAccounts, matched.id);
      setStage('connecting');
      return;
    }

    const validation = validateForm();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    const record: AccountRecord = {
      id: createAccountId(),
      username: username.trim(),
      cpf: formatCpf(cpf),
      password,
      pin,
      createdAt: new Date().toISOString(),
    };

    const nextAccounts = [record, ...savedAccounts];
    persistAccounts(nextAccounts, record.id);

    window.scrollTo({ top: 0, behavior: 'smooth' });
    setStage('connecting');
  };

  const handleStartNewRegistration = () => {
    setUsername('');
    setCpf('');
    setPassword('');
    setPin('');
    setShowPassword(false);
    setShowPin(false);
    setErrors({});
    setStage('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAccount = (accountId: string) => {
    persistAccounts(savedAccounts, accountId);
    setStage('confirmed');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteAccount = (accountId: string) => {
    const nextAccounts = savedAccounts.filter((acc) => acc.id !== accountId);
    const nextActiveId =
      activeAccountId === accountId
        ? (nextAccounts[0]?.id ?? null)
        : activeAccountId;

    persistAccounts(nextAccounts, nextActiveId);

    if (nextAccounts.length === 0) {
      handleStartNewRegistration();
    }
  };

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-black text-white">
      <main className="mx-auto my-auto w-full max-w-[440px] px-5 pt-[max(24px,env(safe-area-inset-top))] pb-[max(88px,calc(env(safe-area-inset-bottom)+56px))] sm:px-6 sm:py-12">
        <AnimatePresence mode="wait">
          {stage === 'form' && (
            <motion.form
              key="registration-form"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleSubmit}
              noValidate
              className="space-y-5"
            >
              <header className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h1 className="text-base font-semibold uppercase tracking-[0.14em] text-white">
                    {authMode === 'login'
                      ? 'Entrar na conta'
                      : authMode === 'reset'
                        ? 'Trocar senha'
                        : 'Criar conta'}
                  </h1>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#8E8E93]">
                    {authMode === 'login'
                      ? 'Informe seu CPF e senha de 8 dígitos.'
                      : authMode === 'reset'
                        ? 'Confirme seu CPF e PIN de 4 dígitos para definir uma nova senha.'
                        : 'Insira suas credenciais para autenticação na rede.'}
                  </p>
                </div>

              </header>

              {/* Seletor Criar Conta / Já tenho conta */}
              <div className="grid grid-cols-2 gap-2 rounded-[4px] border border-[#27272B] bg-[#09090B] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setErrors({});
                    setLoginError(null);
                    setResetSuccess(null);
                  }}
                  className={`min-h-[36px] rounded-[3px] text-[11px] font-bold uppercase tracking-[0.12em] transition-colors ${
                    authMode === 'register'
                      ? 'bg-white text-black'
                      : 'text-[#8E8E93] hover:text-white'
                  }`}
                >
                  Criar conta
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setErrors({});
                    setLoginError(null);
                    setResetSuccess(null);
                  }}
                  className={`min-h-[36px] rounded-[3px] text-[11px] font-bold uppercase tracking-[0.12em] transition-colors ${
                    authMode === 'login' || authMode === 'reset'
                      ? 'bg-white text-black'
                      : 'text-[#8E8E93] hover:text-white'
                  }`}
                >
                  Já tenho conta
                </button>
              </div>

              {/* Nome de usuário (apenas no cadastro) */}
              {authMode === 'register' && (
              <div className="scroll-mt-6">
                <label
                  htmlFor="nome-usuario"
                  className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]"
                >
                  Nome de usuário
                </label>
                <input
                  id="nome-usuario"
                  type="text"
                  enterKeyHint="next"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={username}
                  onFocus={(e) => handleFocusScroll(e.currentTarget)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      cpfInputRef.current?.focus();
                    }
                  }}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errors.username) {
                      setErrors((prev) => ({ ...prev, username: undefined }));
                    }
                  }}
                  placeholder="Digite seu nome de usuário"
                  className={`h-[56px] w-full rounded-[4px] border bg-[#0D0D10] px-4 text-base text-white placeholder:text-[#48484E] transition-colors duration-150 focus:outline-none ${
                    errors.username
                      ? 'border-[#F87171]/80 focus:border-[#F87171]'
                      : 'border-[#27272B] focus:border-white'
                  }`}
                />
                {errors.username && (
                  <p role="alert" className="mt-2 text-xs text-[#F87171]">
                    {errors.username}
                  </p>
                )}
              </div>
              )}

              {/* CPF */}
              <div className="scroll-mt-6">
                <label
                  htmlFor="cpf-input"
                  className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]"
                >
                  CPF
                </label>
                <input
                  ref={cpfInputRef}
                  id="cpf-input"
                  type="text"
                  inputMode="numeric"
                  enterKeyHint="next"
                  autoComplete="off"
                  maxLength={14}
                  value={cpf}
                  onFocus={(e) => handleFocusScroll(e.currentTarget)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      passwordInputRef.current?.focus();
                    }
                  }}
                  onChange={(e) => {
                    const formatted = formatCpf(e.target.value);
                    setCpf(formatted);
                    if (errors.cpf) {
                      setErrors((prev) => ({ ...prev, cpf: undefined }));
                    }
                    if (sanitizeDigits(e.target.value, 11).length === 11 && sanitizeDigits(cpf, 11).length < 11) {
                      passwordInputRef.current?.focus();
                    }
                  }}
                  placeholder="000.000.000-00"
                  className={`h-[56px] w-full rounded-[4px] border bg-[#0D0D10] px-4 font-mono text-base tabular-nums text-white placeholder:text-[#48484E] transition-colors duration-150 focus:outline-none ${
                    errors.cpf
                      ? 'border-[#F87171]/80 focus:border-[#F87171]'
                      : 'border-[#27272B] focus:border-white'
                  }`}
                />
                {errors.cpf && (
                  <p role="alert" className="mt-2 text-xs text-[#F87171]">
                    {errors.cpf}
                  </p>
                )}
              </div>

              {/* Senha de 8 dígitos */}
              <Password8Input
                inputRef={passwordInputRef}
                value={password}
                onChange={(val) => {
                  setPassword(val);
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                onComplete={() => firstPinInputRef.current?.focus()}
                onFocusScroll={handleFocusScroll}
                showPassword={showPassword}
                onToggleShow={() => setShowPassword((prev) => !prev)}
                error={errors.password}
              />

              {/* Pin de 4 dígitos (cadastro e troca de senha) */}
              {(authMode === 'register' || authMode === 'reset') && (
                <PinInput
                  firstInputRef={firstPinInputRef}
                  value={pin}
                  onChange={(val) => {
                    setPin(val);
                    if (errors.pin) {
                      setErrors((prev) => ({ ...prev, pin: undefined }));
                    }
                  }}
                  onFocusScroll={handleFocusScroll}
                  showPin={showPin}
                  onToggleShow={() => setShowPin((prev) => !prev)}
                  error={errors.pin}
                />
              )}

              {loginError && (
                <p role="alert" className="text-xs text-[#F87171]">
                  {loginError}
                </p>
              )}

              {resetSuccess && (
                <p role="status" className="text-xs text-emerald-400">
                  {resetSuccess}
                </p>
              )}

              <div className="pt-3 space-y-3">
                <button
                  type="submit"
                  className="h-[56px] w-full rounded-[4px] bg-white px-6 text-xs font-bold uppercase tracking-[0.16em] text-black transition-all duration-150 hover:bg-[#E5E5EA] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                >
                  {authMode === 'login'
                    ? 'Entrar'
                    : authMode === 'reset'
                      ? 'Alterar senha'
                      : 'Criar conta'}
                </button>

                {authMode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('reset');
                      setErrors({});
                      setLoginError(null);
                      setResetSuccess(null);
                      setPassword('');
                    }}
                    className="w-full py-2 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8E8E93] transition-colors hover:text-white"
                  >
                    Esqueci minha senha · Trocar com PIN
                  </button>
                )}

                {authMode === 'reset' && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setErrors({});
                      setLoginError(null);
                      setResetSuccess(null);
                    }}
                    className="w-full py-2 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8E8E93] transition-colors hover:text-white"
                  >
                    Voltar para o login
                  </button>
                )}
              </div>
            </motion.form>
          )}

          {stage === 'connecting' && activeAccount && (
            <ConnectingScreen
              key="connecting-screen"
              username={activeAccount.username}
              onComplete={() => setStage('confirmed')}
            />
          )}

          {stage === 'confirmed' && activeAccount && (
            <AccountConfirmedView
              key="confirmed-screen"
              account={activeAccount}
              accounts={savedAccounts}
              onSelectAccount={handleSelectAccount}
              onDeleteAccount={handleDeleteAccount}
              onNewRegistration={handleStartNewRegistration}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
