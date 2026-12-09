import { Head, Link, router } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import {
    AlertTriangle,
    Award,
    CheckCircle2,
    Clock,
    FileSpreadsheet,
    Layers,
    Plus,
    School,
    TrendingDown,
    TrendingUp,
    Users,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { useTranslation } from '@/contexts/language-context';
import { formatAnneeLabel } from '@/lib/utils';
import {
    getClasseTitulaireLabel,
    type Attribution,
    type AttributionsPageProps,
    type ClasseWithAttributions,
    type EnseignantWithWorkload,
} from '@/types/attribution';
import { ClasseMatrixModal } from './modals/classe-matrix-modal';
import { CreateAttributionModal } from './modals/create-attribution-modal';
import { ProfesseurPrincipalModal } from './modals/professeur-principal-modal';

/**
 * Page principale du Module 9 : Attribution des Classes & Matières (Répartition pédagogique).
 * Conforme au Cahier des Charges Gesco V1.1 (Sections 9.1, 9.2 et 2.7.5).
 *
 * Utilise la bibliothèque TanStack Table (@tanstack/react-table) pour l'affichage
 * universel de la grille des cours et du suivi de la charge horaire des enseignants.
 */
export default function AttributionsIndex({
    anneesScolaires,
    selectedAnneeId,
    etablissements,
    classes,
    enseignants,
    matieres,
    matiereNiveaux,
    stats,
    can,
    filters,
}: AttributionsPageProps) {
    const { t: _t } = useTranslation();

    // Onglet d'affichage : 'classes' | 'enseignants'
    const [activeTab, setActiveTab] = useState<'classes' | 'enseignants'>(
        'classes',
    );

    // États des modales
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [targetClasseForCreate, setTargetClasseForCreate] = useState<
        number | null
    >(null);

    const [isMatrixOpen, setIsMatrixOpen] = useState(false);
    const [selectedClasseForMatrix, setSelectedClasseForMatrix] =
        useState<ClasseWithAttributions | null>(null);

    const [isPPOpen, setIsPPOpen] = useState(false);
    const [selectedClasseForPP, setSelectedClasseForPP] =
        useState<ClasseWithAttributions | null>(null);

    // Attribution à révoquer
    const [attributionToDelete, setAttributionToDelete] =
        useState<Attribution | null>(null);

    // Filtres locaux
    const [filterEtablissement, setFilterEtablissement] = useState<string>(
        String(filters?.etablissement_id || 'all'),
    );
    const [filterCharge, setFilterCharge] = useState<string>('all');

    // Année scolaire activement sélectionnée
    const selectedAnneeObj = useMemo(() => {
        return anneesScolaires.find(
            (a) => String(a.id) === String(selectedAnneeId),
        );
    }, [anneesScolaires, selectedAnneeId]);

    /**
     * Changement d'établissement scolaire via rechargement Inertia.
     */
    const handleEtablissementChange = (newEtab: string) => {
        setFilterEtablissement(newEtab);
        router.get(
            '/administration/attributions',
            {
                annee_scolaire_id: selectedAnneeId,
                etablissement_id: newEtab !== 'all' ? newEtab : undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    /**
     * Changement d'année scolaire via rechargement Inertia.
     */
    const handleAnneeChange = (newAnneeId: string) => {
        router.get(
            '/administration/attributions',
            {
                annee_scolaire_id: newAnneeId,
                etablissement_id:
                    filterEtablissement !== 'all'
                        ? filterEtablissement
                        : undefined,
            },
            { preserveState: true },
        );
    };

    /**
     * Filtrage des classes.
     */
    const filteredClasses = useMemo(() => {
        return classes.filter((c) => {
            if (filterEtablissement !== 'all') {
                const etabId =
                    c.etablissement_id ??
                    c.niveau?.cycle?.section?.etablissement?.id;
                if (String(etabId) !== String(filterEtablissement))
                    return false;
            }
            return true;
        });
    }, [classes, filterEtablissement]);

    /**
     * Filtrage des enseignants selon la charge de travail et l'établissement.
     */
    const filteredEnseignants = useMemo(() => {
        return enseignants.filter((e) => {
            if (filterEtablissement !== 'all') {
                const etabId = e.etablissement?.id;
                // Si l'enseignant est rattaché à un campus différent, on filtre
                if (etabId && String(etabId) !== String(filterEtablissement)) {
                    return false;
                }
            }
            if (filterCharge !== 'all' && e.statut_charge !== filterCharge) {
                return false;
            }
            return true;
        });
    }, [enseignants, filterEtablissement, filterCharge]);

    /**
     * Révocation confirmée d'une attribution.
     */
    const handleConfirmDeleteAttribution = () => {
        if (!attributionToDelete) return;

        router.delete(
            `/administration/attributions/${attributionToDelete.id}`,
            {
                onSuccess: () => {
                    toast.success('Attribution révoquée avec succès !', {
                        description: "L'enseignant a été dissocié de ce cours.",
                        position: 'top-right',
                        className:
                            'bg-emerald-600 text-white border-emerald-700',
                    });
                    setAttributionToDelete(null);
                },
                onError: () => {
                    toast.error(
                        "Erreur lors de la révocation de l'attribution",
                        {
                            position: 'top-right',
                        },
                    );
                },
            },
        );
    };

    // ==========================================
    // COLONNES TANSTACK TABLE - VUE PAR CLASSE
    // ==========================================
    const classeColumns = useMemo<ColumnDef<ClasseWithAttributions>[]>(() => {
        return [
            {
                accessorKey: 'nom',
                header: () => (
                    <span className="text-xs font-semibold">
                        Classe & Niveau
                    </span>
                ),
                cell: ({ row }) => {
                    const c = row.original;
                    return (
                        <div>
                            <span className="text-foreground block text-sm font-bold">
                                {c.nom}
                            </span>
                            <div className="text-muted-foreground mt-0.5 flex items-center gap-2 text-xs">
                                <span className="bg-muted rounded border px-1.5 py-0.5 font-mono text-[11px]">
                                    {c.code}
                                </span>
                                <span>•</span>
                                <span>{c.niveau?.nom}</span>
                                {c.serie && (
                                    <>
                                        <span>•</span>
                                        <span className="font-medium text-teal-600">
                                            Série {c.serie}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                },
            },
            {
                id: 'professeur_principal',
                header: () => (
                    <span className="text-xs font-semibold">
                        Titulaire de Classe
                    </span>
                ),
                cell: ({ row }) => {
                    const c = row.original;
                    const titulaireLabel = getClasseTitulaireLabel(c);
                    if (c.professeur_principal) {
                        return (
                            <button
                                type="button"
                                onClick={() => {
                                    if (can.manage) {
                                        setSelectedClasseForPP(c);
                                        setIsPPOpen(true);
                                    }
                                }}
                                className={`group flex items-center gap-2 rounded-lg p-1.5 text-left transition-colors ${
                                    can.manage
                                        ? 'cursor-pointer hover:bg-amber-50'
                                        : ''
                                }`}
                                title={
                                    can.manage
                                        ? `Cliquer pour modifier le ${titulaireLabel.toLowerCase()} de cette classe`
                                        : undefined
                                }
                            >
                                <Award className="size-4 shrink-0 text-amber-600 transition-transform group-hover:scale-110" />
                                <div className="text-xs">
                                    <span className="text-foreground block font-semibold group-hover:text-amber-700">
                                        {c.professeur_principal.nom}{' '}
                                        {c.professeur_principal.prenom}
                                    </span>
                                    <span className="text-muted-foreground font-mono text-[11px]">
                                        {c.professeur_principal.matricule} •{' '}
                                        {titulaireLabel}
                                    </span>
                                </div>
                            </button>
                        );
                    }
                    return (
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedClasseForPP(c);
                                setIsPPOpen(true);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-amber-600 hover:underline"
                        >
                            <Plus className="size-3" /> Désigner (
                            {titulaireLabel})
                        </button>
                    );
                },
            },
            {
                id: 'couverture_cours',
                header: () => (
                    <span className="text-xs font-semibold">
                        Couverture des Cours
                    </span>
                ),
                cell: ({ row }) => {
                    const c = row.original;
                    const niveauId = c.niveau_id;
                    const serie = c.serie;

                    // Matières requises d'après la grille des coefficients
                    const requiredMatieres = matiereNiveaux.filter((mn) => {
                        return (
                            mn.niveau_id === niveauId &&
                            (mn.serie === 'Toutes' ||
                                empty(mn.serie) ||
                                mn.serie === serie)
                        );
                    });

                    const totalRequired = requiredMatieres.length;
                    const assignedSubjectIds = c.attributions.map(
                        (a) => a.matiere_id,
                    );
                    const assignedCount = requiredMatieres.filter((mn) =>
                        assignedSubjectIds.includes(mn.matiere_id),
                    ).length;

                    const percent =
                        totalRequired > 0
                            ? Math.round((assignedCount / totalRequired) * 100)
                            : 100;

                    return (
                        <div className="w-40 space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-foreground font-medium">
                                    {assignedCount} / {totalRequired} matières
                                </span>
                                <span
                                    className={`text-xs font-bold ${percent === 100 ? 'text-emerald-600' : 'text-amber-600'}`}
                                >
                                    {percent}%
                                </span>
                            </div>
                            <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                                <div
                                    className={`h-full transition-all ${percent === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                    style={{ width: `${percent}%` }}
                                />
                            </div>
                        </div>
                    );
                },
            },
            {
                id: 'volume_total',
                header: () => (
                    <span className="text-xs font-semibold">Total Heures</span>
                ),
                cell: ({ row }) => {
                    const totalHours = row.original.attributions.reduce(
                        (sum, a) => sum + Number(a.volume_horaire_reel),
                        0,
                    );
                    return (
                        <Badge
                            variant="outline"
                            className="text-xs font-semibold"
                        >
                            <Clock className="text-muted-foreground mr-1 size-3" />
                            {totalHours.toFixed(1)} h / sem.
                        </Badge>
                    );
                },
            },
            {
                id: 'actions',
                header: () => (
                    <div className="pr-2 text-right text-xs font-semibold">
                        Actions
                    </div>
                ),
                cell: ({ row }) => {
                    const c = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1.5">
                            {/* Bouton vers la page dédiée de la grille de classe */}
                            <Link
                                href={`/administration/attributions/grille?classe_id=${c.id}&annee_scolaire_id=${selectedAnneeId}`}
                                className="inline-flex h-8 cursor-pointer items-center justify-center rounded-md border border-teal-200 px-2.5 text-xs font-semibold text-teal-700 shadow-2xs transition-colors hover:bg-teal-50"
                            >
                                <Layers className="mr-1 size-3.5 text-teal-600" />
                                Grille Classe
                            </Link>

                            {/* Bouton Affecter un cours rapide */}
                            {can.manage && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => {
                                        setTargetClasseForCreate(c.id);
                                        setIsCreateOpen(true);
                                    }}
                                    title="Ajouter un cours dans cette classe"
                                    className="text-muted-foreground hover:text-foreground size-8 cursor-pointer rounded-lg"
                                >
                                    <Plus className="size-4" />
                                </Button>
                            )}
                        </div>
                    );
                },
            },
        ];
    }, [matiereNiveaux, can]);

    // ==========================================
    // COLONNES TANSTACK TABLE - VUE PAR ENSEIGNANT
    // ==========================================
    const enseignantColumns = useMemo<
        ColumnDef<EnseignantWithWorkload>[]
    >(() => {
        return [
            {
                accessorKey: 'nom_complet',
                header: () => (
                    <span className="text-xs font-semibold">Enseignant</span>
                ),
                cell: ({ row }) => {
                    const e = row.original;
                    return (
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-8 items-center justify-center rounded-full border border-teal-200 bg-teal-100 text-xs font-bold text-teal-700">
                                {e.nom.slice(0, 1)}
                                {e.prenom ? e.prenom.slice(0, 1) : ''}
                            </div>
                            <div>
                                <span className="text-foreground block text-xs font-semibold">
                                    {e.nom} {e.prenom}
                                </span>
                                <div className="text-muted-foreground flex items-center gap-1.5 text-[11px]">
                                    <span className="bg-muted rounded border px-1 font-mono">
                                        {e.matricule}
                                    </span>
                                    {e.specialite && (
                                        <>
                                            <span>•</span>
                                            <span>{e.specialite}</span>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'departement.nom',
                header: () => (
                    <span className="text-xs font-semibold">
                        Département & Campus
                    </span>
                ),
                cell: ({ row }) => {
                    const e = row.original;
                    return (
                        <div className="space-y-0.5 text-xs">
                            <span className="text-foreground block max-w-37.5 truncate font-medium">
                                {e.departement ? (
                                    e.departement.nom
                                ) : (
                                    <em className="text-muted-foreground">
                                        Aucun département
                                    </em>
                                )}
                            </span>
                            <span className="text-muted-foreground block max-w-37.5 truncate text-[11px]">
                                {e.etablissement ? e.etablissement.nom : '-'}
                            </span>
                        </div>
                    );
                },
            },
            {
                id: 'comparatif_charge',
                header: () => (
                    <span className="text-xs font-semibold">
                        Charge Horaire (H. Réelles / Quota)
                    </span>
                ),
                cell: ({ row }) => {
                    const e = row.original;
                    return (
                        <div className="space-y-1">
                            <div className="flex items-baseline gap-1 text-xs">
                                <strong className="text-foreground text-sm font-bold">
                                    {e.heures_attribuees.toFixed(1)} h
                                </strong>
                                <span className="text-muted-foreground text-xs">
                                    / {e.volume_horaire_hebdo} h légal
                                </span>
                            </div>

                            {/* Badge d'écart */}
                            {e.ecart !== 0 ? (
                                <span
                                    className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${
                                        e.ecart > 0
                                            ? 'text-amber-600'
                                            : 'text-rose-600'
                                    }`}
                                >
                                    {e.ecart > 0 ? (
                                        <>
                                            <TrendingUp className="size-3" /> +
                                            {e.ecart.toFixed(1)} h (Surcharge)
                                        </>
                                    ) : (
                                        <>
                                            <TrendingDown className="size-3" />{' '}
                                            {e.ecart.toFixed(1)} h (Sous-charge)
                                        </>
                                    )}
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-600">
                                    <CheckCircle2 className="size-3" />{' '}
                                    Équilibré (100%)
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'statut_charge',
                header: () => (
                    <span className="text-xs font-semibold">Statut</span>
                ),
                cell: ({ row }) => {
                    const status = row.original.statut_charge;
                    if (status === 'surcharge') {
                        return (
                            <Badge className="border-amber-200 bg-amber-50 text-[11px] font-medium text-amber-700">
                                Surcharge (Vacations)
                            </Badge>
                        );
                    }
                    if (status === 'sous_charge') {
                        return (
                            <Badge className="border-rose-200 bg-rose-50 text-[11px] font-medium text-rose-700">
                                Sous-charge
                            </Badge>
                        );
                    }
                    return (
                        <Badge className="border-emerald-200 bg-emerald-50 text-[11px] font-medium text-emerald-700">
                            Équilibré
                        </Badge>
                    );
                },
            },
            {
                id: 'cours_dispenses',
                header: () => (
                    <span className="text-xs font-semibold">
                        Classes & Disciplines
                    </span>
                ),
                cell: ({ row }) => {
                    const attributions = row.original.attributions;
                    if (attributions.length === 0) {
                        return (
                            <span className="text-muted-foreground/60 text-xs italic">
                                Aucun cours affecté
                            </span>
                        );
                    }
                    return (
                        <div className="flex max-w-70 flex-wrap gap-1 whitespace-normal">
                            {attributions.map((a) => (
                                <div
                                    key={a.id}
                                    className="bg-muted text-foreground inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium"
                                >
                                    <span className="font-bold text-teal-600">
                                        {a.classe?.code || 'CL'}
                                    </span>
                                    <span>:</span>
                                    <span className="max-w-17.5 truncate">
                                        {a.matiere?.code || 'DISC'}
                                    </span>
                                    <span className="text-muted-foreground">
                                        ({Number(a.volume_horaire_reel)}h)
                                    </span>
                                    {can.delete && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setAttributionToDelete(a)
                                            }
                                            title="Révoquer ce cours"
                                            className="text-muted-foreground ml-0.5 cursor-pointer rounded p-0.5 hover:text-rose-600"
                                        >
                                            <X className="size-3" />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    );
                },
            },
        ];
    }, [can]);

    return (
        <>
            <Head title="Attribution des Classes & Matières - Administration" />

            {/* Conteneur principal plein écran fluide et responsive sans contrainte artificielle de largeur */}
            <div className="flex h-full w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* EN-TÊTE PRINCIPAL */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className="shrink-0 rounded-xl border border-teal-200 bg-teal-50 p-2.5 text-teal-600">
                                <Layers className="size-7" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
                                    Attribution des Classes & Matières
                                </h1>
                                <p className="text-muted-foreground mt-0.5 text-xs sm:text-sm">
                                    Répartition pédagogique des cours, gestion
                                    des charges horaires et professeurs
                                    principaux.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* SÉLECTEUR D'ANNÉE SCOLAIRE CONCIS AVEC INDICATEUR SCINTILLANT */}
                    <div className="flex flex-wrap items-center gap-2.5">
                        <Select
                            value={String(selectedAnneeId)}
                            onValueChange={handleAnneeChange}
                        >
                            <SelectTrigger className="border-input bg-background focus:ring-ring h-9 w-auto min-w-[135px] cursor-pointer gap-2 px-3 text-xs font-semibold focus:ring-2 focus:outline-none">
                                {selectedAnneeObj?.is_current && (
                                    <span
                                        className="relative flex h-2 w-2 shrink-0"
                                        title="Année scolaire active"
                                    >
                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-xs shadow-emerald-500/50"></span>
                                    </span>
                                )}
                                <SelectValue placeholder="Année">
                                    {selectedAnneeObj
                                        ? formatAnneeLabel(
                                              selectedAnneeObj.nom,
                                              selectedAnneeObj.code,
                                              selectedAnneeObj.session,
                                          )
                                        : undefined}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {anneesScolaires.map((a) => (
                                    <SelectItem
                                        key={a.id}
                                        value={String(a.id)}
                                        className="text-xs"
                                    >
                                        <div className="flex items-center gap-2">
                                            {a.is_current && (
                                                <span className="relative flex h-2 w-2 shrink-0">
                                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
                                                </span>
                                            )}
                                            <span>
                                                {formatAnneeLabel(
                                                    a.nom,
                                                    a.code,
                                                    a.session,
                                                )}
                                            </span>
                                            {a.is_current && (
                                                <Badge
                                                    variant="outline"
                                                    className="border-emerald-300 bg-emerald-50 px-1 py-0 text-[10px] text-emerald-700"
                                                >
                                                    Active
                                                </Badge>
                                            )}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Bouton vers la page dédiée de la grille de classe */}
                        <Link
                            href={`/administration/attributions/grille?annee_scolaire_id=${selectedAnneeId}`}
                            className="inline-flex h-9 items-center justify-center rounded-md border border-teal-200 bg-teal-50/50 px-3 text-xs font-semibold text-teal-700 shadow-2xs transition-colors hover:bg-teal-100/60"
                        >
                            <FileSpreadsheet className="mr-1.5 size-4 text-teal-600" />
                            Grille par classe
                        </Link>

                        {can.manage && (
                            <Button
                                type="button"
                                onClick={() => {
                                    setTargetClasseForCreate(null);
                                    setIsCreateOpen(true);
                                }}
                                className="cursor-pointer bg-teal-600 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 sm:text-sm"
                            >
                                <Plus className="mr-1.5 size-4" />
                                Affecter un cours
                            </Button>
                        )}
                    </div>
                </div>

                {/* KPI SYNTHÈSE STATISTIQUE (1 col <400px, 2 cols mobile, 3 cols tablette, 6 cols grand écran) */}
                <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">
                    {/* Taux de couverture */}
                    <div className="bg-card space-y-1 rounded-xl border p-4 shadow-xs">
                        <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
                            Couverture Cours
                        </span>
                        <div className="flex items-baseline justify-between">
                            <span
                                className={`text-2xl font-bold ${stats.tauxCouverture === 100 ? 'text-emerald-600' : 'text-amber-600'}`}
                            >
                                {stats.tauxCouverture}%
                            </span>
                            <CheckCircle2 className="size-4 text-emerald-600" />
                        </div>
                    </div>

                    {/* Total attributions */}
                    <div className="bg-card space-y-1 rounded-xl border p-4 shadow-xs">
                        <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
                            Cours Attribués
                        </span>
                        <div className="flex items-baseline justify-between">
                            <span className="text-foreground text-2xl font-bold">
                                {stats.totalAttributions}
                            </span>
                            <Layers className="text-muted-foreground size-4" />
                        </div>
                    </div>

                    {/* Enseignants mobilisés */}
                    <div className="bg-card space-y-1 rounded-xl border p-4 shadow-xs">
                        <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
                            Mobilisés
                        </span>
                        <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-bold text-teal-600">
                                {stats.enseignantsMobilises}{' '}
                                <span className="text-muted-foreground text-xs">
                                    / {stats.totalEnseignants}
                                </span>
                            </span>
                            <Users className="size-4 text-teal-600" />
                        </div>
                    </div>

                    {/* Heures réelles totales */}
                    <div className="bg-card space-y-1 rounded-xl border p-4 shadow-xs">
                        <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
                            Heures Totales
                        </span>
                        <div className="flex items-baseline justify-between">
                            <span className="text-foreground text-2xl font-bold">
                                {Number(stats.heuresTotalesReelles).toFixed(0)}{' '}
                                h
                            </span>
                            <Clock className="text-muted-foreground size-4" />
                        </div>
                    </div>

                    {/* Surcharge / Heures sup */}
                    <div className="bg-card space-y-1 rounded-xl border p-4 shadow-xs">
                        <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
                            En Surcharge
                        </span>
                        <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-bold text-amber-600">
                                {stats.enseignantsSurcharge}
                            </span>
                            <TrendingUp className="size-4 text-amber-600" />
                        </div>
                    </div>

                    {/* Sous-charge */}
                    <div className="bg-card space-y-1 rounded-xl border p-4 shadow-xs">
                        <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
                            En Sous-charge
                        </span>
                        <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-bold text-rose-600">
                                {stats.enseignantsSousCharge}
                            </span>
                            <TrendingDown className="size-4 text-rose-600" />
                        </div>
                    </div>
                </div>

                {/* ONGLETS DE NAVIGATION AVEC DÉFILEMENT HORIZONTAL SUR PETITS ÉCRANS */}
                <div className="flex max-w-full scrollbar-none items-center gap-2 overflow-x-auto border-b">
                    <button
                        type="button"
                        onClick={() => setActiveTab('classes')}
                        className={`flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 pb-3 text-xs font-semibold whitespace-nowrap transition-colors sm:px-4 sm:text-sm ${
                            activeTab === 'classes'
                                ? 'border-teal-600 text-teal-600'
                                : 'text-muted-foreground hover:text-foreground border-transparent'
                        }`}
                    >
                        <School className="size-4 shrink-0" />
                        <span>Vue par Classe ({classes.length})</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('enseignants')}
                        className={`flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 pb-3 text-xs font-semibold whitespace-nowrap transition-colors sm:px-4 sm:text-sm ${
                            activeTab === 'enseignants'
                                ? 'border-teal-600 text-teal-600'
                                : 'text-muted-foreground hover:text-foreground border-transparent'
                        }`}
                    >
                        <Users className="size-4 shrink-0" />
                        <span>
                            Vue par Enseignant (Charges horaires) (
                            {enseignants.length})
                        </span>
                    </button>
                </div>

                {/* CONTENU ONGLET 1 : VUE PAR CLASSE */}
                {activeTab === 'classes' && (
                    <div className="space-y-4">
                        <DataTable
                            columns={classeColumns}
                            data={filteredClasses}
                            searchPlaceholder="Rechercher une classe, un niveau..."
                            initialPageSize={20}
                            filterSlot={
                                <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
                                    <div className="w-full min-w-0 sm:w-56">
                                        <SearchableSelect
                                            options={[
                                                {
                                                    value: 'all',
                                                    label: 'Tous les campus',
                                                },
                                                ...etablissements.map((e) => ({
                                                    value: String(e.id),
                                                    label: e.nom,
                                                    description: e.code,
                                                })),
                                            ]}
                                            value={filterEtablissement}
                                            onValueChange={(val) =>
                                                handleEtablissementChange(
                                                    val || 'all',
                                                )
                                            }
                                            placeholder="Établissement"
                                            searchPlaceholder="Rechercher un établissement..."
                                            emptyMessage="Aucun établissement trouvé."
                                            className="bg-card h-9 text-xs font-normal"
                                        />
                                    </div>
                                </div>
                            }
                        />
                    </div>
                )}

                {/* CONTENU ONGLET 2 : VUE PAR ENSEIGNANT */}
                {activeTab === 'enseignants' && (
                    <div className="space-y-4">
                        <DataTable
                            columns={enseignantColumns}
                            data={filteredEnseignants}
                            searchPlaceholder="Rechercher un enseignant, matricule..."
                            initialPageSize={20}
                            filterSlot={
                                <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
                                    <div className="w-full min-w-0 sm:w-56">
                                        <SearchableSelect
                                            options={[
                                                {
                                                    value: 'all',
                                                    label: 'Tous les campus',
                                                },
                                                ...etablissements.map((e) => ({
                                                    value: String(e.id),
                                                    label: e.nom,
                                                    description: e.code,
                                                })),
                                            ]}
                                            value={filterEtablissement}
                                            onValueChange={(val) =>
                                                handleEtablissementChange(
                                                    val || 'all',
                                                )
                                            }
                                            placeholder="Établissement"
                                            searchPlaceholder="Rechercher un établissement..."
                                            emptyMessage="Aucun établissement trouvé."
                                            className="bg-card h-9 text-xs font-normal"
                                        />
                                    </div>

                                    <Select
                                        value={filterCharge}
                                        onValueChange={setFilterCharge}
                                    >
                                        <SelectTrigger className="bg-card h-9 w-full text-xs sm:w-40">
                                            <SelectValue placeholder="Charge horaire" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">
                                                Toutes charges
                                            </SelectItem>
                                            <SelectItem value="surcharge">
                                                En surcharge
                                            </SelectItem>
                                            <SelectItem value="equilibre">
                                                Équilibré
                                            </SelectItem>
                                            <SelectItem value="sous_charge">
                                                En sous-charge
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            }
                        />
                    </div>
                )}
            </div>

            {/* MODALE D'AFFECTATION INDIVIDUELLE */}
            <CreateAttributionModal
                isOpen={isCreateOpen}
                onClose={() => setIsCreateOpen(false)}
                anneeScolaireId={selectedAnneeId}
                classes={classes}
                enseignants={enseignants}
                matieres={matieres}
                matiereNiveaux={matiereNiveaux}
                initialClasseId={targetClasseForCreate}
            />

            {/* MODALE MATRICE DE CLASSE */}
            <ClasseMatrixModal
                classe={selectedClasseForMatrix}
                isOpen={isMatrixOpen}
                onClose={() => {
                    setIsMatrixOpen(false);
                    setSelectedClasseForMatrix(null);
                }}
                anneeScolaireId={selectedAnneeId}
                enseignants={enseignants}
                matieres={matieres}
                matiereNiveaux={matiereNiveaux}
            />

            {/* MODALE PROFESSEUR PRINCIPAL */}
            <ProfesseurPrincipalModal
                classe={selectedClasseForPP}
                isOpen={isPPOpen}
                onClose={() => {
                    setIsPPOpen(false);
                    setSelectedClasseForPP(null);
                }}
                enseignants={enseignants}
            />

            {/* CONFIRMATION DE RÉVOCATION D'ATTRIBUTION */}
            <Dialog
                open={!!attributionToDelete}
                onOpenChange={(open) => !open && setAttributionToDelete(null)}
            >
                <DialogContent className="max-h-[90vh] w-[95vw] overflow-y-auto p-4 sm:max-w-md sm:p-6">
                    <DialogHeader>
                        <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                            <AlertTriangle className="size-5" />
                        </div>
                        <DialogTitle className="text-foreground text-base font-bold sm:text-lg">
                            Révoquer cette attribution de cours ?
                        </DialogTitle>
                        <DialogDescription className="text-muted-foreground mt-1 text-xs">
                            Voulez-vous retirer{' '}
                            <strong className="text-foreground">
                                {attributionToDelete?.personnel?.nom}{' '}
                                {attributionToDelete?.personnel?.prenom}
                            </strong>{' '}
                            de la matière{' '}
                            <strong className="text-foreground">
                                {attributionToDelete?.matiere?.nom}
                            </strong>{' '}
                            dans la classe{' '}
                            <strong className="text-foreground">
                                {attributionToDelete?.classe?.nom}
                            </strong>{' '}
                            ?
                            <br />
                            Cette action révoquera l'attribution. Les notes déjà
                            saisies resteront enregistrées.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setAttributionToDelete(null)}
                            className="w-full cursor-pointer sm:w-auto"
                        >
                            Annuler
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleConfirmDeleteAttribution}
                            className="w-full cursor-pointer font-semibold sm:w-auto"
                        >
                            Confirmer la révocation
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

/**
 * Fil d'Ariane (Breadcrumbs) pour la page d'attribution des cours.
 */
AttributionsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Attributions de Cours',
            href: '/administration/attributions',
        },
    ],
};

function empty(val: any): boolean {
    return val === null || val === undefined || val === '';
}
