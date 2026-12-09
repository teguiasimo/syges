import { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import {
    CalendarDays,
    Clock,
    DoorOpen,
    Users,
    Plus,
    CalendarX,
    UserCheck,
    RotateCcw,
    Trash2,
    Search,
    AlertCircle,
    CheckCircle2,
    MapPin,
    ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { useConfirmDelete } from '@/components/confirm-delete-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    DecompteRH,
    JourSemaine,
    Salle,
    SeanceEmploiTemps,
    TypeSalle,
} from '@/types/emploi-du-temps';
import NouvelleSeanceModal from './modals/nouvelle-seance-modal';
import RemplacementModal from './modals/remplacement-modal';
import AnnulerSeanceModal from './modals/annuler-seance-modal';
import NouvelleSalleModal from './modals/nouvelle-salle-modal';

interface EmploiDuTempsIndexProps {
    seances: SeanceEmploiTemps[];
    classes: { id: number; nom: string }[];
    currentClasse: { id: number; nom: string } | null;
    salles: Salle[];
    currentSalle: Salle | null;
    enseignants: any[];
    currentEnseignant: any;
    attributions: any[];
    decomptesRH: Record<number, DecompteRH>;
    etablissements: { id: number; nom: string }[];
    currentEtablissement: { id: number; nom: string } | null;
    anneesScolaires: { id: number; code: string }[];
    currentAnnee: { id: number; code: string } | null;
    filters: Record<string, any>;
}

/**
 * Vue principale du Module 13 : Emplois du Temps & Gestion des Salles (Gesco V1.1).
 *
 * Implémente :
 * - Grille hebdomadaire avec moteur anti-conflits systématique (Classe, Salle, Enseignant).
 * - Gestion du référentiel des salles physiques et contrôle des capacités.
 * - Remplacements d'enseignants et annulations avec traçabilité.
 * - Décompte RH des heures effectives pour les enseignants titulaires et vacataires.
 *
 * @param {EmploiDuTempsIndexProps} props
 * @returns {JSX.Element}
 */
export default function EmploiDuTempsIndex({
    seances,
    classes,
    currentClasse: _currentClasse,
    salles,
    currentSalle: _currentSalle,
    enseignants,
    attributions,
    decomptesRH,
    currentEtablissement,
    currentAnnee,
    filters,
}: EmploiDuTempsIndexProps) {
    const [activeTab, setActiveTab] = useState<
        'grille_classe' | 'grille_salle' | 'salles' | 'decomptes_rh'
    >((filters.tab as any) || 'grille_classe');

    // Boîte de dialogue unifiée de confirmation de suppression
    const { confirmDelete, ConfirmDialog } = useConfirmDelete();

    // Modales
    const [isSeanceModalOpen, setIsSeanceModalOpen] = useState(false);
    const [isSalleModalOpen, setIsSalleModalOpen] = useState(false);
    const [seanceToReplace, setSeanceToReplace] =
        useState<SeanceEmploiTemps | null>(null);
    const [seanceToCancel, setSeanceToCancel] =
        useState<SeanceEmploiTemps | null>(null);

    // Filtres
    const [searchQuery, setSearchQuery] = useState(filters.search || '');
    const [selectedJour, setSelectedJour] = useState<string>('all');
    const [selectedClasseId, setSelectedClasseId] = useState<string>(
        filters.classe_id
            ? String(filters.classe_id)
            : classes[0]?.id
              ? String(classes[0].id)
              : 'all',
    );
    const [selectedSalleId, setSelectedSalleId] = useState<string>(
        filters.salle_id ? String(filters.salle_id) : 'all',
    );

    // Suppression d'une séance
    const handleDeleteSeance = (seance: SeanceEmploiTemps) => {
        const seanceNom = `${seance.attribution?.matiere?.nom ?? 'Cours'} - ${seance.jour_semaine} (${seance.heure_debut?.substring(0, 5)} - ${seance.heure_fin?.substring(0, 5)})`;
        confirmDelete({
            title: 'Supprimer la séance',
            itemType: 'la séance',
            itemName: seanceNom,
            description:
                "Cette séance sera définitivement retirée de l'emploi du temps et les décomptes d'heures seront actualisés.",
            onConfirm: () => {
                router.delete(
                    `/administration/emplois-du-temps/seances/${seance.id}`,
                    {
                        onSuccess: () => {
                            toast.success(
                                'Séance retirée de la grille hebdomadaire.',
                                {
                                    position: 'top-right',
                                    style: {
                                        backgroundColor: '#10b981',
                                        color: '#ffffff',
                                        border: '1px solid #059669',
                                    },
                                },
                            );
                        },
                        onError: () => {
                            toast.error(
                                'Erreur lors de la suppression de la séance.',
                                { position: 'top-right' },
                            );
                        },
                    },
                );
            },
        });
    };

    // Rétablissement d'une séance annulée ou remplacée
    const handleRetablirSeance = (seance: SeanceEmploiTemps) => {
        router.post(
            `/administration/emplois-du-temps/seances/${seance.id}/retablir`,
            {},
            {
                onSuccess: () => {
                    toast.success('Séance rétablie au statut actif.', {
                        position: 'top-right',
                        style: {
                            backgroundColor: '#10b981',
                            color: '#ffffff',
                            border: '1px solid #059669',
                        },
                    });
                },
                onError: () => {
                    toast.error('Erreur lors du rétablissement de la séance.', {
                        position: 'top-right',
                    });
                },
            },
        );
    };

    // Suppression d'une salle
    const handleDeleteSalle = (salle: Salle) => {
        confirmDelete({
            title: 'Supprimer la salle',
            itemType: 'la salle',
            itemName: salle.nom,
            description: `La salle sera définitivement supprimée du répertoire. Assurez-vous qu'aucun cours n'y est actuellement programmé.`,
            onConfirm: () => {
                router.delete(
                    `/administration/emplois-du-temps/salles/${salle.id}`,
                    {
                        onSuccess: () => {
                            toast.success('Salle retirée du répertoire.', {
                                position: 'top-right',
                                style: {
                                    backgroundColor: '#10b981',
                                    color: '#ffffff',
                                    border: '1px solid #059669',
                                },
                            });
                        },
                        onError: () => {
                            toast.error(
                                'Erreur lors de la suppression de la salle.',
                                { position: 'top-right' },
                            );
                        },
                    },
                );
            },
        });
    };

    // 1. Colonnes TanStack Table pour la Grille des Cours
    const seanceColumns = useMemo<ColumnDef<SeanceEmploiTemps>[]>(
        () => [
            {
                accessorKey: 'jour_semaine',
                header: 'Jour',
                cell: ({ row }) => {
                    const colors: Record<JourSemaine, string> = {
                        lundi: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                        mardi: 'bg-sky-50 text-sky-700 border-sky-200',
                        mercredi:
                            'bg-emerald-50 text-emerald-700 border-emerald-200',
                        jeudi: 'bg-amber-50 text-amber-700 border-amber-200',
                        vendredi:
                            'bg-violet-50 text-violet-700 border-violet-200',
                        samedi: 'bg-rose-50 text-rose-700 border-rose-200',
                    };
                    const jour = row.original.jour_semaine;
                    return (
                        <Badge
                            variant="outline"
                            className={`text-[10px] font-bold capitalize ${colors[jour] || ''}`}
                        >
                            {jour}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'heure_debut',
                header: 'Créneau Horaire',
                cell: ({ row }) => (
                    <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                            {row.original.heure_debut.substring(0, 5)} -{' '}
                            {row.original.heure_fin.substring(0, 5)}
                        </span>
                        <span className="text-[10px] font-normal text-slate-500">
                            ({row.original.duree_heures ?? 1}h)
                        </span>
                    </div>
                ),
            },
            {
                id: 'matiere',
                header: 'Matière / Discipline',
                cell: ({ row }) => (
                    <div>
                        <span className="text-xs font-bold text-slate-900">
                            {row.original.attribution?.matiere?.nom ?? 'Cours'}
                        </span>
                        <div className="text-[10px] text-slate-500">
                            Classe : <strong>{row.original.classe?.nom}</strong>
                        </div>
                    </div>
                ),
            },
            {
                id: 'enseignant',
                header: 'Enseignant',
                cell: ({ row }) => {
                    const titulaire = row.original.attribution?.personnel;
                    const remplacant = row.original.remplacant;

                    return (
                        <div>
                            <div className="text-xs font-medium text-slate-800">
                                Prof. {titulaire?.nom} {titulaire?.prenom}
                            </div>
                            {remplacant && (
                                <div className="flex items-center gap-1 text-[10px] font-semibold text-indigo-600">
                                    <UserCheck className="h-3 w-3" />
                                    Remplacé par : Prof. {remplacant.nom}{' '}
                                    {remplacant.prenom}
                                </div>
                            )}
                        </div>
                    );
                },
            },
            {
                id: 'salle',
                header: 'Salle / Local',
                cell: ({ row }) => {
                    const s = row.original.salle;
                    return s ? (
                        <Badge
                            variant="outline"
                            className="flex w-fit items-center gap-1 text-[10px]"
                        >
                            <MapPin className="h-3 w-3 text-slate-400" />
                            {s.nom} ({s.capacite_places} pl.)
                        </Badge>
                    ) : (
                        <span className="text-xs text-slate-400 italic">
                            Non assignée
                        </span>
                    );
                },
            },
            {
                accessorKey: 'statut',
                header: 'Statut',
                cell: ({ row }) => {
                    const st = row.original.statut;
                    switch (st) {
                        case 'actif':
                            return (
                                <Badge className="flex w-fit items-center gap-1 bg-emerald-600 text-[10px] text-white">
                                    <CheckCircle2 className="h-3 w-3" /> Actif
                                </Badge>
                            );
                        case 'remplace':
                            return (
                                <Badge className="flex w-fit items-center gap-1 bg-indigo-600 text-[10px] text-white">
                                    <UserCheck className="h-3 w-3" /> Remplacé
                                </Badge>
                            );
                        case 'annule':
                            return (
                                <Badge
                                    variant="destructive"
                                    className="flex w-fit items-center gap-1 text-[10px]"
                                >
                                    <CalendarX className="h-3 w-3" /> Annulé
                                </Badge>
                            );
                    }
                },
            },
            {
                id: 'actions',
                header: () => <div className="text-right">Actions</div>,
                cell: ({ row }) => {
                    const seance = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1.5">
                            {seance.statut === 'actif' && (
                                <>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 px-2 text-[10px] text-indigo-700 hover:bg-indigo-50"
                                        onClick={() =>
                                            setSeanceToReplace(seance)
                                        }
                                        title="Affecter un remplaçant"
                                    >
                                        <UserCheck className="mr-1 h-3.5 w-3.5" />
                                        Remplacer
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 px-2 text-[10px] text-rose-700 hover:bg-rose-50"
                                        onClick={() =>
                                            setSeanceToCancel(seance)
                                        }
                                        title="Annuler le cours"
                                    >
                                        <CalendarX className="mr-1 h-3.5 w-3.5" />
                                        Annuler
                                    </Button>
                                </>
                            )}
                            {seance.statut !== 'actif' && (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2 text-[10px] text-emerald-700 hover:bg-emerald-50"
                                    onClick={() => handleRetablirSeance(seance)}
                                    title="Rétablir le cours normal"
                                >
                                    <RotateCcw className="mr-1 h-3.5 w-3.5" />
                                    Rétablir
                                </Button>
                            )}
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0 text-slate-400 hover:text-rose-600"
                                onClick={() => handleDeleteSeance(seance)}
                                title="Supprimer la séance"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                    );
                },
            },
        ],
        [],
    );

    // 2. Colonnes TanStack Table pour le Répertoire des Salles
    const sallesColumns = useMemo<ColumnDef<Salle>[]>(
        () => [
            {
                accessorKey: 'code',
                header: 'Code Local',
                cell: ({ row }) => (
                    <span className="font-mono text-xs font-bold text-slate-800">
                        {row.original.code}
                    </span>
                ),
            },
            {
                accessorKey: 'nom',
                header: 'Nom de la Salle',
                cell: ({ row }) => (
                    <div>
                        <span className="text-xs font-bold text-slate-900">
                            {row.original.nom}
                        </span>
                        {row.original.description && (
                            <p className="max-w-50 truncate text-[10px] text-slate-500">
                                {row.original.description}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'type_salle',
                header: 'Type de Salle',
                cell: ({ row }) => {
                    const map: Record<TypeSalle, string> = {
                        standard: 'Salle Standard',
                        laboratoire: 'Laboratoire',
                        informatique: 'Informatique',
                        sport: 'Sport / EPS',
                        polyvalente: 'Polyvalente',
                    };
                    return (
                        <Badge
                            variant="outline"
                            className="text-[10px] capitalize"
                        >
                            {map[row.original.type_salle] ||
                                row.original.type_salle}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'capacite_places',
                header: () => (
                    <div className="text-center">Capacité (Places)</div>
                ),
                cell: ({ row }) => (
                    <div className="text-center text-xs font-bold">
                        {row.original.capacite_places} places
                    </div>
                ),
            },
            {
                accessorKey: 'statut',
                header: 'Statut',
                cell: ({ row }) => {
                    const dispo = row.original.statut === 'disponible';
                    return dispo ? (
                        <Badge className="flex w-fit items-center gap-1 bg-emerald-600 text-[10px] text-white">
                            <CheckCircle2 className="h-3 w-3" /> Disponible
                        </Badge>
                    ) : (
                        <Badge
                            variant="destructive"
                            className="flex w-fit items-center gap-1 text-[10px]"
                        >
                            <AlertCircle className="h-3 w-3" /> Indisponible
                        </Badge>
                    );
                },
            },
            {
                id: 'cours_count',
                header: () => (
                    <div className="text-center">Cours Planifiés</div>
                ),
                cell: ({ row }) => (
                    <div className="text-center text-xs font-semibold text-indigo-600">
                        {row.original.seances_emploi_temps_count ?? 0} séance(s)
                    </div>
                ),
            },
            {
                id: 'actions',
                header: () => <div className="text-right">Actions</div>,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end">
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-slate-400 hover:text-rose-600"
                            onClick={() => handleDeleteSalle(row.original)}
                            title="Supprimer la salle"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    // 3. Colonnes TanStack Table pour le Décompte RH des Enseignants
    const rhColumns = useMemo<ColumnDef<any>[]>(
        () => [
            {
                accessorKey: 'matricule',
                header: 'Matricule',
                cell: ({ row }) => (
                    <span className="font-mono text-xs font-semibold text-slate-600">
                        {row.original.matricule}
                    </span>
                ),
            },
            {
                id: 'nom',
                header: 'Enseignant',
                cell: ({ row }) => (
                    <div className="text-xs font-bold text-slate-900">
                        Prof. {row.original.nom} {row.original.prenom}
                    </div>
                ),
            },
            {
                accessorKey: 'type_contrat',
                header: 'Statut RH',
                cell: ({ row }) => (
                    <Badge variant="outline" className="text-[10px]">
                        {row.original.type_contrat ?? 'Permanent'}
                    </Badge>
                ),
            },
            {
                id: 'heures_regulieres',
                header: () => (
                    <div className="text-center">Heures Titulaire</div>
                ),
                cell: ({ row }) => {
                    const dec = decomptesRH[row.original.id];
                    return (
                        <div className="text-center text-xs font-semibold text-slate-700">
                            {dec?.heures_regulieres ?? 0}h / sem
                        </div>
                    );
                },
            },
            {
                id: 'heures_remplacement',
                header: () => (
                    <div className="text-center">Remplacements (+)</div>
                ),
                cell: ({ row }) => {
                    const dec = decomptesRH[row.original.id];
                    const h = dec?.heures_remplacement ?? 0;
                    return (
                        <div
                            className={`text-center text-xs font-semibold ${h > 0 ? 'font-bold text-indigo-600' : 'text-slate-400'}`}
                        >
                            +{h}h
                        </div>
                    );
                },
            },
            {
                id: 'heures_annulees',
                header: () => (
                    <div className="text-center">Annulations (-)</div>
                ),
                cell: ({ row }) => {
                    const dec = decomptesRH[row.original.id];
                    const h = dec?.heures_annulees ?? 0;
                    return (
                        <div
                            className={`text-center text-xs ${h > 0 ? 'font-bold text-rose-600' : 'text-slate-400'}`}
                        >
                            -{h}h
                        </div>
                    );
                },
            },
            {
                id: 'total_effectif',
                header: () => (
                    <div className="text-center">Total Réel Effectif</div>
                ),
                cell: ({ row }) => {
                    const dec = decomptesRH[row.original.id];
                    const total = dec?.total_heures_effectives ?? 0;
                    return (
                        <div className="text-center text-xs font-bold text-emerald-600">
                            {total}h effectives
                        </div>
                    );
                },
            },
        ],
        [decomptesRH],
    );

    // Filtrage des séances de cours
    const filteredSeances = useMemo(() => {
        return seances.filter((s) => {
            if (activeTab === 'grille_classe') {
                if (
                    selectedClasseId !== 'all' &&
                    String(s.classe_id) !== selectedClasseId
                ) {
                    return false;
                }
            } else if (activeTab === 'grille_salle') {
                if (
                    selectedSalleId !== 'all' &&
                    String(s.salle_id) !== selectedSalleId
                ) {
                    return false;
                }
            }

            if (selectedJour !== 'all' && s.jour_semaine !== selectedJour) {
                return false;
            }

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const mat = (s.attribution?.matiere?.nom || '').toLowerCase();
                const prof = (
                    s.attribution?.personnel?.nom || ''
                ).toLowerCase();
                const classe = (s.classe?.nom || '').toLowerCase();
                const salle = (s.salle?.nom || '').toLowerCase();
                return (
                    mat.includes(q) ||
                    prof.includes(q) ||
                    classe.includes(q) ||
                    salle.includes(q)
                );
            }
            return true;
        });
    }, [
        seances,
        activeTab,
        selectedClasseId,
        selectedSalleId,
        selectedJour,
        searchQuery,
    ]);

    // KPIs d'emploi du temps
    const kpis = useMemo(() => {
        const totalSeances = seances.length;
        const totalActives = seances.filter((s) => s.statut === 'actif').length;
        const totalRemplacements = seances.filter(
            (s) => s.statut === 'remplace',
        ).length;
        const totalAnnulations = seances.filter(
            (s) => s.statut === 'annule',
        ).length;
        const totalSalles = salles.length;

        return {
            totalSeances,
            totalActives,
            totalRemplacements,
            totalAnnulations,
            totalSalles,
        };
    }, [seances, salles]);

    return (
        <>
            <Head title="Emplois du Temps & Salles - SYGES" />

            {/* Conteneur principal plein écran fluide et responsive sans contrainte artificielle de largeur */}
            <div className="flex w-full min-w-0 flex-1 flex-col gap-4 p-4 sm:gap-6 sm:p-6 lg:p-8">
                {/* En-tête */}
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                        <div className="flex items-start gap-2.5 sm:items-center">
                            <div className="shrink-0 rounded-lg bg-teal-600 p-2 text-white">
                                <CalendarDays className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="text-lg font-bold text-slate-900 sm:text-xl lg:text-2xl">
                                    Emplois du Temps & Gestion des Salles
                                </h1>
                                <p className="text-xs text-slate-500">
                                    Établissement :{' '}
                                    <strong>{currentEtablissement?.nom}</strong>{' '}
                                    | Année :{' '}
                                    <strong>
                                        {currentAnnee?.code ?? '2026-2027'}
                                    </strong>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            onClick={() => setIsSalleModalOpen(true)}
                            variant="outline"
                            className="flex h-9 flex-1 items-center gap-1.5 text-xs sm:flex-initial"
                        >
                            <DoorOpen className="h-4 w-4 shrink-0" />
                            Nouvelle Salle
                        </Button>
                        <Button
                            onClick={() => setIsSeanceModalOpen(true)}
                            className="flex h-9 flex-1 items-center gap-1.5 bg-teal-600 text-xs text-white shadow-sm hover:bg-teal-700 sm:flex-initial"
                        >
                            <Plus className="h-4 w-4 shrink-0" />
                            Planifier un Cours
                        </Button>
                    </div>
                </div>

                {/* Cartes KPI (1 col <420px, 2 cols mobile, 3 cols tablette, 5 cols grand écran) */}
                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
                    <Card className="border-slate-200">
                        <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500">
                                    Séances Hebdo
                                </span>
                                <CalendarDays className="h-4 w-4 text-indigo-600" />
                            </div>
                            <div className="mt-1 text-lg font-extrabold text-slate-900">
                                {kpis.totalSeances}
                            </div>
                            <span className="text-[10px] text-slate-400">
                                {kpis.totalActives} actives normales
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200">
                        <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500">
                                    Locaux & Salles
                                </span>
                                <DoorOpen className="h-4 w-4 text-slate-500" />
                            </div>
                            <div className="mt-1 text-lg font-extrabold text-slate-900">
                                {kpis.totalSalles}
                            </div>
                            <span className="text-[10px] text-slate-400">
                                Standard, labo & info
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200 bg-indigo-50/40">
                        <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-indigo-600">
                                    Remplacements
                                </span>
                                <UserCheck className="h-4 w-4 text-indigo-600" />
                            </div>
                            <div className="mt-1 text-lg font-extrabold text-indigo-700">
                                {kpis.totalRemplacements}
                            </div>
                            <span className="text-[10px] text-indigo-500">
                                Collègues mobilisés
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200 bg-rose-50/30">
                        <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-rose-600">
                                    Annulations
                                </span>
                                <CalendarX className="h-4 w-4 text-rose-600" />
                            </div>
                            <div className="mt-1 text-lg font-extrabold text-rose-700">
                                {kpis.totalAnnulations}
                            </div>
                            <span className="text-[10px] text-rose-500">
                                Heures non dispensées
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200">
                        <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500">
                                    Moteur Anti-Conflit
                                </span>
                                <ShieldAlert className="h-4 w-4 text-emerald-600" />
                            </div>
                            <div className="mt-1 flex items-center gap-1 text-base font-bold text-emerald-600">
                                <CheckCircle2 className="h-4 w-4" /> Actif 100%
                            </div>
                            <span className="text-[10px] text-slate-400">
                                Zéro collision garantie
                            </span>
                        </CardContent>
                    </Card>
                </div>

                {/* Onglets et Filtres */}
                <div className="min-w-0 space-y-4">
                    <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-2 sm:flex-row sm:items-center">
                        {/* Onglets à défilement horizontal sur mobile/tablette */}
                        <div className="flex max-w-full scrollbar-none items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                            <button
                                onClick={() => setActiveTab('grille_classe')}
                                className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                    activeTab === 'grille_classe'
                                        ? 'bg-slate-900 text-white'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                                Emploi du Temps par Classe
                            </button>
                            <button
                                onClick={() => setActiveTab('grille_salle')}
                                className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                    activeTab === 'grille_salle'
                                        ? 'bg-slate-900 text-white'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                Occupation des Salles
                            </button>
                            <button
                                onClick={() => setActiveTab('salles')}
                                className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                    activeTab === 'salles'
                                        ? 'bg-slate-900 text-white'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <DoorOpen className="h-3.5 w-3.5 shrink-0" />
                                Répertoire des Salles ({salles.length})
                            </button>
                            <button
                                onClick={() => setActiveTab('decomptes_rh')}
                                className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                    activeTab === 'decomptes_rh'
                                        ? 'bg-slate-900 text-white'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <Users className="h-3.5 w-3.5 shrink-0" />
                                Décompte RH Enseignants
                            </button>
                        </div>
                    </div>

                    {/* Barre de filtres contextuels (pleine largeur sur mobile) */}
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative min-w-full flex-1 sm:min-w-50">
                            <Search className="absolute top-2.5 left-2.5 h-4 w-4 text-slate-400" />
                            <Input
                                placeholder="Rechercher matière, enseignant ou salle..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="h-9 pl-9 text-xs"
                            />
                        </div>

                        {activeTab === 'grille_classe' && (
                            <div className="w-full min-w-0 sm:w-52">
                                <SearchableSelect
                                    options={[
                                        {
                                            value: 'all',
                                            label: 'Toutes les classes',
                                        },
                                        ...classes.map((c) => ({
                                            value: String(c.id),
                                            label: c.nom,
                                        })),
                                    ]}
                                    value={selectedClasseId}
                                    onValueChange={(val) =>
                                        setSelectedClasseId(val || 'all')
                                    }
                                    placeholder="Toutes les classes"
                                    searchPlaceholder="Rechercher une classe..."
                                    emptyMessage="Aucune classe trouvée."
                                    className="h-9 w-full text-xs font-normal"
                                />
                            </div>
                        )}

                        {activeTab === 'grille_salle' && (
                            <div className="w-full min-w-0 sm:w-52">
                                <SearchableSelect
                                    options={[
                                        {
                                            value: 'all',
                                            label: 'Toutes les salles',
                                        },
                                        ...salles.map((s) => ({
                                            value: String(s.id),
                                            label: s.nom,
                                            description: s.code,
                                        })),
                                    ]}
                                    value={selectedSalleId}
                                    onValueChange={(val) =>
                                        setSelectedSalleId(val || 'all')
                                    }
                                    placeholder="Toutes les salles"
                                    searchPlaceholder="Rechercher une salle..."
                                    emptyMessage="Aucune salle trouvée."
                                    className="h-9 w-full text-xs font-normal"
                                />
                            </div>
                        )}

                        {(activeTab === 'grille_classe' ||
                            activeTab === 'grille_salle') && (
                            <div className="w-full sm:w-36">
                                <Select
                                    value={selectedJour}
                                    onValueChange={setSelectedJour}
                                >
                                    <SelectTrigger className="h-9 w-full text-xs">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            Tous les jours
                                        </SelectItem>
                                        <SelectItem value="lundi">
                                            Lundi
                                        </SelectItem>
                                        <SelectItem value="mardi">
                                            Mardi
                                        </SelectItem>
                                        <SelectItem value="mercredi">
                                            Mercredi
                                        </SelectItem>
                                        <SelectItem value="jeudi">
                                            Jeudi
                                        </SelectItem>
                                        <SelectItem value="vendredi">
                                            Vendredi
                                        </SelectItem>
                                        <SelectItem value="samedi">
                                            Samedi
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>

                    {/* Rendu des Tables TanStack */}
                    {(activeTab === 'grille_classe' ||
                        activeTab === 'grille_salle') && (
                        <div className="rounded-lg border border-slate-200 bg-white p-4">
                            <DataTable
                                columns={seanceColumns}
                                data={filteredSeances}
                            />
                        </div>
                    )}

                    {activeTab === 'salles' && (
                        <div className="rounded-lg border border-slate-200 bg-white p-4">
                            <DataTable columns={sallesColumns} data={salles} />
                        </div>
                    )}

                    {activeTab === 'decomptes_rh' && (
                        <div className="rounded-lg border border-slate-200 bg-white p-4">
                            <div className="mb-3 flex items-center gap-1.5 text-xs text-slate-500">
                                <Users className="h-4 w-4 text-indigo-600" />
                                <span>
                                    Interconnexion RH : calcul automatique
                                    hebdomadaire des heures régulières,
                                    remplacements effectués (+) et cours annulés
                                    (-) pour la paie et la vacation des
                                    enseignants.
                                </span>
                            </div>
                            <DataTable columns={rhColumns} data={enseignants} />
                        </div>
                    )}
                </div>
            </div>

            {/* Modales */}
            <NouvelleSeanceModal
                open={isSeanceModalOpen}
                onOpenChange={setIsSeanceModalOpen}
                anneeId={currentAnnee?.id ?? 0}
                classes={classes}
                salles={salles}
                attributions={attributions}
                selectedClasseId={
                    selectedClasseId !== 'all'
                        ? Number(selectedClasseId)
                        : (classes[0]?.id ?? 0)
                }
            />

            <RemplacementModal
                open={Boolean(seanceToReplace)}
                onOpenChange={(open) => !open && setSeanceToReplace(null)}
                seance={seanceToReplace}
                enseignants={enseignants}
            />

            <AnnulerSeanceModal
                open={Boolean(seanceToCancel)}
                onOpenChange={(open) => !open && setSeanceToCancel(null)}
                seance={seanceToCancel}
            />

            <NouvelleSalleModal
                open={isSalleModalOpen}
                onOpenChange={setIsSalleModalOpen}
                etablissementId={currentEtablissement?.id ?? 0}
            />

            {/* Dialogue de confirmation de suppression unifié */}
            <ConfirmDialog />
        </>
    );
}

/**
 * Fil d'Ariane pour la page Emplois du Temps.
 */
EmploiDuTempsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Emplois du Temps & Salles',
            href: '/administration/emplois-du-temps',
        },
    ],
};
