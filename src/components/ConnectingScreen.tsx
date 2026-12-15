import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface ConnectingScreenProps {
  username: string;
  onComplete: () => void;
}

const STEPS = [
  {
    title: 'CONECTANDO AO SATÉLITE...',
    subtitle: 'Autenticando terminal na rede',
  },
  {
    title: 'VALIDANDO CREDENCIAIS...',
    subtitle: 'Sincronizando chave de acesso e PIN de segurança',
  },
];

export function ConnectingScreen({ username, onComplete }: ConnectingScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const midTimer = window.setTimeout(() => {
      setStepIndex(1);
    }, 1350);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 2700);

    return () => {
      window.clearTimeout(midTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const current = STEPS[stepIndex];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="flex min-h-[420px] flex-col items-center justify-center px-6 py-12 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="relative h-14 w-14">
        <div className="absolute inset-0 rounded-full border-[2.5px] border-[#26262A]" />
        <div className="animate-orbital-spin absolute inset-0 rounded-full border-[2.5px] border-transparent border-t-white border-r-white/40" />
      </div>

      <h2 className="mt-8 text-sm font-bold uppercase tracking-[0.14em] text-white sm:text-base">
        {current.title}
      </h2>

      <p className="mt-2.5 text-xs text-[#8E8E93] sm:text-sm">
        {current.subtitle}
      </p>

      <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-[#52525B]">
        {username}
      </p>
    </motion.div>
  );
}
