import { useState, useMemo } from 'react';
import { router } from '@inertiajs/react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { toast } from 'sonner';
import {
    UserCheck,
    Search,
    CheckCircle2,
    School,
    Coins,
    AlertCircle,
    ArrowRight,
    PlusCircle,
    Check,
    Users,
    User,
    RefreshCw,
} from 'lucide-react';
import {
    SearchableSelect,
    type SearchableOption,
} from '@/components/ui/searchable-select';
import {
    buildClasseSearchOptions,
    flattenClassesFromEtablissements,
} from '@/lib/utils';
import type { EtablissementRef, AnneeScolaireRef } from '@/types/eleve';

/**
 * Interface décrivant les détails de scolarité passée d'un ancien élève.
 */
interface DerniereClasseInfo {
    classe_id?: number;
    classe_nom: string;
    niveau_nom: string;
    annee_nom: string;
    decision_conseil?: string | null;
    statut_retenu?: 'promu' | 'redouble' | 'exclu' | null;
    is_redoublant_preconise?: boolean;
    solde_impaye_precedent?: number;
}

/**
 * Interface pour les données retournées lors de la recherche d'anciens élèves.
 */
interface AncienEleveResult {
    id: number;
    matricule: string;
    matricule_national?: string | null;
    nom: string;
    prenom?: string | null;
    nom_complet: string;
    sexe: string | null;
    date_naissance?: string | null;
    telephone_parent?: string | null;
    derniere_classe?: DerniereClasseInfo | null;
}

/**
 * Interface pour un élève chargé dans le cadre de la réinscription en lot.
 */
interface BatchEleveItem {
    eleve_id: number;
    matricule: string;
    matricule_national?: string | null;
    nom: string;
    prenom?: string | null;
    nom_complet: string;
    sexe: string | null;
    date_naissance?: string | null;
    telephone_parent?: string | null;
    deja_inscrit: boolean;
    classe_actuelle_nom?: string | null;
    decision_conseil?: string | null;
    statut_retenu?: 'promu' | 'redouble' | 'exclu' | null;
    is_redoublant_preconise?: boolean;
    solde_impaye_precedent: number;
    // États locaux d'édition dans le tableau
    is_selected: boolean;
    is_redoublant: boolean;
    arrieres_anterieurs: number;
}

/**
 * Propriétés du composant ReinscriptionModal.
 */
interface ReinscriptionModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    etablissements: EtablissementRef[];
    anneesScolaires: AnneeScolaireRef[];
    selectedAnneeId: number;
}

/**
 * Modale de réinscription des anciens élèves de la Base Globale pour la rentrée scolaire.
 * Propose 2 modes ergonomiques :
 * 1. Réinscription individuelle (avec recherche d'élève, avis de fin d'année, et bouton "+ Réinscrire & Nouveau")
 * 2. Réinscription collective en lot (par classe, pour promouvoir toute une promotion en 1 clic)
 *
 * @param {ReinscriptionModalProps} props Propriétés du composant
 * @returns {JSX.Element}
 */
