import { router, usePage } from '@inertiajs/react';
import { School, Check, ChevronDown } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

/**
 * Interface pour la référence d'un établissement scolaire.
 */
interface EtablissementItem {
    id: number;
    nom: string;
    code: string;
    ordre_enseignement?: string;
}

/**
 * Propriétés du composant EtablissementSwitcher.
 */
interface EtablissementSwitcherProps {
    className?: string;
}

/**
 * Sélecteur Maître de Campus (Multi-Établissements SaaS).
 * Permet au Super Admin (Promoteur / Direction Générale) de basculer instantanément
 * d'un établissement à un autre à travers toute l'application, et affiche clairement
 * au personnel scolaire le campus auquel il est assigné.
 *
 * @param {EtablissementSwitcherProps} props Propriétés CSS optionnelles.
 * @returns {JSX.Element | null} Le sélecteur de campus pour la barre d'en-tête.
 */
export function EtablissementSwitcher({
    className,
}: EtablissementSwitcherProps) {
    const { props } = usePage<{
        currentEtablissement?: EtablissementItem | null;
        availableEtablissements?: EtablissementItem[];
        supportsAllEtablissements?: boolean;
        isAllEtablissements?: boolean;
    }>();

    const currentEtablissement = props.currentEtablissement;
    const availableEtablissements = props.availableEtablissements || [];
    const supportsAllEtablissements = Boolean(
        props.supportsAllEtablissements && availableEtablissements.length > 1,
    );
    const isAllSelected = Boolean(
        supportsAllEtablissements && props.isAllEtablissements,
    );

    if (!currentEtablissement && !isAllSelected) {
        return null;
    }

    // Cas d'un seul établissement disponible (ex: Personnel restreint à son campus)
    if (availableEtablissements.length <= 1 && currentEtablissement) {
        return (
            <div
                className={cn(
                    'hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 sm:flex',
                    className,
                )}
                title={`Campus actif : ${currentEtablissement.nom}`}
            >
                <School className="text-primary size-3.5" />
                <span className="max-w-40 truncate md:max-w-55">
                    {currentEtablissement.nom}
                </span>
            </div>
        );
    }

    /**
     * Déclenche la bascule d'établissement actif (ou vers la vue consolidée « Tous les établissements ») pour la session de travail.
     *
     * @param {number | 'all'} target Identifiant numérique du campus ou 'all' pour agréger tout le complexe.
     */
    const handleSwitchEtablissement = (target: number | 'all') => {
        if (target === 'all') {
            if (isAllSelected) return;
        } else if (
            !isAllSelected &&
            currentEtablissement &&
            target === currentEtablissement.id
        ) {
            return;
        }

        router.post(
            '/switch-etablissement',
            { etablissement_id: target },
            {
                preserveScroll: true,
                preserveState: false,
            },
        );
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    title="Changer de campus"
                    className={cn(
                        'bg-primary/10 hover:bg-primary/15 text-primary border-primary/20 focus-visible:ring-ring flex cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1 text-xs font-bold shadow-xs transition-all focus-visible:ring-2 focus-visible:outline-none sm:gap-2 sm:px-3 sm:py-1.5',
                        className,
                    )}
                >
                    <School className="text-primary size-4 shrink-0" />
                    <span className="max-w-21.25 truncate sm:max-w-45 md:max-w-60">
                        {isAllSelected
                            ? 'Tous les établissements'
                            : currentEtablissement?.nom}
                    </span>
                    {!isAllSelected && currentEtablissement?.code && (
                        <Badge
                            variant="outline"
                            className="bg-background/60 hidden px-1.5 py-0 font-mono text-[9px] md:inline-flex"
                        >
                            {currentEtablissement.code}
                        </Badge>
                    )}
                    <ChevronDown className="text-primary/70 size-3.5 shrink-0" />
                </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
                align="end"
                side="bottom"
                className="w-64 rounded-xl p-1.5 shadow-lg"
            >
                <DropdownMenuLabel className="text-muted-foreground px-2 py-1.5 text-xs font-semibold">
                    Changer de Campus ({availableEtablissements.length})
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="my-1" />

                {supportsAllEtablissements && (
                    <>
                        <DropdownMenuItem
                            onClick={() => handleSwitchEtablissement('all')}
                            className={cn(
                                'flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                                isAllSelected
                                    ? 'bg-primary/10 text-primary font-bold'
                                    : 'text-foreground hover:bg-muted',
                            )}
                        >
                            <div className="flex min-w-0 items-center gap-2">
                                <School
                                    className={cn(
                                        'size-4 shrink-0',
                                        isAllSelected
                                            ? 'text-primary'
                                            : 'text-muted-foreground',
                                    )}
                                />
                                <span className="block truncate font-semibold">
                                    Tous les établissements
                                </span>
                            </div>
                            {isAllSelected && (
                                <Check className="text-primary ml-2 size-4 shrink-0" />
                            )}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="my-1" />
                    </>
                )}

                {availableEtablissements.map((etab) => {
                    const isSelected =
                        !isAllSelected && currentEtablissement?.id === etab.id;
                    return (
                        <DropdownMenuItem
                            key={etab.id}
                            onClick={() => handleSwitchEtablissement(etab.id)}
                            className={cn(
                                'flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                                isSelected
                                    ? 'bg-primary/10 text-primary font-bold'
                                    : 'text-foreground hover:bg-muted',
                            )}
                        >
                            <div className="flex min-w-0 items-center gap-2">
                                <School
                                    className={cn(
                                        'size-4 shrink-0',
                                        isSelected
                                            ? 'text-primary'
                                            : 'text-muted-foreground',
                                    )}
                                />
                                <div className="min-w-0">
                                    <span className="block truncate font-semibold">
                                        {etab.nom}
                                    </span>
                                    {etab.ordre_enseignement && (
                                        <span className="text-muted-foreground block truncate text-[10px]">
                                            {etab.ordre_enseignement.replace(
                                                '_',
                                                ' ',
                                            )}
                                        </span>
                                    )}
                                </div>
                            </div>
                            {isSelected && (
                                <Check className="text-primary ml-2 size-4 shrink-0" />
                            )}
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
