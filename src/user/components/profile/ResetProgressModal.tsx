import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, RotateCcw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ResetProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isResetting: boolean;
  xpToLose: number;
  lessonsToLose: number;
  languageName: string;
}

export function ResetProgressModal({
  isOpen,
  onClose,
  onConfirm,
  isResetting,
  xpToLose,
  lessonsToLose,
  languageName,
}: ResetProgressModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-card rounded-3xl p-6 w-full max-w-sm shadow-xl"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-orange-500/20 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-orange-500" />
                </div>
                <h2 className="text-xl font-bold text-foreground">Attention</h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-full hover:bg-muted transition-colors"
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <div className="space-y-4 mb-6">
              <p className="text-muted-foreground">
                Tu es sur le point de réinitialiser ta progression en <span className="font-bold text-primary">{languageName}</span>. Cette action est <span className="font-bold text-destructive">irréversible</span>.
              </p>

              <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-4 space-y-2">
                <p className="font-semibold text-destructive">Tu vas perdre :</p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-destructive" />
                    <span><strong>{xpToLose}</strong> XP en {languageName}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-destructive" />
                    <span><strong>{lessonsToLose}</strong> leçons terminées</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-destructive" />
                    <span>Historique d'erreurs en {languageName}</span>
                  </li>
                </ul>
              </div>

              <p className="text-sm text-muted-foreground">
                Les autres langues ne seront pas affectées.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={onClose}
                disabled={isResetting}
                className="flex-1 rounded-xl"
              >
                Annuler
              </Button>
              <Button
                variant="destructive"
                onClick={onConfirm}
                disabled={isResetting}
                className="flex-1 rounded-xl gap-2"
              >
                {isResetting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Réinitialisation...
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    Réinitialiser
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
