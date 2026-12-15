import { useState } from 'react';
import {
  Clock,
  Eye,
  EyeOff,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { maskCpf, sanitizeDigits } from '../utils/validation';

export interface AccountRecord {
  id: string;
  username: string;
  cpf: string;
  password: string;
  pin: string;
  createdAt: string;
}

interface AccountConfirmedViewProps {
  account: AccountRecord;
  accounts: AccountRecord[];
  onSelectAccount: (accountId: string) => void;
  onDeleteAccount: (accountId: string) => void;
  onNewRegistration: () => void;
}

function formatCreatedAt(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function AccountConfirmedView({
  account,
  accounts,
  onSelectAccount,
  onDeleteAccount,
  onNewRegistration,
}: AccountConfirmedViewProps) {
  const [revealSecrets, setRevealSecrets] = useState(false);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinStatus, setPinStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');

  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinAttempt.length !== 4) return;
    setPinStatus(pinAttempt === account.pin ? 'valid' : 'invalid');
  };

  const handleSelectRow = (accountId: string) => {
    setPinAttempt('');
    setPinStatus('idle');
    onSelectAccount(accountId);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="w-full space-y-6"
    >
      {/* Cabeçalho + Aviso de Atualização */}
      <div className="space-y-4 border-b border-[#1E1E22] pb-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-white/25 bg-[#0D0D10]">
              <Clock className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold uppercase tracking-[0.12em] text-white">
                Conta criada
              </h2>
              <p className="mt-1 text-xs text-[#8E8E93]">
                Dados salvos com sucesso.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRevealSecrets((prev) => !prev)}
            aria-label={revealSecrets ? 'Ocultar dados sensíveis' : 'Revelar dados sensíveis'}
            className="flex min-h-[40px] shrink-0 items-center gap-2 rounded-[4px] border border-[#27272B] bg-[#0D0D10] px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D1D1D6] transition-colors hover:border-white hover:text-white whitespace-nowrap"
          >
            {revealSecrets ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{revealSecrets ? 'Ocultar' : 'Revelar'}</span>
          </button>
        </div>

        <div className="rounded-[4px] border border-[#2A2A30] bg-[#0D0D10] p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white">
            Aguardando atualização
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
            Seu cadastro foi registrado e os dados abaixo permanecerão salvos. É necessário esperar fazer a atualização do sistema para concluir a liberação do acesso.
          </p>
        </div>
      </div>

      {/* Dados da pessoa selecionada */}
      <section aria-label="Dados da conta salva">
        <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]">
          Dados cadastrados
        </h3>
        <dl className="divide-y divide-[#1A1A1E] rounded-[4px] border border-[#27272B] bg-[#0D0D10]">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]">
              Nome de usuário
            </dt>
            <dd className="truncate text-sm font-medium text-white">
              {account.username}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]">
              CPF
            </dt>
            <dd className="font-mono text-sm tabular-nums text-white">
              {revealSecrets ? account.cpf : maskCpf(account.cpf)}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]">
              Senha (8 dígitos)
            </dt>
            <dd className="font-mono text-sm tracking-[0.2em] tabular-nums text-white">
              {revealSecrets ? account.password : '••••••••'}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]">
              Pin (4 dígitos)
            </dt>
            <dd className="font-mono text-sm tracking-[0.24em] tabular-nums text-white">
              {revealSecrets ? account.pin : '••••'}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]">
              Status
            </dt>
            <dd className="text-xs font-medium text-[#D1D1D6]">
              Aguardando atualização · {formatCreatedAt(account.createdAt)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Teste de PIN */}
      <form
        onSubmit={handleVerifyPin}
        className="rounded-[4px] border border-[#27272B] bg-[#09090B] p-4"
      >
        <div className="mb-3 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#8E8E93]" />
          <label
            htmlFor="verify-pin-input"
            className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]"
          >
            Testar confirmação por PIN
          </label>
        </div>

        <div className="flex gap-2.5">
          <input
            id="verify-pin-input"
            type="password"
            inputMode="numeric"
            enterKeyHint="done"
            maxLength={4}
            value={pinAttempt}
            onChange={(e) => {
              setPinAttempt(sanitizeDigits(e.target.value, 4));
              setPinStatus('idle');
            }}
            placeholder="••••"
            className="h-12 min-w-0 flex-1 rounded-[4px] border border-[#27272B] bg-[#0D0D10] px-3.5 font-mono text-base tracking-[0.28em] tabular-nums text-white placeholder:text-[#3A3A40] focus:border-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={pinAttempt.length !== 4}
            className="h-12 shrink-0 rounded-[4px] bg-white px-5 text-xs font-bold uppercase tracking-[0.12em] text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35 whitespace-nowrap"
          >
            Validar
          </button>
        </div>

        {pinStatus === 'valid' && (
          <p className="mt-2.5 text-xs font-medium text-emerald-400">
            PIN confirmado com sucesso.
          </p>
        )}
        {pinStatus === 'invalid' && (
          <p className="mt-2.5 text-xs font-medium text-[#F87171]">
            PIN incorreto. Tente novamente.
          </p>
        )}
      </form>

      {/* Histórico de todas as contas salvas */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-[#8E8E93]" />
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]">
              Contas salvas ({accounts.length})
            </h3>
          </div>
        </div>

        <div className="divide-y divide-[#1A1A1E] rounded-[4px] border border-[#27272B] bg-[#09090B]">
          {accounts.map((item) => {
            const isSelected = item.id === account.id;
            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                  isSelected ? 'bg-[#121216]' : 'hover:bg-[#0D0D10]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectRow(item.id)}
                  className="flex min-h-[44px] min-w-0 flex-1 flex-col items-start justify-center text-left"
                >
                  <span className="truncate text-sm font-medium text-white">
                    {item.username}
                  </span>
                  <span className="mt-0.5 font-mono text-xs tabular-nums text-[#8E8E93]">
                    {revealSecrets ? item.cpf : maskCpf(item.cpf)} · Aguardando atualização
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteAccount(item.id)}
                  aria-label={`Remover conta ${item.username}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-[#6E6E73] transition-colors hover:text-[#F87171]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <button
        type="button"
        onClick={onNewRegistration}
        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[4px] border border-[#2A2A2E] bg-transparent text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:border-white hover:bg-[#0D0D10]"
      >
        <Plus className="h-4 w-4" />
        <span>Cadastrar nova conta</span>
      </button>
    </motion.div>
  );
}
