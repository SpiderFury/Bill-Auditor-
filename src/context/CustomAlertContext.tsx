import React, { createContext, useContext, useState, ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';

interface CustomAlertOptions {
  title?: string;
  type?: 'info' | 'success' | 'error' | 'confirm';
  confirmText?: string;
  cancelText?: string;
}

interface CustomAlertContextType {
  showAlert: (message: string, options?: CustomAlertOptions) => Promise<boolean>;
}

const CustomAlertContext = createContext<CustomAlertContextType | undefined>(undefined);

export function useCustomAlert() {
  const context = useContext(CustomAlertContext);
  if (!context) {
    throw new Error('useCustomAlert must be used within a CustomAlertProvider');
  }
  return context;
}

interface CustomAlertProviderProps {
  children: ReactNode;
}

interface AlertState {
  isOpen: boolean;
  message: string;
  title: string;
  type: 'info' | 'success' | 'error' | 'confirm';
  confirmText: string;
  cancelText: string;
  resolve: ((value: boolean) => void) | null;
}

export function CustomAlertProvider({ children }: CustomAlertProviderProps) {
  const [alertState, setAlertState] = useState<AlertState>({
    isOpen: false,
    message: '',
    title: 'ALERT',
    type: 'info',
    confirmText: 'OK',
    cancelText: 'CANCEL',
    resolve: null,
  });

  const showAlert = (message: string, options?: CustomAlertOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      let defaultTitle = 'ALERT';
      let defaultType = options?.type || 'info';
      
      if (options?.title) {
        defaultTitle = options.title;
      } else {
        if (defaultType === 'success') defaultTitle = 'SUCCESS';
        else if (defaultType === 'error') defaultTitle = 'ERROR';
        else if (defaultType === 'confirm') defaultTitle = 'CONFIRM ACTION';
      }

      setAlertState({
        isOpen: true,
        message,
        title: defaultTitle,
        type: defaultType,
        confirmText: options?.confirmText || (defaultType === 'confirm' ? 'YES' : 'OK'),
        cancelText: options?.cancelText || 'CANCEL',
        resolve,
      });
    });
  };

  const handleConfirm = () => {
    if (alertState.resolve) {
      alertState.resolve(true);
    }
    setAlertState((prev) => ({ ...prev, isOpen: false, resolve: null }));
  };

  const handleCancel = () => {
    if (alertState.resolve) {
      alertState.resolve(false);
    }
    setAlertState((prev) => ({ ...prev, isOpen: false, resolve: null }));
  };

  // Icon selector
  const renderIcon = () => {
    switch (alertState.type) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'error':
        return <ShieldAlert className="w-5 h-5 text-red-500" />;
      case 'confirm':
        return <AlertCircle className="w-5 h-5 text-amber-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-amber-500" />;
    }
  };

  return (
    <CustomAlertContext.Provider value={{ showAlert }}>
      {children}
      <AnimatePresence>
        {alertState.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={alertState.type !== 'confirm' ? handleConfirm : undefined}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="relative w-full max-w-md bg-[#111115] border border-zinc-800 shadow-2xl p-5 font-mono text-zinc-300"
              style={{ borderTop: '3px solid #d97706' }}
            >
              {/* Terminal corner accents */}
              <div className="absolute top-1 left-1 text-[8px] text-zinc-700 select-none">// SYS_MSG</div>
              <div className="absolute bottom-1 right-2 text-[8px] text-zinc-700 select-none">v1.0.0</div>

              <div className="flex items-start gap-4 mt-2">
                <div className="p-1 bg-zinc-900 border border-zinc-800 shrink-0">
                  {renderIcon()}
                </div>
                
                <div className="space-y-2 flex-1">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-amber-500 flex items-center gap-1.5">
                    {alertState.title}
                  </h3>
                  <p className="text-xs font-sans text-zinc-300 leading-relaxed font-normal whitespace-pre-wrap">
                    {alertState.message}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex justify-end gap-2.5">
                {alertState.type === 'confirm' && (
                  <button
                    onClick={handleCancel}
                    className="px-4 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    {alertState.cancelText}
                  </button>
                )}
                <button
                  onClick={handleConfirm}
                  className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-zinc-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  {alertState.confirmText}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </CustomAlertContext.Provider>
  );
}