export function ReinscriptionModal({
    open,
    onOpenChange,
    etablissements,
    selectedAnneeId,
}: ReinscriptionModalProps) {
    // Mode de travail : 'individuelle' ou 'lot'
    const [mode, setMode] = useState<'individuelle' | 'lot'>('individuelle');
    const [loading, setLoading] = useState(false);

    // ─────────────────────────────────────────────────────────────
    // ÉTATS POUR LE MODE INDIVIDUEL
    // ─────────────────────────────────────────────────────────────
    const [searchQuery, setSearchQuery] = useState('');
    const [searching, setSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<AncienEleveResult[]>([]);
    const [selectedEleve, setSelectedEleve] =
        useState<AncienEleveResult | null>(null);

    const [targetClasseId, setTargetClasseId] = useState('');
    const [isRedoublant, setIsRedoublant] = useState('0');
    const [statut, setStatut] = useState('validee');
    const [arrieresAnterieurs, setArrieresAnterieurs] = useState('');
    const [observations, setObservations] = useState('');

    // ─────────────────────────────────────────────────────────────
    // ÉTATS POUR LE MODE RÉINSCRIPTION EN LOT (PAR CLASSE)
    // ─────────────────────────────────────────────────────────────
    const [batchSourceClasseId, setBatchSourceClasseId] = useState('');
    const [batchTargetClasseId, setBatchTargetClasseId] = useState('');
    const [batchLoading, setBatchLoading] = useState(false);
    const [batchEleves, setBatchEleves] = useState<BatchEleveItem[]>([]);

    // Aplatissement des classes disponibles et formatage pour SearchableSelect (sans troncature du campus)
    const availableClasses = useMemo(
        () => flattenClassesFromEtablissements(etablissements),
        [etablissements],
    );

    const classeOptions: SearchableOption[] = useMemo(
        () => buildClasseSearchOptions(availableClasses),
        [availableClasses],
    );

    // ─────────────────────────────────────────────────────────────
    // LOGIQUE MODE INDIVIDUEL
    // ─────────────────────────────────────────────────────────────

    // Recherche d'anciens élèves via endpoint dédié
    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        setSearching(true);
        try {
            const res = await fetch(
                `/administration/eleves/search-anciens?q=${encodeURIComponent(searchQuery)}&annee_id=${selectedAnneeId}`,
            );
            if (res.ok) {
                const data = await res.json();
                setSearchResults(data);
            }
        } catch {
            toast.error('Erreur lors de la recherche des anciens élèves.', {
                position: 'top-right',
            });
        } finally {
            setSearching(false);
        }
    };

    // Sélection d'un élève dans les résultats
    const handleSelectEleve = (el: AncienEleveResult) => {
        setSelectedEleve(el);
        // Pré-sélection intelligente du régime selon l'avis du conseil
        if (el.derniere_classe?.is_redoublant_preconise) {
            setIsRedoublant('1');
        } else {
            setIsRedoublant('0');
        }

        // Si l'élève avait un impayé, pré-remplir le montant
        if (
            el.derniere_classe?.solde_impaye_precedent &&
            el.derniere_classe.solde_impaye_precedent > 0
        ) {
            setArrieresAnterieurs(
                String(el.derniere_classe.solde_impaye_precedent),
            );
        } else {
            setArrieresAnterieurs('');
        }
    };

    /**
     * Soumission de la réinscription individuelle.
     * Supporte l'action 'save_and_new' pour enchaîner immédiatement sur le prochain élève.
     *
     * @param {'save_and_close' | 'save_and_new'} action Type d'action après enregistrement
     */
    const handleIndividualSubmit = (
        action: 'save_and_close' | 'save_and_new',
    ) => {
        if (!selectedEleve) {
            toast.error('Veuillez sélectionner un élève à réinscrire.', {
                position: 'top-right',
            });
            return;
        }

        if (!targetClasseId) {
            toast.error('Veuillez choisir la classe de réinscription.', {
                position: 'top-right',
            });
            return;
        }

        setLoading(true);

        router.post(
            '/administration/eleves/reinscrire',
            {
                eleve_id: selectedEleve.id,
                classe_id: targetClasseId,
                annee_scolaire_id: selectedAnneeId,
                is_redoublant: isRedoublant === '1',
                statut,
                arrieres_anterieurs: Number(arrieresAnterieurs) || 0,
                observations,
            },
            {
                onSuccess: () => {
                    setLoading(false);
                    toast.success(
                        `L'élève ${selectedEleve.nom_complet} a été réinscrit avec succès !`,
                        {
                            position: 'top-right',
                            style: {
                                backgroundColor: '#10b981',
                                color: '#ffffff',
                                border: '1px solid #059669',
                            },
                        },
                    );

                    if (action === 'save_and_new') {
                        // Réinitialisation de l'élève actuel tout en conservant la classe sélectionnée
                        setSelectedEleve(null);
                        setSearchQuery('');
                        setSearchResults([]);
                        setArrieresAnterieurs('');
                        setObservations('');
                    } else {
                        // Fermeture de la modale
                        onOpenChange(false);
                        setSelectedEleve(null);
                        setSearchQuery('');
                        setSearchResults([]);
                        setTargetClasseId('');
                        setArrieresAnterieurs('');
                        setObservations('');
                    }
                },
                onError: () => {
                    setLoading(false);
                    toast.error("Erreur lors de la réinscription de l'élève.", {
                        position: 'top-right',
                    });
                },
            },
        );
    };

    // ─────────────────────────────────────────────────────────────
    // LOGIQUE MODE RÉINSCRIPTION EN LOT (PAR CLASSE)
    // ─────────────────────────────────────────────────────────────

    /**
     * Charge les élèves de la classe source sélectionnée pour préparer la réinscription collective.
     *
     * @param {string} sourceId Identifiant de la classe source
     */
    const loadBatchEleves = async (sourceId: string) => {
        setBatchSourceClasseId(sourceId);
        if (!sourceId) {
            setBatchEleves([]);
            return;
        }

        setBatchLoading(true);
        try {
            const res = await fetch(
                `/administration/eleves/classe-anciens?classe_id=${sourceId}&annee_destination_id=${selectedAnneeId}`,
            );
            if (res.ok) {
                const data: any[] = await res.json();
                const formatted: BatchEleveItem[] = data.map((d) => ({
                    eleve_id: d.eleve_id,
                    matricule: d.matricule,
                    matricule_national: d.matricule_national,
                    nom: d.nom,
                    prenom: d.prenom,
                    nom_complet: d.nom_complet,
                    sexe: d.sexe,
                    date_naissance: d.date_naissance,
                    telephone_parent: d.telephone_parent,
                    deja_inscrit: Boolean(d.deja_inscrit),
                    classe_actuelle_nom: d.classe_actuelle_nom,
                    decision_conseil: d.decision_conseil,
                    statut_retenu: d.statut_retenu,
                    is_redoublant_preconise: Boolean(d.is_redoublant_preconise),
                    solde_impaye_precedent:
                        Number(d.solde_impaye_precedent) || 0,
                    // Par défaut, cocher uniquement les élèves qui ne sont pas déjà inscrits
                    is_selected: !d.deja_inscrit,
                    is_redoublant: Boolean(d.is_redoublant_preconise),
                    arrieres_anterieurs: Number(d.solde_impaye_precedent) || 0,
                }));
                setBatchEleves(formatted);
            }
        } catch {
            toast.error(
                'Impossible de charger les élèves de la classe sélectionnée.',
                {
                    position: 'top-right',
                },
            );
        } finally {
            setBatchLoading(false);
        }
    };

    // Nombre d'élèves éligibles (non déjà inscrits)
    const eligibleBatchCount = useMemo(() => {
        return batchEleves.filter((e) => !e.deja_inscrit).length;
    }, [batchEleves]);

    // Nombre d'élèves actuellement cochés
    const selectedBatchCount = useMemo(() => {
        return batchEleves.filter((e) => e.is_selected && !e.deja_inscrit)
            .length;
    }, [batchEleves]);

    // Bascule globale de sélection
    const toggleAllBatch = (checked: boolean) => {
        setBatchEleves((prev) =>
            prev.map((e) =>
                e.deja_inscrit ? e : { ...e, is_selected: checked },
            ),
        );
    };

    // Bascule de sélection d'une ligne
    const toggleBatchItem = (eleveId: number, checked: boolean) => {
        setBatchEleves((prev) =>
            prev.map((e) =>
                e.eleve_id === eleveId ? { ...e, is_selected: checked } : e,
            ),
        );
    };

    // Modification du régime (Promu vs Redoublant) d'une ligne
    const toggleBatchRedoublant = (
        eleveId: number,
        isRedoublantVal: boolean,
    ) => {
        setBatchEleves((prev) =>
            prev.map((e) =>
                e.eleve_id === eleveId
                    ? { ...e, is_redoublant: isRedoublantVal }
                    : e,
            ),
        );
    };

    /**
     * Soumission de la réinscription collective en lot.
     */
    const handleBatchSubmit = () => {
        if (!batchTargetClasseId) {
            toast.error('Veuillez choisir la classe de destination.', {
                position: 'top-right',
            });
            return;
        }

        const toRegister = batchEleves.filter(
            (e) => e.is_selected && !e.deja_inscrit,
        );
        if (toRegister.length === 0) {
            toast.error(
                'Veuillez sélectionner au moins un élève à réinscrire.',
                {
                    position: 'top-right',
                },
            );
            return;
        }

        setLoading(true);

        router.post(
            '/administration/eleves/reinscrire-lot',
            {
                annee_scolaire_id: selectedAnneeId,
                target_classe_id: batchTargetClasseId,
                eleves: toRegister.map((e) => ({
                    eleve_id: e.eleve_id,
                    is_redoublant: e.is_redoublant,
                    arrieres_anterieurs: e.arrieres_anterieurs,
                })),
                statut: 'validee',
            },
            {
                onSuccess: () => {
                    setLoading(false);
                    toast.success(
                        `${toRegister.length} élève(s) réinscrit(s) avec succès en lot !`,
                        {
                            position: 'top-right',
                            style: {
                                backgroundColor: '#10b981',
                                color: '#ffffff',
                                border: '1px solid #059669',
                            },
                        },
                    );
                    onOpenChange(false);
                    setBatchEleves([]);
                    setBatchSourceClasseId('');
                    setBatchTargetClasseId('');
                },
                onError: () => {
                    setLoading(false);
                    toast.error(
                        'Erreur lors de la réinscription collective en lot.',
                        {
                            position: 'top-right',
                        },
                    );
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            {/* Contenu modale avec largeur responsive fluide et défilement */}
            <DialogContent className="max-h-[92vh] w-[95vw] overflow-y-auto p-4 sm:max-w-3xl sm:p-6">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg font-bold sm:text-xl">
                        <div className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 p-2 text-emerald-600">
                            <UserCheck className="size-5" />
                        </div>
                        <span>
                            Réinscription des Anciens Élèves (Rentrée Scolaire)
                        </span>
                    </DialogTitle>
                    <DialogDescription className="text-xs sm:text-sm">
                        Affectez les anciens élèves dans leurs nouvelles classes
                        pour l'année scolaire en cours.
                    </DialogDescription>
                </DialogHeader>

                {/* Commutateur de mode : Individuel vs En Lot */}
                <div className="bg-muted/50 border-border flex w-fit items-center gap-1 rounded-xl border p-1">
                    <button
                        type="button"
                        onClick={() => setMode('individuelle')}
                        className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                            mode === 'individuelle'
                                ? 'bg-background text-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <User className="size-3.5" />
                        Réinscription Individuelle
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('lot')}
                        className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                            mode === 'lot'
                                ? 'bg-background text-emerald-700 shadow-xs'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Users className="size-3.5 text-emerald-600" />
                        Réinscription Collective (En Lot)
                        <span className="py-0.2 rounded-full bg-emerald-100 px-1.5 text-[10px] font-bold text-emerald-700">
                            Par Classe
                        </span>
                    </button>
                </div>

                {/* ═══════════════════════════════════════════════════════════
                     MODE 1 : RÉINSCRIPTION INDIVIDUELLE
                     ═══════════════════════════════════════════════════════════ */}
                {mode === 'individuelle' && (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleIndividualSubmit('save_and_close');
                        }}
                        className="space-y-4 pt-1"
                    >
                        {/* Étape 1 : Recherche de l'élève */}
                        <div className="space-y-2">
                            <Label className="text-foreground text-xs font-semibold">
                                1. Rechercher l'élève (par Nom, Prénom ou
                                Matricule)
                            </Label>
                            <div className="flex gap-2">
                                <Input
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    onKeyDown={(e) =>
                                        e.key === 'Enter' &&
                                        (e.preventDefault(), handleSearch())
                                    }
                                    placeholder="Ex: Talla, Kamga, 25-0012..."
                                    className="h-9 flex-1 text-sm"
                                />
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={handleSearch}
                                    disabled={searching}
                                    className="h-9 gap-2 text-xs"
                                >
                                    <Search className="size-3.5" />
                                    {searching ? 'Recherche...' : 'Chercher'}
                                </Button>
                            </div>
                        </div>

                        {/* Résultats de recherche */}
                        {searchResults.length > 0 && !selectedEleve && (
                            <div className="border-border divide-border max-h-52 divide-y overflow-y-auto rounded-xl border shadow-inner">
                                {searchResults.map((el) => {
                                    const dc = el.derniere_classe;
                                    return (
                                        <div
                                            key={el.id}
                                            onClick={() =>
                                                handleSelectEleve(el)
                                            }
                                            className="hover:bg-muted/50 flex cursor-pointer flex-col justify-between gap-2 p-3 transition-colors sm:flex-row sm:items-center"
                                        >
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="text-foreground text-sm font-bold">
                                                        {el.nom_complet}
                                                    </p>
                                                    <Badge
                                                        variant="outline"
                                                        className="text-muted-foreground font-mono text-xs"
                                                    >
                                                        {el.matricule}
                                                    </Badge>
                                                    <span className="text-muted-foreground text-xs">
                                                        {el.telephone_parent
                                                            ? `• Tél: ${el.telephone_parent}`
                                                            : ''}
                                                    </span>
                                                </div>

                                                {/* Dernière classe et avis du conseil */}
                                                {dc ? (
                                                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs">
                                                        <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                                                            <School className="size-3" />
                                                            Dernière classe :{' '}
                                                            <strong>
                                                                {dc.classe_nom}
                                                            </strong>{' '}
                                                            ({dc.annee_nom})
                                                        </span>

                                                        {dc.decision_conseil && (
                                                            <span
                                                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium ${
                                                                    dc.statut_retenu ===
                                                                    'redouble'
                                                                        ? 'bg-amber-50 text-amber-700'
                                                                        : 'bg-emerald-50 text-emerald-700'
                                                                }`}
                                                            >
                                                                {
                                                                    dc.decision_conseil
                                                                }
                                                            </span>
                                                        )}

                                                        {dc.solde_impaye_precedent &&
                                                        dc.solde_impaye_precedent >
                                                            0 ? (
                                                            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                                                                <AlertCircle className="size-3" />
                                                                Impayé :{' '}
                                                                {dc.solde_impaye_precedent.toLocaleString(
                                                                    'fr-FR',
                                                                )}{' '}
                                                                FCFA
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                ) : (
                                                    <p className="text-muted-foreground text-xs italic">
                                                        Élève sans antécédent
                                                        d'inscription enregistré
                                                    </p>
                                                )}
                                            </div>

                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                className="text-primary h-8 shrink-0 gap-1 self-end text-xs sm:self-center"
                                            >
                                                Choisir
                                                <ArrowRight className="size-3.5" />
                                            </Button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Fiche de l'élève sélectionné */}
                        {selectedEleve && (
                            <div className="border-border space-y-2.5 rounded-xl border bg-slate-50 p-3.5">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <span className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-emerald-700 uppercase">
                                            <CheckCircle2 className="size-3.5" />
                                            Élève prêt pour la réinscription
                                        </span>
                                        <p className="text-foreground mt-0.5 text-base font-bold">
                                            {selectedEleve.nom_complet}
                                        </p>
                                        <p className="text-muted-foreground font-mono text-xs">
                                            Matricule :{' '}
                                            {selectedEleve.matricule} •{' '}
                                            {selectedEleve.sexe === 'M'
                                                ? 'Garçon'
                                                : selectedEleve.sexe === 'F'
                                                  ? 'Fille'
                                                  : 'Sexe à compléter'}
                                            {selectedEleve.telephone_parent
                                                ? ` • Tél: ${selectedEleve.telephone_parent}`
                                                : ''}
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-8 text-xs"
                                        onClick={() => {
                                            setSelectedEleve(null);
                                            setArrieresAnterieurs('');
                                        }}
                                    >
                                        Changer
                                    </Button>
                                </div>

                                {selectedEleve.derniere_classe && (
                                    <div className="border-border flex flex-col justify-between gap-2 border-t pt-2 text-xs sm:flex-row sm:items-center">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-muted-foreground">
                                                Historique :
                                            </span>
                                            <span className="text-foreground font-semibold">
                                                {
                                                    selectedEleve
                                                        .derniere_classe
                                                        .classe_nom
                                                }{' '}
                                                (
                                                {
                                                    selectedEleve
                                                        .derniere_classe
                                                        .annee_nom
                                                }
                                                )
                                            </span>
                                            {selectedEleve.derniere_classe
                                                .decision_conseil && (
                                                <Badge
                                                    variant="outline"
                                                    className={`text-[11px] font-semibold ${
                                                        selectedEleve
                                                            .derniere_classe
                                                            .statut_retenu ===
                                                        'redouble'
                                                            ? 'border-amber-400 bg-amber-50 text-amber-700'
                                                            : 'border-emerald-400 bg-emerald-50 text-emerald-700'
                                                    }`}
                                                >
                                                    {
                                                        selectedEleve
                                                            .derniere_classe
                                                            .decision_conseil
                                                    }
                                                </Badge>
                                            )}
                                        </div>

                                        {selectedEleve.derniere_classe
                                            .solde_impaye_precedent &&
                                        selectedEleve.derniere_classe
                                            .solde_impaye_precedent > 0 ? (
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-semibold text-rose-600">
                                                    Dette :{' '}
                                                    {selectedEleve.derniere_classe.solde_impaye_precedent.toLocaleString(
                                                        'fr-FR',
                                                    )}{' '}
                                                    FCFA
                                                </span>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="secondary"
                                                    className="h-6 gap-1 bg-rose-100 px-2 text-[10px] text-rose-800 hover:bg-rose-200"
                                                    onClick={() =>
                                                        setArrieresAnterieurs(
                                                            String(
                                                                selectedEleve
                                                                    .derniere_classe
                                                                    ?.solde_impaye_precedent,
                                                            ),
                                                        )
                                                    }
                                                >
                                                    <ArrowRight className="size-3" />
                                                    Reporter
                                                </Button>
                                            </div>
                                        ) : null}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Étape 2 : Choix de la classe et options */}
                        <div className="border-border grid grid-cols-1 gap-4 border-t pt-2 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <Label
                                    htmlFor="target_classe"
                                    className="text-xs font-semibold"
                                >
                                    2. Nouvelle Classe d'Affectation *
                                </Label>
                                <div className="mt-1">
                                    <SearchableSelect
                                        options={classeOptions}
                                        value={targetClasseId}
                                        onValueChange={setTargetClasseId}
                                        placeholder="Sélectionner ou chercher la classe..."
                                        searchPlaceholder="Taper le nom de la classe..."
                                        emptyMessage="Aucune classe trouvée."
                                    />
                                </div>
                            </div>

                            <div>
                                <Label
                                    htmlFor="reinsc_redoublant"
                                    className="text-xs font-semibold"
                                >
                                    Régime de l'Élève
                                </Label>
                                <select
                                    id="reinsc_redoublant"
                                    value={isRedoublant}
                                    onChange={(e) =>
                                        setIsRedoublant(e.target.value)
                                    }
                                    className="border-input bg-background focus:ring-ring mt-1 h-9 w-full rounded-md border px-3 text-sm focus:ring-2 focus:outline-none"
                                >
                                    <option value="0">
                                        Promu (Niveau supérieur)
                                    </option>
                                    <option value="1">
                                        Redoublant (Répète la classe)
                                    </option>
                                </select>
                            </div>

                            <div>
                                <Label
                                    htmlFor="reinsc_statut"
                                    className="text-xs font-semibold"
                                >
                                    Statut de la Réinscription
                                </Label>
                                <select
                                    id="reinsc_statut"
                                    value={statut}
                                    onChange={(e) => setStatut(e.target.value)}
                                    className="border-input bg-background focus:ring-ring mt-1 h-9 w-full rounded-md border px-3 text-sm focus:ring-2 focus:outline-none"
                                >
                                    <option value="validee">
                                        Validée (Officielle - Effectif confirmé)
                                    </option>
                                    <option value="en_attente">
                                        En attente (Pré-inscription)
                                    </option>
                                </select>
                            </div>

                            {/* Report d'arriérés */}
                            <div className="space-y-1 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 sm:col-span-2">
                                <div className="flex items-center justify-between">
                                    <Label
                                        htmlFor="reinsc_arrieres"
                                        className="flex items-center gap-1.5 text-xs font-bold text-amber-900"
                                    >
                                        <Coins className="size-3.5 shrink-0 text-amber-600" />
                                        Arriérés de l'année précédente à
                                        reporter (FCFA)
                                    </Label>
                                    {arrieresAnterieurs &&
                                        Number(arrieresAnterieurs) > 0 && (
                                            <span className="text-xs font-bold text-amber-700">
                                                +{' '}
                                                {Number(
                                                    arrieresAnterieurs,
                                                ).toLocaleString('fr-FR')}{' '}
                                                FCFA
                                            </span>
                                        )}
                                </div>
                                <Input
                                    id="reinsc_arrieres"
                                    type="number"
                                    min={0}
                                    step={500}
                                    value={arrieresAnterieurs}
                                    onChange={(e) =>
                                        setArrieresAnterieurs(e.target.value)
                                    }
                                    placeholder="0 (Laissez vide si pas d'arriérés)"
                                    className="bg-background mt-1 h-8 text-sm font-semibold"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <Label
                                    htmlFor="reinsc_obs"
                                    className="text-xs font-semibold"
                                >
                                    Observations Administratives
                                </Label>
                                <Input
                                    id="reinsc_obs"
                                    value={observations}
                                    onChange={(e) =>
                                        setObservations(e.target.value)
                                    }
                                    placeholder="Remarques particulières (ex: dispense, réorientation...)"
                                    className="mt-1 h-9 text-sm"
                                />
                            </div>
                        </div>

                        {/* Footer responsive avec hiérarchie : Annuler | + Réinscrire & Nouveau | Valider */}
                        <DialogFooter className="border-border flex flex-col-reverse items-stretch justify-between gap-2 border-t pt-3 sm:flex-row sm:items-center">
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => onOpenChange(false)}
                                className="h-9 w-full text-xs sm:w-auto"
                            >
                                Annuler
                            </Button>

                            <div className="flex w-full flex-col items-center gap-2 sm:w-auto sm:flex-row">
                                {/* Bouton Réinscrire et Nouveau (garde la modale ouverte pour le prochain cas) */}
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                disabled={
                                                    loading ||
                                                    !selectedEleve ||
                                                    !targetClasseId
                                                }
                                                onClick={() =>
                                                    handleIndividualSubmit(
                                                        'save_and_new',
                                                    )
                                                }
                                                className="h-9 w-full gap-1.5 border-teal-500/60 text-xs font-medium text-teal-700 hover:bg-teal-50 sm:w-auto"
                                            >
                                                <PlusCircle className="size-3.5 text-teal-600" />
                                                Réinscrire et Nouveau
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent
                                            side="top"
                                            className="text-xs"
                                        >
                                            Valide cette réinscription et
                                            réinitialise l'élève pour réinscrire
                                            le suivant sans fermer la boîte.
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>

                                <Button
                                    type="submit"
                                    disabled={
                                        loading ||
                                        !selectedEleve ||
                                        !targetClasseId
                                    }
                                    className="h-9 w-full gap-2 bg-emerald-600 text-xs text-white hover:bg-emerald-700 sm:w-auto"
                                >
                                    <Check className="size-3.5" />
                                    {loading
                                        ? 'Enregistrement...'
                                        : 'Valider la Réinscription'}
                                </Button>
                            </div>
                        </DialogFooter>
                    </form>
                )}

                {/* ═══════════════════════════════════════════════════════════
                     MODE 2 : RÉINSCRIPTION COLLECTIVE EN LOT (PAR CLASSE)
                     ═══════════════════════════════════════════════════════════ */}
                {mode === 'lot' && (
                    <div className="space-y-4 pt-1">
                        {/* Sélecteurs des deux classes : Source et Cible */}
                        <div className="border-border grid grid-cols-1 gap-4 rounded-xl border bg-slate-50 p-4 sm:grid-cols-2">
                            <div>
                                <Label className="text-foreground flex items-center gap-1.5 text-xs font-semibold">
                                    <School className="size-3.5 text-blue-600" />
                                    1. Classe d'origine (Année précédente) *
                                </Label>
                                <div className="mt-1">
                                    <SearchableSelect
                                        options={classeOptions}
                                        value={batchSourceClasseId}
                                        onValueChange={(val) =>
                                            loadBatchEleves(val)
                                        }
                                        placeholder="Sélectionner la classe source..."
                                        searchPlaceholder="Chercher la classe d'origine..."
                                        emptyMessage="Aucune classe trouvée."
                                    />
                                </div>
                                <p className="text-muted-foreground mt-1 text-[11px]">
                                    Sélectionnez la classe dont vous souhaitez
                                    réinscrire les élèves.
                                </p>
                            </div>

                            <div>
                                <Label className="text-foreground flex items-center gap-1.5 text-xs font-semibold">
                                    <ArrowRight className="size-3.5 text-emerald-600" />
                                    2. Nouvelle Classe de destination *
                                </Label>
                                <div className="mt-1">
                                    <SearchableSelect
                                        options={classeOptions}
                                        value={batchTargetClasseId}
                                        onValueChange={setBatchTargetClasseId}
                                        placeholder="Sélectionner la classe cible..."
                                        searchPlaceholder="Chercher la nouvelle classe..."
                                        emptyMessage="Aucune classe trouvée."
                                    />
                                </div>
                                <p className="text-muted-foreground mt-1 text-[11px]">
                                    Classe d'accueil pour la nouvelle année
                                    scolaire.
                                </p>
                            </div>
                        </div>

                        {/* État de chargement des élèves */}
                        {batchLoading && (
                            <div className="text-muted-foreground flex flex-col items-center justify-center gap-2 py-8">
                                <RefreshCw className="text-primary size-5 animate-spin" />
                                <span className="text-xs">
                                    Chargement des élèves de la classe...
                                </span>
                            </div>
                        )}

                        {/* Liste des élèves de la classe avec cases à cocher */}
                        {!batchLoading && batchEleves.length > 0 && (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between px-1">
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id="select_all_batch"
                                            checked={
                                                eligibleBatchCount > 0 &&
                                                selectedBatchCount ===
                                                    eligibleBatchCount
                                            }
                                            onCheckedChange={(checked) =>
                                                toggleAllBatch(Boolean(checked))
                                            }
                                        />
                                        <Label
                                            htmlFor="select_all_batch"
                                            className="cursor-pointer text-xs font-bold select-none"
                                        >
                                            Tout sélectionner (
                                            {selectedBatchCount}/
                                            {eligibleBatchCount} éligibles)
                                        </Label>
                                    </div>
                                    <span className="text-muted-foreground text-xs">
                                        Total cohorte : {batchEleves.length}{' '}
                                        élève(s)
                                    </span>
                                </div>

                                <div className="border-border divide-border max-h-64 divide-y overflow-y-auto rounded-xl border">
                                    {batchEleves.map((el) => {
                                        return (
                                            <div
                                                key={el.eleve_id}
                                                className={`flex items-center justify-between gap-3 p-2.5 text-xs transition-colors ${
                                                    el.deja_inscrit
                                                        ? 'bg-muted/40 cursor-not-allowed opacity-70'
                                                        : el.is_selected
                                                          ? 'bg-emerald-50/50'
                                                          : 'hover:bg-muted/30'
                                                }`}
                                            >
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <Checkbox
                                                        checked={
                                                            el.is_selected &&
                                                            !el.deja_inscrit
                                                        }
                                                        disabled={
                                                            el.deja_inscrit
                                                        }
                                                        onCheckedChange={(
                                                            chk,
                                                        ) =>
                                                            toggleBatchItem(
                                                                el.eleve_id,
                                                                Boolean(chk),
                                                            )
                                                        }
                                                    />

                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="text-foreground truncate font-bold">
                                                                {el.nom_complet}
                                                            </span>
                                                            <span className="text-muted-foreground font-mono text-[11px]">
                                                                [{el.matricule}]
                                                            </span>
                                                            <span className="text-muted-foreground text-[11px]">
                                                                {el.sexe === 'M'
                                                                    ? 'G'
                                                                    : el.sexe ===
                                                                        'F'
                                                                      ? 'F'
                                                                      : '-'}
                                                            </span>
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                                            {el.decision_conseil && (
                                                                <span
                                                                    className={`py-0.2 rounded px-1.5 text-[10px] font-semibold ${
                                                                        el.statut_retenu ===
                                                                        'redouble'
                                                                            ? 'bg-amber-100 text-amber-800'
                                                                            : 'bg-emerald-100 text-emerald-800'
                                                                    }`}
                                                                >
                                                                    Avis :{' '}
                                                                    {
                                                                        el.decision_conseil
                                                                    }
                                                                </span>
                                                            )}

                                                            {el.solde_impaye_precedent >
                                                                0 && (
                                                                <span className="text-[10px] font-semibold text-rose-600">
                                                                    Dette :{' '}
                                                                    {el.solde_impaye_precedent.toLocaleString(
                                                                        'fr-FR',
                                                                    )}{' '}
                                                                    FCFA
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Actions d'affectation par ligne */}
                                                <div className="flex shrink-0 items-center gap-2">
                                                    {el.deja_inscrit ? (
                                                        <Badge
                                                            variant="secondary"
                                                            className="bg-slate-200 text-[10px]"
                                                        >
                                                            Déjà inscrit{' '}
                                                            {el.classe_actuelle_nom
                                                                ? `(${el.classe_actuelle_nom})`
                                                                : ''}
                                                        </Badge>
                                                    ) : (
                                                        <select
                                                            value={
                                                                el.is_redoublant
                                                                    ? '1'
                                                                    : '0'
                                                            }
                                                            onChange={(e) =>
                                                                toggleBatchRedoublant(
                                                                    el.eleve_id,
                                                                    e.target
                                                                        .value ===
                                                                        '1',
                                                                )
                                                            }
                                                            className="border-input bg-background focus:ring-ring h-7 rounded border px-2 text-[11px] focus:ring-1"
                                                        >
                                                            <option value="0">
                                                                Promu
                                                            </option>
                                                            <option value="1">
                                                                Redoublant
                                                            </option>
                                                        </select>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {!batchLoading &&
                            batchSourceClasseId &&
                            batchEleves.length === 0 && (
                                <div className="text-muted-foreground rounded-xl border border-dashed py-8 text-center text-xs">
                                    Aucun élève trouvé dans cette classe
                                    d'origine.
                                </div>
                            )}

                        {/* Footer responsive pour le mode lot */}
                        <DialogFooter className="border-border flex flex-col-reverse items-stretch justify-between gap-2 border-t pt-3 sm:flex-row sm:items-center">
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => onOpenChange(false)}
                                className="h-9 w-full text-xs sm:w-auto"
                            >
                                Annuler
                            </Button>

                            <Button
                                type="button"
                                onClick={handleBatchSubmit}
                                disabled={
                                    loading ||
                                    selectedBatchCount === 0 ||
                                    !batchTargetClasseId
                                }
                                className="h-9 w-full gap-2 bg-emerald-600 text-xs text-white hover:bg-emerald-700 sm:w-auto"
                            >
                                <CheckCircle2 className="size-4" />
                                {loading
                                    ? 'Réinscription en cours...'
                                    : `Réinscrire les ${selectedBatchCount} élève(s) sélectionné(s)`}
                            </Button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
