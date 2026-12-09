import React, { useState, useCallback } from 'react';
import { AlertTriangle, Trash2, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';

/**
 * Propriétés du composant modal universel de confirmation (suppression et actions critiques).
 */
export interface ConfirmDeleteDialogProps {
    /** Indique si la boîte de dialogue est ouverte */
    open: boolean;
    /** Callback de changement d'état d'ouverture */
    onOpenChange: (open: boolean) => void;
    /** Action exécutée lorsque l'utilisateur confirme */
    onConfirm: () => void;
    /** Titre de la modale (par défaut : 'Confirmer la suppression') */
    title?: string;
    /** Type ou catégorie de l'entité (ex: 'l\'établissement', 'la classe') */
    itemType?: string;
    /** Nom ou libellé de l'élément cible mis en exergue */
    itemName?: string;
    /** Question ou texte principal personnalisé (optionnel) */
    promptText?: React.ReactNode;
    /** Description ou avertissement détaillé */
    description?: React.ReactNode;
    /** Libellé du bouton de confirmation (par défaut : 'Supprimer définitivement') */
    confirmLabel?: string;
    /** Libellé du bouton d'annulation (par défaut : 'Annuler') */
    cancelLabel?: string;
    /** État de chargement désactivant les interactions */
    isLoading?: boolean;
    /** Variante visuelle de la modale ('destructive' | 'primary' | 'warning') */
    variant?: 'destructive' | 'primary' | 'warning';
}

/**
 * Options passées à la méthode `confirmDelete` du hook `useConfirmDelete`.
 */
export interface ConfirmDeleteOptions {
    title?: string;
    itemType?: string;
    itemName?: string;
    promptText?: React.ReactNode;
    description?: React.ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'destructive' | 'primary' | 'warning';
    onConfirm: () => void;
}

/**
 * Composant Modal Universel de Confirmation de Suppression & Actions Critiques pour SYGES.
 *
 * Remplace avantageusement les popups natives du navigateur (window.confirm)
 * par une interface esthétique, moderne, accessible et cohérente :
 * - Avertissement visuel avec icône stylisée selon la variante (destructive, primary, warning)
 * - Mise en valeur du nom de l'entité ciblée
 * - Bouton d'action rouge destructif ou primaire avec état de chargement
 * - Adaptabilité totale au thème sombre / clair
 *
 * @param {ConfirmDeleteDialogProps} props
 * @returns {JSX.Element}
 */
export function ConfirmDeleteDialog({
    open,
    onOpenChange,
    onConfirm,
    title = 'Confirmer la suppression',
    itemType,
    itemName,
    promptText,
    description,
    confirmLabel,
    cancelLabel = 'Annuler',
    isLoading = false,
    variant = 'destructive',
}: ConfirmDeleteDialogProps) {
    const handleConfirm = () => {
        onConfirm();
    };

    const isDestructive = variant === 'destructive';
    const isPrimary = variant === 'primary';
    const isWarning = variant === 'warning';

    const defaultConfirmLabel = isDestructive
        ? 'Supprimer définitivement'
        : isPrimary
          ? 'Confirmer'
          : 'Continuer';

    const effectiveConfirmLabel = confirmLabel || defaultConfirmLabel;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="border-border/80 max-w-md overflow-hidden p-0 shadow-2xl sm:p-0">
                {/* Bandeau d'en-tête avec icône d'alerte stylisée */}
                <div className="space-y-4 p-6 pb-4">
                    <div className="flex items-start gap-4">
                        <div
                            className={`flex size-11 shrink-0 items-center justify-center rounded-full shadow-xs ring-4 ${
                                isDestructive
                                    ? 'bg-rose-100 text-rose-600 ring-rose-50'
                                    : isPrimary
                                      ? 'bg-blue-100 text-blue-600 ring-blue-50'
                                      : 'bg-amber-100 text-amber-600 ring-amber-50'
                            }`}
                        >
                            {isDestructive ? (
                                <Trash2 className="size-5" />
                            ) : isPrimary ? (
                                <CheckCircle2 className="size-5" />
                            ) : (
                                <AlertTriangle className="size-5" />
                            )}
                        </div>

                        <div className="flex-1 space-y-1 pt-0.5">
                            <DialogTitle className="text-foreground text-lg font-bold">
                                {title}
                            </DialogTitle>
                            <DialogDescription className="text-muted-foreground text-xs">
                                Cette action requiert votre confirmation
                                formelle.
                            </DialogDescription>
                        </div>
                    </div>

                    {/* Bloc descriptif avec nom de l'élément mis en exergue */}
                    <div className="space-y-3 pt-1">
                        {promptText ? (
                            <p className="text-foreground/90 text-sm leading-relaxed font-medium">
                                {promptText}
                            </p>
                        ) : (
                            <p className="text-foreground/90 text-sm leading-relaxed">
                                Êtes-vous sûr de vouloir supprimer{' '}
                                {itemType ? `${itemType} ` : ''}
                                {itemName && (
                                    <strong className="rounded border border-rose-200/80 bg-rose-50 px-1.5 py-0.5 font-semibold break-all text-rose-600">
                                        « {itemName} »
                                    </strong>
                                )}{' '}
                                ?
                            </p>
                        )}

                        {/* Avertissement / Détail */}
                        {description && (
                            <div
                                className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
                                    isDestructive
                                        ? 'border-rose-200/90 bg-rose-50/80 text-rose-900'
                                        : isPrimary
                                          ? 'border-blue-200/90 bg-blue-50/80 text-blue-900'
                                          : 'border-amber-200/90 bg-amber-50/80 text-amber-900'
                                }`}
                            >
                                {isDestructive ? (
                                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                                ) : isPrimary ? (
                                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-blue-600" />
                                ) : (
                                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                                )}
                                <div className="space-y-0.5">
                                    {isDestructive && (
                                        <p className="font-bold text-rose-700">
                                            Attention : cette opération est
                                            irréversible.
                                        </p>
                                    )}
                                    <p className="leading-relaxed">
                                        {description}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Barre d'action inférieure avec boutons Annuler et Confirmer */}
                <DialogFooter className="bg-muted/40 border-border/60 flex flex-col-reverse gap-2 border-t px-6 py-3.5 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isLoading}
                        className="h-9 cursor-pointer text-xs"
                    >
                        {cancelLabel}
                    </Button>

                    <Button
                        type="button"
                        onClick={handleConfirm}
                        disabled={isLoading}
                        className={`h-9 cursor-pointer gap-2 text-xs font-semibold text-white shadow-sm ${
                            isDestructive
                                ? 'border-rose-700 bg-rose-600 hover:bg-rose-700'
                                : isPrimary
                                  ? 'border-blue-700 bg-blue-600 hover:bg-blue-700'
                                  : 'border-amber-700 bg-amber-600 hover:bg-amber-700'
                        }`}
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="size-3.5 animate-spin" />
                                <span>Traitement en cours...</span>
                            </>
                        ) : (
                            <>
                                {isDestructive && (
                                    <Trash2 className="size-3.5" />
                                )}
                                {isPrimary && (
                                    <CheckCircle2 className="size-3.5" />
                                )}
                                {isWarning && (
                                    <AlertTriangle className="size-3.5" />
                                )}
                                <span>{effectiveConfirmLabel}</span>
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/**
 * Hook React personnalisé facilitant l'intégration de la modale de confirmation dans n'importe quelle page.
 *
 * Utilisation typique :
 * ```tsx
 * const { confirmDelete, ConfirmDialog } = useConfirmDelete();
 *
 * // Dans un bouton ou une action :
 * confirmDelete({
 *     title: "Supprimer l'établissement",
 *     itemType: "l'établissement",
 *     itemName: item.nom,
 *     onConfirm: () => router.delete(`/administration/etablissements/${item.id}`),
 * });
 *
 * // Dans le JSX :
 * return (
 *     <>
 *         ...
 *         <ConfirmDialog />
 *     </>
 * );
 * ```
 */
export function useConfirmDelete() {
    const [state, setState] = useState<{
        open: boolean;
        title?: string;
        itemType?: string;
        itemName?: string;
        promptText?: React.ReactNode;
        description?: React.ReactNode;
        confirmLabel?: string;
        cancelLabel?: string;
        variant?: 'destructive' | 'primary' | 'warning';
        onConfirm: () => void;
        isLoading?: boolean;
    }>({
        open: false,
        onConfirm: () => {},
    });

    /**
     * Déclenche l'affichage de la boîte de dialogue de confirmation personnalisée.
     */
    const confirmDelete = useCallback((options: ConfirmDeleteOptions) => {
        setState({
            open: true,
            title: options.title,
            itemType: options.itemType,
            itemName: options.itemName,
            promptText: options.promptText,
            description: options.description,
            confirmLabel: options.confirmLabel,
            cancelLabel: options.cancelLabel,
            variant: options.variant,
            onConfirm: () => {
                options.onConfirm();
                setState((prev) => ({ ...prev, open: false }));
            },
            isLoading: false,
        });
    }, []);

    /**
     * Ferme la modale de confirmation sans exécuter l'action.
     */
    const closeConfirm = useCallback(() => {
        setState((prev) => ({ ...prev, open: false }));
    }, []);

    /**
     * Composant React pré-câblé à insérer dans le template JSX.
     */
    const ConfirmDialog = useCallback(() => {
        return (
            <ConfirmDeleteDialog
                open={state.open}
                onOpenChange={(open) => {
                    if (!open) closeConfirm();
                }}
                onConfirm={state.onConfirm}
                title={state.title}
                itemType={state.itemType}
                itemName={state.itemName}
                promptText={state.promptText}
                description={state.description}
                confirmLabel={state.confirmLabel}
                cancelLabel={state.cancelLabel}
                isLoading={state.isLoading}
                variant={state.variant}
            />
        );
    }, [state, closeConfirm]);

    return {
        confirmDelete,
        closeConfirm,
        ConfirmDialog,
        isOpen: state.open,
    };
}

export default ConfirmDeleteDialog;
