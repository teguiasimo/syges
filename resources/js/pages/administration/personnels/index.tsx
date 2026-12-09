import { Head, Link, router } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import {
    AlertTriangle,
    BookOpen,
    Briefcase,
    Edit2,
    Eye,
    GraduationCap,
    KeyRound,
    Phone,
    Printer,
    RefreshCw,
    Trash2,
    UserCheck,
    UserPlus,
    Users,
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
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { useTranslation } from '@/contexts/language-context';
import { getAvatarStyle } from '@/lib/utils';
import type {
    Departement,
    Personnel,
    PersonnelPageProps,
} from '@/types/personnel';
import { DepartementModal } from './modals/departement-modal';
import { EditPersonnelModal } from './modals/edit-personnel-modal';
import { PersonnelDetailDrawer } from './modals/personnel-detail-drawer';

/**
 * Fonctions types prédéfinies pour le filtre.
 */
const FONCTIONS_LISTE = [
    'Directeur',
    'Directrice',
    'Enseignant',
    'Maître',
    'Maîtresse',
    'Directeur des Études',
    'Censeur',
    'Surveillant Général',
    'Économe / Comptable',
    'Secrétaire',
    'Documentaliste / Bibliothécaire',
    'Autre',
];

/**
 * Statuts possibles pour le filtre et le changement rapide.
 */
const STATUTS_LISTE = [
    'Actif',
    'En congé',
    'Suspendu',
    'Démissionnaire',
    'Retraité',
    'Licencié',
];

/**
 * Page principale du Module 8 : Personnel & Ressources Humaines (RH).
 * Conforme au Cahier des Charges Gesco V1.1 (Sections 8.1, 8.2, 8.3).
 *
 * Utilise la bibliothèque TanStack Table (@tanstack/react-table) pour l'affichage
 * universel des registres du personnel et des départements pédagogiques.
 */
export default function PersonnelsIndex({
    personnels,
    departements,
    etablissements,
    availableUsers,
    roles: _roles,
    stats,
    can,
    filters: initialFilters,
}: PersonnelPageProps) {
    const { t: _t } = useTranslation();

    // Onglet actif : 'personnel' | 'departements'
    const [activeTab, setActiveTab] = useState<'personnel' | 'departements'>(
        'personnel',
    );

    // États d'ouverture des modales
    const [isEditPersonnelOpen, setIsEditPersonnelOpen] = useState(false);
    const [selectedPersonnelForEdit, setSelectedPersonnelForEdit] =
        useState<Personnel | null>(null);

    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [selectedPersonnelForDetail, setSelectedPersonnelForDetail] =
        useState<Personnel | null>(null);

    const [isDepartementModalOpen, setIsDepartementModalOpen] = useState(false);
    const [selectedDepartementForEdit, setSelectedDepartementForEdit] =
        useState<Departement | null>(null);

    // Modale de changement de statut rapide
    const [personnelToToggleStatus, setPersonnelToToggleStatus] =
        useState<Personnel | null>(null);
    const [newStatusValue, setNewStatusValue] = useState<string>('Actif');

    // Modales de suppression / archivage
    const [personnelToDelete, setPersonnelToDelete] =
        useState<Personnel | null>(null);
    const [departementToDelete, setDepartementToDelete] =
        useState<Departement | null>(null);

    // Filtres d'affichage locaux
    const [filterEtablissement, setFilterEtablissement] = useState<string>(
        initialFilters?.etablissement_id || 'all',
    );
    const [filterDepartement, setFilterDepartement] = useState<string>(
        initialFilters?.departement_id || 'all',
    );
    const [filterFonction, setFilterFonction] = useState<string>(
        initialFilters?.fonction || 'all',
    );
    const [filterContrat, setFilterContrat] = useState<string>(
        initialFilters?.contrat || 'all',
    );
    const [filterStatut, setFilterStatut] = useState<string>(
        initialFilters?.statut || 'all',
    );

    /**
     * Rang hiérarchique protocolaire pour l'ordonnancement du registre du personnel :
     * 1. Chef d'Établissement (Directeur, Proviseur, Principal)
     * 2. Administration (Directeur des Études, Censeur, Surveillant Général, Intendant, Économe, Secrétaire...)
     * 3. Corps enseignant (Professeurs / Enseignants)
     * 4. Personnel d'appui et services (Documentaliste, Infirmière, Gardien, Agent d'entretien...)
     */
    const getHierarchyRank = (
        fonction: string,
        isEnseignant: boolean,
    ): number => {
        const f = (fonction || '').toLowerCase().trim();
        if (
            (f.includes('directeur') &&
                !f.includes('études') &&
                !f.includes('etudes') &&
                !f.includes('adjoint')) ||
            (f.includes('directrice') &&
                !f.includes('études') &&
                !f.includes('etudes') &&
                !f.includes('adjoint')) ||
            f.includes('proviseur') ||
            f.includes('principal') ||
            f.includes("chef d'établissement") ||
            f.includes('chef d’établissement')
        ) {
            return 1;
        }
        if (
            f.includes('études') ||
            f.includes('etudes') ||
            f.includes('censeur') ||
            f.includes('surveillant') ||
            f.includes('intendant') ||
            f.includes('économe') ||
            f.includes('econome') ||
            f.includes('secrétaire') ||
            f.includes('secretaire') ||
            f.includes('comptable')
        ) {
            return 2;
        }
        if (
            isEnseignant ||
            f.includes('enseignant') ||
            f.includes('professeur') ||
            f.includes('maître') ||
            f.includes('maitre') ||
            f.includes('maîtresse') ||
            f.includes('maitresse')
        ) {
            return 3;
        }
        return 4;
    };

    /**
     * Application des filtres côté client pour une réactivité instantanée avec respect strict de l'ordre hiérarchique.
     */
    const filteredPersonnels = useMemo(() => {
        const list = personnels.filter((p) => {
            if (
                filterEtablissement !== 'all' &&
                String(p.etablissement_id) !== filterEtablissement
            ) {
                return false;
            }
            if (filterDepartement !== 'all') {
                if (filterDepartement === 'none' && p.departement_id !== null)
                    return false;
                if (
                    filterDepartement !== 'none' &&
                    String(p.departement_id) !== filterDepartement
                )
                    return false;
            }
            if (
                filterFonction !== 'all' &&
                p.fonction_principale !== filterFonction
            ) {
                return false;
            }
            if (filterContrat !== 'all' && p.type_contrat !== filterContrat) {
                return false;
            }
            if (filterStatut !== 'all' && p.statut !== filterStatut) {
                return false;
            }
            return true;
        });

        return list.slice().sort((a, b) => {
            const rankA = getHierarchyRank(
                a.fonction_principale,
                Boolean(a.is_enseignant),
            );
            const rankB = getHierarchyRank(
                b.fonction_principale,
                Boolean(b.is_enseignant),
            );
            if (rankA !== rankB) return rankA - rankB;
            return a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' });
        });
    }, [
        personnels,
        filterEtablissement,
        filterDepartement,
        filterFonction,
        filterContrat,
        filterStatut,
    ]);

    /**
     * Réinitialisation de l'ensemble des filtres.
     */
    const handleResetFilters = () => {
        setFilterEtablissement('all');
        setFilterDepartement('all');
        setFilterFonction('all');
        setFilterContrat('all');
        setFilterStatut('all');
    };

    /**
     * Confirmation de changement de statut du personnel.
     */
    const handleConfirmStatusChange = () => {
        if (!personnelToToggleStatus) return;

        router.patch(
            `/administration/personnels/${personnelToToggleStatus.id}/toggle-status`,
            { statut: newStatusValue },
            {
                onSuccess: () => {
                    toast.success('Statut mis à jour !', {
                        description: `Le statut de ${personnelToToggleStatus.nom} a été basculé sur "${newStatusValue}".`,
                        position: 'top-right',
                        className:
                            'bg-emerald-600 text-white border-emerald-700',
                    });
                    setPersonnelToToggleStatus(null);
                },
                onError: () => {
                    toast.error('Erreur lors du changement de statut', {
                        position: 'top-right',
                    });
                },
            },
        );
    };

    /**
     * Confirmation d'archivage / suppression de la fiche d'un personnel.
     */
    const handleConfirmDeletePersonnel = () => {
        if (!personnelToDelete) return;

        router.delete(`/administration/personnels/${personnelToDelete.id}`, {
            onSuccess: () => {
                toast.success('Fiche archivée avec succès !', {
                    description: `Le membre du personnel ${personnelToDelete.nom} a été archivé.`,
                    position: 'top-right',
                    className: 'bg-emerald-600 text-white border-emerald-700',
                });
                setPersonnelToDelete(null);
            },
            onError: () => {
                toast.error("Impossible d'archiver ce personnel", {
                    position: 'top-right',
                });
            },
        });
    };

    /**
     * Confirmation de suppression d'un département pédagogique.
     */
    const handleConfirmDeleteDepartement = () => {
        if (!departementToDelete) return;

        router.delete(
            `/administration/personnels/departements/${departementToDelete.id}`,
            {
                onSuccess: () => {
                    toast.success('Département supprimé avec succès !', {
                        description: `Le département ${departementToDelete.nom} a été retiré.`,
                        position: 'top-right',
                        className:
                            'bg-emerald-600 text-white border-emerald-700',
                    });
                    setDepartementToDelete(null);
                },
                onError: () => {
                    toast.error('Impossible de supprimer ce département', {
                        position: 'top-right',
                    });
                },
            },
        );
    };

    // ==========================================
    // DÉFINITION DES COLONNES TANSTACK TABLE - PERSONNEL
    // ==========================================
    const personnelColumns = useMemo<ColumnDef<Personnel>[]>(() => {
        return [
            {
                accessorKey: 'matricule',
                header: () => (
                    <span className="text-xs font-semibold">Matricule</span>
                ),
                cell: ({ row }) => (
                    <span className="bg-muted text-muted-foreground rounded border px-2 py-0.5 font-mono text-xs font-semibold">
                        {row.original.matricule}
                    </span>
                ),
            },
            {
                accessorKey: 'nom_complet',
                header: () => (
                    <span className="text-xs font-semibold">Nom & Prénoms</span>
                ),
                cell: ({ row }) => {
                    const p = row.original;
                    const fullName = `${p.nom} ${p.prenom || ''}`.trim();
                    return (
                        <div className="flex max-w-xs min-w-0 items-center gap-2.5">
                            <div
                                className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${getAvatarStyle(fullName)}`}
                            >
                                {p.nom.slice(0, 1)}
                                {p.prenom ? p.prenom.slice(0, 1) : ''}
                            </div>
                            <div className="min-w-0 flex-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedPersonnelForDetail(p);
                                        setIsDetailOpen(true);
                                    }}
                                    className="text-foreground hover:text-primary block w-full cursor-pointer truncate text-left text-xs font-medium transition-colors hover:underline sm:text-sm"
                                    title={fullName}
                                >
                                    {fullName}
                                </button>
                                <span className="text-muted-foreground block truncate text-[11px]">
                                    {p.sexe === 'M' ? 'Homme' : 'Femme'}
                                </span>
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'fonction_principale',
                header: () => (
                    <span className="text-xs font-semibold">
                        Fonction & Contrat
                    </span>
                ),
                cell: ({ row }) => {
                    const p = row.original;
                    return (
                        <div className="space-y-0.5">
                            <span className="text-foreground block text-xs font-medium">
                                {p.fonction_principale}
                            </span>
                            <span className="text-muted-foreground block max-w-35 truncate text-[11px]">
                                {p.type_contrat}
                            </span>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'etablissement.nom',
                header: () => (
                    <span className="text-xs font-semibold">
                        Établissement & Dpt
                    </span>
                ),
                cell: ({ row }) => {
                    const p = row.original;
                    return (
                        <div className="space-y-0.5 text-xs">
                            <span className="text-foreground block max-w-32.5 truncate font-medium">
                                {p.etablissement ? p.etablissement.nom : '-'}
                            </span>
                            <span className="text-muted-foreground block max-w-32.5 truncate text-[11px]">
                                {p.departement ? (
                                    p.departement.nom
                                ) : (
                                    <em className="text-muted-foreground/60">
                                        Sans département
                                    </em>
                                )}
                            </span>
                        </div>
                    );
                },
            },
            {
                id: 'charge_enseignement',
                header: () => (
                    <span className="text-xs font-semibold">Enseignement</span>
                ),
                cell: ({ row }) => {
                    const p = row.original;
                    if (!p.is_enseignant) {
                        return (
                            <span className="text-muted-foreground/60 text-xs">
                                Administratif
                            </span>
                        );
                    }
                    return (
                        <div className="space-y-0.5">
                            <Badge
                                variant="outline"
                                className="border-indigo-200 bg-indigo-50 text-[11px] font-medium text-indigo-700"
                            >
                                <GraduationCap className="mr-1 size-3 text-indigo-600" />
                                {p.volume_horaire_hebdo}h / sem.
                            </Badge>
                            {p.specialite && (
                                <span className="text-muted-foreground block max-w-30 truncate text-[11px]">
                                    {p.specialite}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'telephone',
                header: () => (
                    <span className="text-xs font-semibold">Contact</span>
                ),
                cell: ({ row }) => {
                    const p = row.original;
                    return (
                        <div className="space-y-0.5 text-xs">
                            <a
                                href={`tel:${p.telephone}`}
                                className="text-foreground hover:text-primary flex items-center gap-1 font-mono transition-colors"
                            >
                                <Phone className="text-muted-foreground size-3" />
                                {p.telephone}
                            </a>
                            {p.email && (
                                <span className="text-muted-foreground block max-w-32.5 truncate text-[11px]">
                                    {p.email}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                id: 'compte_syges',
                header: () => (
                    <span className="text-xs font-semibold">Compte SYGES</span>
                ),
                cell: ({ row }) => {
                    const p = row.original;
                    if (p.user) {
                        return (
                            <Badge className="inline-flex items-center gap-1 border-sky-200 bg-sky-50 text-[11px] font-medium text-sky-700">
                                <KeyRound className="size-3 text-sky-600" />
                                {p.user.login}
                            </Badge>
                        );
                    }
                    return (
                        <span className="text-muted-foreground/60 text-[11px] italic">
                            Non lié
                        </span>
                    );
                },
            },
            {
                accessorKey: 'statut',
                header: () => (
                    <span className="text-xs font-semibold">Statut</span>
                ),
                cell: ({ row }) => {
                    const statut = row.original.statut;
                    let colorClass =
                        'bg-zinc-100 text-zinc-700 border-zinc-200';
                    if (statut === 'Actif') {
                        colorClass =
                            'bg-emerald-50 text-emerald-700 border-emerald-200';
                    } else if (statut === 'En congé') {
                        colorClass = 'bg-blue-50 text-blue-700 border-blue-200';
                    } else if (statut === 'Suspendu') {
                        colorClass =
                            'bg-amber-50 text-amber-700 border-amber-200';
                    }

                    return (
                        <button
                            type="button"
                            onClick={() => {
                                setPersonnelToToggleStatus(row.original);
                                setNewStatusValue(statut);
                            }}
                            title="Cliquer pour changer le statut"
                            className={`inline-flex cursor-pointer items-center rounded-full border px-2 py-0.5 text-xs font-medium transition-opacity hover:opacity-80 ${colorClass}`}
                        >
                            {statut}
                        </button>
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
                    const p = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                    setSelectedPersonnelForDetail(p);
                                    setIsDetailOpen(true);
                                }}
                                title="Voir la fiche détaillée"
                                className="text-muted-foreground hover:text-foreground hover:bg-muted size-8 cursor-pointer rounded-lg"
                            >
                                <Eye className="size-4" />
                            </Button>

                            {can.manage && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => {
                                        setSelectedPersonnelForEdit(p);
                                        setIsEditPersonnelOpen(true);
                                    }}
                                    title="Modifier la fiche"
                                    className="size-8 cursor-pointer rounded-lg text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                                >
                                    <Edit2 className="size-4" />
                                </Button>
                            )}

                            {can.delete && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setPersonnelToDelete(p)}
                                    title="Archiver ce personnel"
                                    className="size-8 cursor-pointer rounded-lg text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                >
                                    <Trash2 className="size-4" />
                                </Button>
                            )}
                        </div>
                    );
                },
            },
        ];
    }, [can]);

    // ==========================================
    // DÉFINITION DES COLONNES TANSTACK TABLE - DÉPARTEMENTS
    // ==========================================
    const departementColumns = useMemo<ColumnDef<Departement>[]>(() => {
        return [
            {
                accessorKey: 'code',
                header: () => (
                    <span className="text-xs font-semibold">Code</span>
                ),
                cell: ({ row }) => (
                    <span className="bg-muted text-muted-foreground rounded border px-2 py-0.5 font-mono text-xs font-semibold">
                        {row.original.code || '-'}
                    </span>
                ),
            },
            {
                accessorKey: 'nom',
                header: () => (
                    <span className="text-xs font-semibold">
                        Nom du Département
                    </span>
                ),
                cell: ({ row }) => (
                    <span className="text-foreground block text-sm font-semibold">
                        {row.original.nom}
                    </span>
                ),
            },
            {
                id: 'chef',
                header: () => (
                    <span className="text-xs font-semibold">
                        Chef de Département
                    </span>
                ),
                cell: ({ row }) => {
                    const dep = row.original;
                    if (dep.chef_departement) {
                        const chefName =
                            `${dep.chef_departement.nom} ${dep.chef_departement.prenom || ''}`.trim();
                        return (
                            <div className="text-foreground flex max-w-xs min-w-0 items-center gap-2 text-xs font-medium">
                                <div
                                    className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${getAvatarStyle(chefName)}`}
                                >
                                    {dep.chef_departement.nom.slice(0, 1)}
                                </div>
                                <span
                                    className="block truncate"
                                    title={`${chefName} (${dep.chef_departement.matricule})`}
                                >
                                    {chefName}
                                </span>
                            </div>
                        );
                    }
                    return (
                        <span className="text-muted-foreground/60 text-xs italic">
                            Non désigné
                        </span>
                    );
                },
            },
            {
                accessorKey: 'personnels_count',
                header: () => (
                    <span className="text-xs font-semibold">
                        Effectif Rattaché
                    </span>
                ),
                cell: ({ row }) => (
                    <Badge
                        variant="outline"
                        className="border-sky-200 bg-sky-50/50 text-xs font-semibold text-sky-700"
                    >
                        <Users className="mr-1 size-3 text-sky-600" />
                        {row.original.personnels_count ?? 0} enseignant(s)
                    </Badge>
                ),
            },
            {
                accessorKey: 'is_active',
                header: () => (
                    <span className="text-xs font-semibold">Statut</span>
                ),
                cell: ({ row }) => (
                    <Badge
                        className={`text-xs font-medium ${
                            row.original.is_active
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-zinc-200 bg-zinc-100 text-zinc-700'
                        }`}
                    >
                        {row.original.is_active ? 'Actif' : 'Inactif'}
                    </Badge>
                ),
            },
            {
                id: 'actions',
                header: () => (
                    <div className="pr-2 text-right text-xs font-semibold">
                        Actions
                    </div>
                ),
                cell: ({ row }) => {
                    const dep = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1">
                            {can.departements && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => {
                                        setSelectedDepartementForEdit(dep);
                                        setIsDepartementModalOpen(true);
                                    }}
                                    title="Modifier le département"
                                    className="size-8 cursor-pointer rounded-lg text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                                >
                                    <Edit2 className="size-4" />
                                </Button>
                            )}

                            {can.departements && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setDepartementToDelete(dep)}
                                    title="Supprimer le département"
                                    className="size-8 cursor-pointer rounded-lg text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                >
                                    <Trash2 className="size-4" />
                                </Button>
                            )}
                        </div>
                    );
                },
            },
        ];
    }, [can]);

    return (
        <>
            <Head title="Personnel & Ressources Humaines - Administration" />

            {/* Conteneur principal plein écran fluide et responsive sans contrainte artificielle de largeur */}
            <div className="flex h-full w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* EN-TÊTE PRINCIPAL RESPONSIVE */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className="shrink-0 rounded-xl border border-blue-200 bg-blue-50 p-2.5 text-blue-600">
                                <Briefcase className="size-7" />
                            </div>
                            <div>
                                <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                                    Personnel & Ressources Humaines
                                </h1>
                                <p className="text-muted-foreground mt-0.5 text-xs sm:text-sm">
                                    Gestion du personnel, contrats,
                                    qualifications pédagogiques et départements.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col flex-wrap items-stretch gap-2.5 sm:flex-row sm:items-center">
                        {/* Impression officielle de la liste du personnel */}
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                const url =
                                    filterEtablissement &&
                                    filterEtablissement !== 'all'
                                        ? `/administration/documents/liste-personnel?etablissement_id=${filterEtablissement}`
                                        : '/administration/documents/liste-personnel';
                                window.open(url, '_blank');
                            }}
                            className="w-full cursor-pointer border-slate-300 bg-white text-xs font-medium hover:bg-slate-50 sm:w-auto sm:text-sm"
                            title="Imprimer la liste officielle du personnel et corps enseignant (PDF)"
                        >
                            <Printer className="mr-1.5 size-4 text-slate-600" />
                            <span>Liste du personnel (PDF)</span>
                        </Button>

                        {can.departements && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setSelectedDepartementForEdit(null);
                                    setIsDepartementModalOpen(true);
                                }}
                                className="w-full cursor-pointer border-amber-300 bg-amber-50/60 text-xs font-medium text-amber-800 hover:bg-amber-100/70 sm:w-auto sm:text-sm"
                            >
                                <BookOpen className="mr-1.5 size-4 text-amber-600" />
                                Nouveau département
                            </Button>
                        )}

                        {can.manage && (
                            <Button
                                asChild
                                className="w-full cursor-pointer bg-emerald-600 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 sm:w-auto sm:text-sm"
                            >
                                <Link href="/administration/personnels/create">
                                    <UserPlus className="mr-1.5 size-4" />
                                    Nouveau personnel
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {/* KPI SYNTHÈSE STATISTIQUE - Palette diversifiée (Ardoise, Émeraude, Bleu, Ambre, Bleu Ciel) */}
                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-5">
                    <div className="bg-card border-border/80 space-y-2 rounded-xl border p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground text-xs font-medium">
                                Effectif Total
                            </span>
                            <div className="flex size-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                                <Users className="size-4" />
                            </div>
                        </div>
                        <div className="text-foreground text-2xl font-bold tabular-nums">
                            {stats.total}
                        </div>
                    </div>

                    <div className="bg-card border-border/80 space-y-2 rounded-xl border p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground text-xs font-medium">
                                Personnel Actif
                            </span>
                            <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                                <UserCheck className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-emerald-600 tabular-nums">
                            {stats.actifs}
                        </div>
                    </div>

                    <div className="bg-card border-border/80 space-y-2 rounded-xl border p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground text-xs font-medium">
                                Enseignants
                            </span>
                            <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                <GraduationCap className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-blue-600 tabular-nums">
                            {stats.enseignants}
                        </div>
                    </div>

                    <div className="bg-card border-border/80 space-y-2 rounded-xl border p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground text-xs font-medium">
                                Départements
                            </span>
                            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                                <BookOpen className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-amber-600 tabular-nums">
                            {stats.departementsCount}
                        </div>
                    </div>

                    <div className="bg-card border-border/80 space-y-2 rounded-xl border p-4 shadow-2xs min-[420px]:col-span-2 lg:col-span-1">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground text-xs font-medium">
                                Comptes SYGES
                            </span>
                            <div className="flex size-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                                <KeyRound className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-sky-600 tabular-nums">
                            {stats.avecCompte}
                        </div>
                    </div>
                </div>

                {/* ONGLET DE NAVIGATION RESPONSIVE AVEC SCROLL HORIZONTAL */}
                <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b pb-1">
                    <button
                        type="button"
                        onClick={() => setActiveTab('personnel')}
                        className={`flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-4 pb-3 text-sm font-semibold whitespace-nowrap transition-colors ${
                            activeTab === 'personnel'
                                ? 'border-blue-600 text-blue-700'
                                : 'text-muted-foreground hover:text-foreground border-transparent'
                        }`}
                    >
                        <Users className="size-4" />
                        <span>Registre du Personnel ({personnels.length})</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('departements')}
                        className={`flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-4 pb-3 text-sm font-semibold whitespace-nowrap transition-colors ${
                            activeTab === 'departements'
                                ? 'border-amber-600 text-amber-700'
                                : 'text-muted-foreground hover:text-foreground border-transparent'
                        }`}
                    >
                        <BookOpen className="size-4" />
                        <span>
                            Départements Pédagogiques ({departements.length})
                        </span>
                    </button>
                </div>

                {/* CONTENU ONGLET 1 : REGISTRE DU PERSONNEL */}
                {activeTab === 'personnel' && (
                    <div className="space-y-4">
                        <DataTable
                            columns={personnelColumns}
                            data={filteredPersonnels}
                            initialPageSize={20}
                            initialColumnVisibility={{
                                fonction_principale: false,
                                compte_syges: false,
                                statut: false,
                            }}
                            showColumnVisibilityToggle={true}
                            columnLabels={{
                                matricule: 'Matricule',
                                nom_complet: 'Nom & Prénoms',
                                fonction_principale: 'Fonction & Contrat',
                                'etablissement.nom': 'Établissement & Dpt',
                                charge_enseignement: 'Enseignement',
                                telephone: 'Contact',
                                compte_syges: 'Compte SYGES',
                                statut: 'Statut',
                                actions: 'Actions',
                            }}
                            searchPlaceholder="Rechercher par nom, matricule, téléphone..."
                            filterSlot={
                                <div className="flex min-w-0 flex-wrap items-center gap-2">
                                    {/* Filtre Établissement */}
                                    <div className="w-full min-w-0 sm:w-52">
                                        <SearchableSelect
                                            options={[
                                                {
                                                    value: 'all',
                                                    label: 'Tous les campus',
                                                },
                                                ...etablissements.map((e) => ({
                                                    value: String(e.id),
                                                    label: e.nom,
                                                    description: e.code
                                                        ? `Code : ${e.code}`
                                                        : undefined,
                                                })),
                                            ]}
                                            value={filterEtablissement}
                                            onValueChange={(val) =>
                                                setFilterEtablissement(
                                                    val || 'all',
                                                )
                                            }
                                            placeholder="Établissement"
                                            searchPlaceholder="Rechercher un établissement..."
                                            emptyMessage="Aucun établissement trouvé."
                                            className="bg-card h-9 text-xs font-normal"
                                        />
                                    </div>

                                    {/* Filtre Département avec zone de recherche intégrée */}
                                    <div className="w-52">
                                        <SearchableSelect
                                            options={[
                                                {
                                                    value: 'all',
                                                    label: 'Tous les départements',
                                                    group: 'Général',
                                                },
                                                {
                                                    value: 'none',
                                                    label: 'Sans département',
                                                    group: 'Général',
                                                },
                                                ...departements.map((d) => ({
                                                    value: String(d.id),
                                                    label:
                                                        d.nom +
                                                        (d.code
                                                            ? ` (${d.code})`
                                                            : ''),
                                                    group: 'Départements',
                                                })),
                                            ]}
                                            value={filterDepartement}
                                            onValueChange={setFilterDepartement}
                                            placeholder="Tous les départements"
                                            searchPlaceholder="Rechercher dpt..."
                                            className="bg-card h-9 text-xs"
                                        />
                                    </div>

                                    {/* Filtre Fonction */}
                                    <Select
                                        value={filterFonction}
                                        onValueChange={setFilterFonction}
                                    >
                                        <SelectTrigger className="bg-card h-9 w-35 text-xs">
                                            <SelectValue placeholder="Fonction" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">
                                                Toutes fonctions
                                            </SelectItem>
                                            {FONCTIONS_LISTE.map((fn) => (
                                                <SelectItem key={fn} value={fn}>
                                                    {fn}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    {/* Filtre Statut */}
                                    <Select
                                        value={filterStatut}
                                        onValueChange={setFilterStatut}
                                    >
                                        <SelectTrigger className="bg-card h-9 w-30 text-xs">
                                            <SelectValue placeholder="Statut" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">
                                                Tous statuts
                                            </SelectItem>
                                            {STATUTS_LISTE.map((st) => (
                                                <SelectItem key={st} value={st}>
                                                    {st}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    {/* Bouton de réinitialisation si un filtre est actif */}
                                    {(filterEtablissement !== 'all' ||
                                        filterDepartement !== 'all' ||
                                        filterFonction !== 'all' ||
                                        filterStatut !== 'all') && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={handleResetFilters}
                                            className="text-muted-foreground hover:text-foreground h-9 cursor-pointer text-xs"
                                        >
                                            <RefreshCw className="mr-1 size-3" />
                                            Réinitialiser
                                        </Button>
                                    )}
                                </div>
                            }
                        />
                    </div>
                )}

                {/* CONTENU ONGLET 2 : DÉPARTEMENTS PÉDAGOGIQUES */}
                {activeTab === 'departements' && (
                    <div className="space-y-4">
                        <DataTable
                            columns={departementColumns}
                            data={departements}
                            initialPageSize={20}
                            searchPlaceholder="Rechercher un département..."
                        />
                    </div>
                )}
            </div>

            {/* MODALE DE MODIFICATION DE PERSONNEL */}
            <EditPersonnelModal
                personnel={selectedPersonnelForEdit}
                isOpen={isEditPersonnelOpen}
                onClose={() => {
                    setIsEditPersonnelOpen(false);
                    setSelectedPersonnelForEdit(null);
                }}
                etablissements={etablissements}
                departements={departements}
                availableUsers={availableUsers}
            />

            {/* TIROIR / MODALE DE DÉTAIL DU PERSONNEL */}
            <PersonnelDetailDrawer
                personnel={selectedPersonnelForDetail}
                isOpen={isDetailOpen}
                onClose={() => {
                    setIsDetailOpen(false);
                    setSelectedPersonnelForDetail(null);
                }}
                onEdit={(p) => {
                    setSelectedPersonnelForEdit(p);
                    setIsEditPersonnelOpen(true);
                }}
            />

            {/* MODALE DE CRÉATION / MODIFICATION DE DÉPARTEMENT */}
            <DepartementModal
                departement={selectedDepartementForEdit}
                isOpen={isDepartementModalOpen}
                onClose={() => {
                    setIsDepartementModalOpen(false);
                    setSelectedDepartementForEdit(null);
                }}
                personnels={personnels}
            />

            {/* MODALE DE CONFIRMATION DU CHANGEMENT DE STATUT */}
            <Dialog
                open={!!personnelToToggleStatus}
                onOpenChange={(open) =>
                    !open && setPersonnelToToggleStatus(null)
                }
            >
                <DialogContent className="max-w-md p-6">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-bold">
                            Changer le statut de l'employé
                        </DialogTitle>
                        <DialogDescription className="text-muted-foreground mt-1 text-xs">
                            Modifier le statut administratif de{' '}
                            <strong>
                                {personnelToToggleStatus?.nom}{' '}
                                {personnelToToggleStatus?.prenom}
                            </strong>{' '}
                            ({personnelToToggleStatus?.matricule}).
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-3">
                        <Label
                            htmlFor="quick_status"
                            className="text-xs font-semibold"
                        >
                            Nouveau statut administratif
                        </Label>
                        <Select
                            value={newStatusValue}
                            onValueChange={setNewStatusValue}
                        >
                            <SelectTrigger
                                id="quick_status"
                                className="mt-1 h-9 text-sm"
                            >
                                <SelectValue placeholder="Sélectionner un statut" />
                            </SelectTrigger>
                            <SelectContent>
                                {STATUTS_LISTE.map((st) => (
                                    <SelectItem key={st} value={st}>
                                        {st}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Footer responsive pour changement rapide de statut */}
                    <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPersonnelToToggleStatus(null)}
                            className="w-full cursor-pointer sm:w-auto"
                        >
                            Annuler
                        </Button>
                        <Button
                            type="button"
                            onClick={handleConfirmStatusChange}
                            className="w-full cursor-pointer bg-blue-600 font-semibold text-white hover:bg-blue-700 sm:w-auto"
                        >
                            Confirmer la modification
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* MODALE DE CONFIRMATION DE SUPPRESSION / ARCHIVAGE PERSONNEL */}
            <Dialog
                open={!!personnelToDelete}
                onOpenChange={(open) => !open && setPersonnelToDelete(null)}
            >
                <DialogContent className="w-[95vw] p-4 sm:max-w-md sm:p-6">
                    <DialogHeader>
                        <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                            <AlertTriangle className="size-5" />
                        </div>
                        <DialogTitle className="text-foreground text-lg font-bold">
                            Archiver ce membre du personnel ?
                        </DialogTitle>
                        <DialogDescription className="text-muted-foreground mt-1 text-xs">
                            Êtes-vous sûr de vouloir archiver la fiche de{' '}
                            <strong className="text-foreground">
                                {personnelToDelete?.nom}{' '}
                                {personnelToDelete?.prenom}
                            </strong>{' '}
                            (Matricule : {personnelToDelete?.matricule}) ?
                            <br />
                            Cette action effectue un archivage sécurisé (Soft
                            Delete). Les cours et historiques passés resteront
                            intacts.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPersonnelToDelete(null)}
                            className="w-full cursor-pointer sm:w-auto"
                        >
                            Annuler
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleConfirmDeletePersonnel}
                            className="w-full cursor-pointer font-semibold sm:w-auto"
                        >
                            Confirmer l'archivage
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* MODALE DE CONFIRMATION DE SUPPRESSION DÉPARTEMENT */}
            <Dialog
                open={!!departementToDelete}
                onOpenChange={(open) => !open && setDepartementToDelete(null)}
            >
                <DialogContent className="w-[95vw] p-4 sm:max-w-md sm:p-6">
                    <DialogHeader>
                        <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                            <AlertTriangle className="size-5" />
                        </div>
                        <DialogTitle className="text-foreground text-lg font-bold">
                            Supprimer ce département pédagogique ?
                        </DialogTitle>
                        <DialogDescription className="text-muted-foreground mt-1 text-xs">
                            Voulez-vous supprimer le département{' '}
                            <strong className="text-foreground">
                                {departementToDelete?.nom}
                            </strong>{' '}
                            ?
                            <br />
                            Les enseignants rattachés seront dissociés de ce
                            département mais conservés dans le système.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDepartementToDelete(null)}
                            className="w-full cursor-pointer sm:w-auto"
                        >
                            Annuler
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleConfirmDeleteDepartement}
                            className="w-full cursor-pointer font-semibold sm:w-auto"
                        >
                            Supprimer le département
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

/**
 * Fil d'Ariane (Breadcrumbs) pour la page de gestion du personnel.
 */
PersonnelsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Personnel & RH',
            href: '/administration/personnels',
        },
    ],
};
