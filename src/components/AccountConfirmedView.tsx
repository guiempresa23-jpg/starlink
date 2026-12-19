import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  QrCode,
} from 'lucide-react';
import { motion } from 'motion/react';
import QRCode from 'qrcode';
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
  onNewRegistration,
}: AccountConfirmedViewProps) {
  const [revealSecrets, setRevealSecrets] = useState(false);
  const [pixLoading, setPixLoading] = useState(false);
  const [pixError, setPixError] = useState<string | null>(null);
  const [pixData, setPixData] = useState<{
    transaction_id?: string | number;
    qr_code: string;
    qr_code_base64?: string;
    expires_at?: string;
  } | null>(null);
  const [pixCopied, setPixCopied] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);

  const handleGeneratePix = async () => {
    setPixLoading(true);
    setPixError(null);
    setPixCopied(false);

    try {
      const response = await fetch('/api/pix/transaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: 750,
          description: 'Taxa de liberação de acesso',
          reference: `LIB-${account.id}-${Date.now()}`,
          source: 'api_externa',
          customer: {
            name: account.username,
            email: 'cliente@orbitalterminal.com.br',
            phone: '11999998888',
            document: sanitizeDigits(account.cpf, 11),
          },
        }),
      });

      const data = await response.json();

      if (!response.ok || data.status !== 'success' || !data.qr_code) {
        throw new Error(data.message || 'Não foi possível gerar o PIX de liberação.');
      }

      const qrCodeImage =
        data.qr_code_base64 ||
        (await QRCode.toDataURL(data.qr_code, { width: 220, margin: 1 }));

      setPixData({
        transaction_id: data.transaction_id ?? data.id,
        qr_code: data.qr_code,
        qr_code_base64: qrCodeImage,
        expires_at: data.expires_at,
      });
    } catch (err) {
      setPixError(
        err instanceof Error ? err.message : 'Erro ao conectar com o gateway de pagamento.'
      );
    } finally {
      setPixLoading(false);
    }
  };

  const handleCopyPix = async () => {
    if (!pixData?.qr_code) return;
    try {
      await navigator.clipboard.writeText(pixData.qr_code);
      setPixCopied(true);
      setTimeout(() => setPixCopied(false), 2500);
    } catch {
      setPixError('Não foi possível copiar o código PIX.');
    }
  };


  const handleConfirmPayment = async () => {
    if (!pixData?.transaction_id) {
      setPixError('Transação não encontrada. Gere o PIX novamente.');
      return;
    }

    setCheckingPayment(true);
    setPixError(null);

    try {
      const response = await fetch(
        `/api/pix/status?id=${encodeURIComponent(String(pixData.transaction_id))}`
      );
      const data = await response.json();

      const txStatus = String(
        data.payment_status ?? data.transaction_status ?? data.status ?? ''
      ).toLowerCase();

      const isPaid = ['paid', 'approved', 'completed', 'confirmed', 'succeeded', 'pago'].includes(
        txStatus
      );

      if (isPaid) {
        setPaymentConfirmed(true);
      } else {
        setPixError(
          'Pagamento ainda não identificado. Efetue o pagamento do PIX e tente novamente.'
        );
      }
    } catch {
      setPixError('Erro ao verificar o pagamento. Tente novamente em instantes.');
    } finally {
      setCheckingPayment(false);
    }
  };

  if (paymentConfirmed) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="flex w-full flex-col items-center justify-center space-y-5 rounded-[4px] border border-[#27272B] bg-[#0D0D10] px-6 py-12 text-center"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-[4px] border border-white/25 bg-[#09090B]">
          <Loader2 className="h-6 w-6 animate-spin text-white" />
        </div>
        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-white">
            Carregando informações
          </h2>
          <p className="text-xs leading-relaxed text-[#A1A1AA]">
            Aguarde o sistema fazer a finalização...
          </p>
        </div>
      </motion.div>
    );
  }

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

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onNewRegistration}
              aria-label="Voltar"
              className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[4px] border border-[#27272B] bg-[#0D0D10] px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D1D1D6] transition-colors hover:border-white hover:text-white whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Voltar</span>
            </button>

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
        </div>

        <div className="rounded-[4px] border border-[#2A2A30] bg-[#0D0D10] p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white">
            Aguardando atualização
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
            Seu cadastro foi registrado e os dados abaixo permanecerão salvos. É necessário esperar fazer a atualização do sistema para concluir a liberação do acesso.
          </p>
        </div>

        {/* PIX Copia e Cola de Liberação (R$ 7,50) */}
        <div className="rounded-[4px] border border-[#27272B] bg-[#09090B] p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-white" />
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-white">
                Liberação via PIX · R$ 7,50
              </span>
            </div>
            {pixData?.expires_at && (
              <span className="text-[10px] font-mono text-[#8E8E93]">
                Expira: {pixData.expires_at}
              </span>
            )}
          </div>

          {!pixData ? (
            <button
              type="button"
              onClick={handleGeneratePix}
              disabled={pixLoading}
              className="flex w-full min-h-[42px] items-center justify-center gap-2 rounded-[4px] bg-white px-4 text-xs font-bold uppercase tracking-[0.14em] text-black transition-colors hover:bg-[#E4E4E7] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pixLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Gerando PIX...</span>
                </>
              ) : (
                <>
                  <QrCode className="h-4 w-4" />
                  <span>Gerar PIX Copia e Cola (R$ 7,50)</span>
                </>
              )}
            </button>
          ) : (
            <div className="space-y-3">
              {pixData.qr_code_base64 && (
                <div className="flex justify-center rounded-[4px] border border-[#1E1E22] bg-white p-3">
                  <img
                    src={pixData.qr_code_base64}
                    alt="QR Code PIX de Liberação"
                    className="h-40 w-40 object-contain"
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]">
                  PIX Copia e Cola
                </label>
                <div className="rounded-[4px] border border-[#27272B] bg-[#0D0D10] p-2.5 font-mono text-[11px] break-all text-[#D1D1D6] select-all max-h-24 overflow-y-auto">
                  {pixData.qr_code}
                </div>
                <button
                  type="button"
                  onClick={handleCopyPix}
                  className="flex w-full min-h-[40px] items-center justify-center gap-2 rounded-[4px] bg-white px-4 text-xs font-bold uppercase tracking-[0.14em] text-black transition-colors hover:bg-[#E4E4E7]"
                >
                  {pixCopied ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Código PIX Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copiar Código PIX</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  disabled={checkingPayment}
                  className="flex w-full min-h-[42px] items-center justify-center gap-2 rounded-[4px] border border-emerald-500/50 bg-emerald-500/15 px-4 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300 transition-colors hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {checkingPayment ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Verificando pagamento...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Confirmar Pagamento</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {pixError && (
            <p className="text-xs text-red-400" role="alert">
              {pixError}
            </p>
          )}
        </div>
      </div>

      {/* Aviso sobre a taxa de liberação + Dados da pessoa selecionada */}
      <section aria-label="Dados da conta salva" className="space-y-3">
        <div className="rounded-[4px] border border-[#2A2A30] bg-[#0D0D10] p-3.5">
          <p className="text-xs leading-relaxed text-[#D1D1D6]">
            <span className="font-bold text-white">Aviso importante:</span> A taxa de <span className="font-bold text-white">R$ 7,50</span> é referente à <span className="font-bold text-white">liberação do usuário</span> para concluir o acesso à conta cadastrada.
          </p>
        </div>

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
    </motion.div>
  );
}
