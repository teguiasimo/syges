import { Head, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { BookOpen, FileSpreadsheet, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { Progress } from '@/components/ui/progress';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate, formatAnneeLabel } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';
import type {
    LigneBordereauOfficiel,
    StatistiqueDemographique,
    StatistiqueFinanciere,
    StatistiquePedagogique,
} from '@/types/statistique-deliberation';

interface EtablissementOption {
    id: number;
    nom: string;
    code: string;
}

interface AnneeOption {
    id: number;
    nom: string;
    code?: string;
}

interface ClasseOption {
    id: number;
    nom: string;
}

interface StatistiquesPageProps {
    supportsAllEtablissements?: boolean;
    isAllEtablissements?: boolean;
    etablissements: EtablissementOption[];
    currentEtablissement: EtablissementOption | null;
    annees: AnneeOption[];
    currentAnneeId: number;
    classes: ClasseOption[];
    selectedClasseId: number | null;
    demographie: StatistiqueDemographique;
    pedagogie: StatistiquePedagogique;
    finances: StatistiqueFinanciere;
    listesOfficielles: LigneBordereauOfficiel[];
    filters: {
        tab?: string;
        classe_id?: number;
    };
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Administration',
        href: '/administration',
    },
    {
        title: 'Statistiques & Rapports Officiels',
        href: '/administration/statistiques',
    },
];

/**
 * Colonnes TanStack Table pour le Bordereau Officiel des Examens Ministériels (Gesco 15.1).
 */
const bordereauColumns: ColumnDef<LigneBordereauOfficiel>[] = [
    {
        accessorKey: 'rang_alphabetique',
        header: 'N°',
        cell: ({ row }) => (
            <span className="block w-6 text-center font-mono text-xs font-bold">
                {row.original.rang_alphabetique}
            </span>
        ),
    },
    {
        accessorKey: 'matricule',
        header: 'Matricule Interne',
        cell: ({ row }) => (
            <span className="font-mono text-xs font-semibold">
                {row.original.matricule}
            </span>
        ),
    },
    {
        accessorKey: 'matricule_ministere',
        header: 'Matricule Ministère',
        cell: ({ row }) => (
            <span className="font-mono text-xs font-bold text-blue-700">
                {row.original.matricule_ministere}
            </span>
        ),
    },
    {
        accessorKey: 'nom_complet',
        header: 'Nom(s) et Prénom(s)',
        cell: ({ row }) => (
            <div className="flex flex-col">
                <span className="text-foreground text-sm font-semibold">
                    {row.original.nom_complet}
                </span>
                <span className="text-muted-foreground text-xs">
                    {row.original.classe_nom}
                </span>
            </div>
        ),
    },
    {
        accessorKey: 'sexe',
        header: 'Sexe',
        cell: ({ row }) => (
            <Badge variant="outline" className="text-xs">
                {row.original.sexe === 'F' ? 'F' : 'M'}
            </Badge>
        ),
    },
    {
        accessorKey: 'date_naissance',
        header: 'Date & Lieu Naissance',
        cell: ({ row }) => (
            <div className="flex flex-col text-xs">
                {/* Formatage francophone obligatoire de la date de naissance (jj-mm-aaaa) */}
                <span className="text-foreground font-medium">
                    {row.original.date_naissance
                        ? formatDate(row.original.date_naissance)
                        : '-'}
                </span>
                <span className="text-muted-foreground">
                    {row.original.lieu_naissance || '-'}
                </span>
            </div>
        ),
    },
    {
        accessorKey: 'statut_candidat',
        header: 'Statut Candidat',
        cell: ({ row }) => (
            <Badge
                variant={row.original.is_redoublant ? 'secondary' : 'outline'}
                className="text-xs"
            >
                {row.original.statut_candidat}
            </Badge>
        ),
    },
];

/**
 * Page des Statistiques Scolaires & Bordereaux Réglementaires MINESEC / MINEDUB (Module 15).
 *
 * @param {StatistiquesPageProps} props
 * @returns {JSX.Element}
 */
export default function StatistiquesIndex({
    supportsAllEtablissements = false,
    isAllEtablissements = false,
    etablissements,
    currentEtablissement,
    annees,
    currentAnneeId,
    classes,
    selectedClasseId,
    demographie,
    pedagogie: _pedagogie,
    finances,
    listesOfficielles,
    filters,
}: StatistiquesPageProps) {
    const activeTab = filters.tab || 'demographie';

    /**
     * Met à jour les filtres actifs de la page Statistiques tout en conservant le périmètre courant
     * (campus spécifique ou vue consolidée « Tous les établissements »).
     *
     * @param {Record<string, string | number | null | undefined>} params Paramètres à fusionner dans la requête Inertia.
     */
    const handleNavigation = (
        params: Record<string, string | number | null | undefined>,
    ) => {
        const activeEtabParam = isAllEtablissements
            ? 'all'
            : currentEtablissement?.id;

        router.get(
            '/administration/statistiques',
            {
                etablissement_id: activeEtabParam,
                annee_id: currentAnneeId,
                classe_id: selectedClasseId,
                tab: activeTab,
                ...params,
            },
            { preserveState: true, preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Statistiques & Rapports Officiels" />

            {/* Conteneur principal plein écran avec espacement adaptatif et débordement maîtrisé */}
            <div className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* En-tête de page responsive avec wrap flexible */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h1 className="text-foreground flex items-center gap-2.5 text-xl font-bold tracking-tight sm:text-2xl">
                            <BookOpen className="size-5 shrink-0 text-teal-600 sm:size-6" />
                            <span>Statistiques & Rapports Ministériels</span>
                        </h1>
                        <p className="text-muted-foreground mt-0.5 text-xs sm:text-sm">
                            Rapports de rentrée, bordereaux officiels des
                            examens, parité et tableaux de bord réglementaires
                        </p>
                    </div>

                    {/* Sélecteurs établissement & année avec largeur adaptative */}
                    <div className="flex w-full min-w-0 flex-col items-stretch gap-3 sm:flex-row sm:items-center lg:w-auto">
                        {etablissements.length > 1 && (
                            <div className="w-full min-w-0 sm:w-56">
                                <SearchableSelect
                                    options={[
                                        ...(supportsAllEtablissements
                                            ? [
                                                  {
                                                      value: 'all',
                                                      label: 'Tous les établissements',
                                                  },
                                              ]
                                            : []),
                                        ...etablissements.map((etab) => ({
                                            value: etab.id.toString(),
                                            label: etab.nom,
                                            description: etab.code
                                                ? `Code : ${etab.code}`
                                                : undefined,
                                        })),
                                    ]}
                                    value={
                                        isAllEtablissements
                                            ? 'all'
                                            : currentEtablissement?.id.toString() ||
                                              ''
                                    }
                                    onValueChange={(val) => {
                                        if (!val && !supportsAllEtablissements)
                                            return;
                                        handleNavigation({
                                            etablissement_id: val || 'all',
                                            classe_id: null,
                                        });
                                    }}
                                    placeholder="Établissement"
                                    searchPlaceholder="Rechercher un établissement..."
                                    emptyMessage="Aucun établissement trouvé."
                                    className="h-9 text-xs font-normal sm:text-sm"
                                />
                            </div>
                        )}

                        <Select
                            value={currentAnneeId.toString()}
                            onValueChange={(val) =>
                                handleNavigation({ annee_id: val })
                            }
                        >
                            <SelectTrigger className="h-9 w-full text-xs sm:w-36 sm:text-sm">
                                <SelectValue placeholder="Année" />
                            </SelectTrigger>
                            <SelectContent>
                                {annees.map((an) => (
                                    <SelectItem
                                        key={an.id}
                                        value={an.id.toString()}
                                    >
                                        {formatAnneeLabel(an.nom, an.code)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Onglets thématiques adaptatifs */}
                <Tabs
                    value={activeTab}
                    onValueChange={(val: string) =>
                        handleNavigation({ tab: val })
                    }
                    className="w-full"
                >
                    <TabsList className="mb-4 grid h-auto w-full grid-cols-1 gap-1 p-1 sm:max-w-xl sm:grid-cols-3">
                        <TabsTrigger value="demographie" className="text-xs">
                            Démographie & Effectifs
                        </TabsTrigger>
                        <TabsTrigger value="examens" className="text-xs">
                            Bordereaux Examens
                        </TabsTrigger>
                        <TabsTrigger value="finances" className="text-xs">
                            Synthèse Financière
                        </TabsTrigger>
                    </TabsList>

                    {/* Onglet 1 : Démographie & Effectifs (Gesco 15.1) */}
                    <TabsContent value="demographie" className="space-y-6">
                        {/* 4 Cartes Supérieures avec grille adaptative */}
                        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                            <Card className="p-4">
                                <div className="text-muted-foreground text-xs font-medium">
                                    Effectif Total Enregistré
                                </div>
                                <div className="text-foreground mt-1 text-xl font-bold sm:text-2xl">
                                    {demographie.effectif_total} élèves
                                </div>
                                {/* Affichage épuré de l'année scolaire sans préfixe redondant */}
                                <div className="text-muted-foreground mt-1 text-xs">
                                    {demographie.annee_scolaire
                                        .toLowerCase()
                                        .startsWith('année')
                                        ? demographie.annee_scolaire
                                        : `Année ${demographie.annee_scolaire}`}
                                </div>
                            </Card>

                            <Card className="p-4">
                                <div className="text-muted-foreground text-xs font-medium">
                                    Parité de Genre
                                </div>
                                <div className="mt-1 text-xl font-bold text-teal-600 sm:text-2xl">
                                    {demographie.parite.ratio_texte}
                                </div>
                                <div className="mt-2">
                                    <Progress
                                        value={demographie.parite.taux_filles}
                                        className="h-1.5"
                                    />
                                </div>
                            </Card>

                            <Card className="p-4">
                                <div className="text-muted-foreground text-xs font-medium">
                                    Nouveaux vs Redoublants
                                </div>
                                <div className="text-foreground mt-1 text-xl font-bold sm:text-2xl">
                                    {
                                        demographie.repartition_statut
                                            .taux_redoublants
                                    }
                                    % redoublants
                                </div>
                                <div className="text-muted-foreground mt-1 text-xs">
                                    {demographie.repartition_statut.nouveaux}{' '}
                                    nouveaux •{' '}
                                    {demographie.repartition_statut.redoublants}{' '}
                                    redoublants
                                </div>
                            </Card>

                            <Card className="p-4">
                                <div className="text-muted-foreground text-xs font-medium">
                                    Densité Moyenne par Classe
                                </div>
                                <div className="text-foreground mt-1 text-xl font-bold sm:text-2xl">
                                    {demographie.densite.moyenne_par_classe}{' '}
                                    élèves
                                </div>
                                <div className="text-muted-foreground mt-1 text-xs">
                                    {demographie.densite.classes_surchargees}{' '}
                                    classe(s) surchargée(s) sur{' '}
                                    {demographie.densite.nombre_classes}
                                </div>
                            </Card>
                        </div>

                        {/* Tableau Détaillé de la Densitométrie des Classes */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">
                                    Répartition et Taux de Remplissage par
                                    Classe
                                </CardTitle>
                                <CardDescription>
                                    Contrôle des capacités d'accueil
                                    conformément aux directives d'effectifs
                                    MINESEC
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {demographie.densite.details.map((cls) => (
                                        <div
                                            key={cls.id}
                                            className="space-y-2 rounded-lg border p-3.5"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-semibold">
                                                    {cls.nom}
                                                </span>
                                                <Badge
                                                    variant={
                                                        cls.is_surchargee
                                                            ? 'destructive'
                                                            : 'secondary'
                                                    }
                                                    className="text-[10px]"
                                                >
                                                    {cls.is_surchargee
                                                        ? 'Surchargée'
                                                        : 'Conforme'}
                                                </Badge>
                                            </div>
                                            <div className="text-muted-foreground flex items-center justify-between font-mono text-xs">
                                                <span>
                                                    Effectif : {cls.effectif}{' '}
                                                    élèves
                                                </span>
                                                <span>
                                                    Capacité : {cls.capacite}
                                                </span>
                                            </div>
                                            <Progress
                                                value={Math.min(
                                                    cls.taux_occupation,
                                                    100,
                                                )}
                                                className={`h-2 ${cls.is_surchargee ? '[&>div]:bg-destructive' : ''}`}
                                            />
                                            <div className="text-muted-foreground text-right font-mono text-[11px]">
                                                Taux : {cls.taux_occupation}%
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Onglet 2 : Bordereaux Officiels des Examens (Gesco 15.1) */}
                    <TabsContent value="examens" className="space-y-4">
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                    <div>
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <FileSpreadsheet className="text-primary size-4 shrink-0" />
                                            <span>
                                                Bordereau Officiel des
                                                Inscriptions aux Examens
                                            </span>
                                        </CardTitle>
                                        <CardDescription>
                                            Liste alphabétique réglementaire
                                            avec Matricule National Ministère
                                            (MINESEC / MINEDUB)
                                        </CardDescription>
                                    </div>

                                    <div className="flex w-full min-w-0 flex-col items-stretch gap-3 sm:flex-row sm:items-center lg:w-auto">
                                        <div className="w-full min-w-0 sm:w-52">
                                            <SearchableSelect
                                                options={[
                                                    {
                                                        value: 'all',
                                                        label: 'Toutes les classes',
                                                    },
                                                    ...classes.map((cls) => ({
                                                        value: cls.id.toString(),
                                                        label: cls.nom,
                                                    })),
                                                ]}
                                                value={
                                                    selectedClasseId
                                                        ? selectedClasseId.toString()
                                                        : 'all'
                                                }
                                                onValueChange={(val) =>
                                                    handleNavigation({
                                                        classe_id:
                                                            !val ||
                                                            val === 'all'
                                                                ? null
                                                                : val,
                                                    })
                                                }
                                                placeholder="Filtrer par classe"
                                                searchPlaceholder="Rechercher une classe..."
                                                emptyMessage="Aucune classe trouvée."
                                                className="h-9 text-xs font-normal sm:text-sm"
                                            />
                                        </div>

                                        {(currentEtablissement ||
                                            isAllEtablissements) && (
                                            <Button
                                                size="sm"
                                                className="w-full gap-1.5 sm:w-auto"
                                                asChild
                                            >
                                                <a
                                                    href={`/administration/statistiques/bordereau?etablissement_id=${isAllEtablissements ? 'all' : currentEtablissement?.id}&annee_id=${currentAnneeId}${selectedClasseId ? `&classe_id=${selectedClasseId}` : ''}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    <Printer className="size-4 shrink-0" />
                                                    <span>
                                                        Exporter en PDF Officiel
                                                    </span>
                                                </a>
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="px-3 sm:px-6">
                                <DataTable
                                    columns={bordereauColumns}
                                    data={listesOfficielles}
                                    searchPlaceholder="Rechercher par nom d'élève ou matricule national..."
                                    defaultPageSize={15}
                                />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Onglet 3 : Synthèse Financière Consolidée (Gesco 15.3) */}
                    <TabsContent value="finances" className="space-y-6">
                        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                            <Card className="p-4">
                                <div className="text-muted-foreground text-xs font-medium">
                                    Total Facturé Net
                                </div>
                                <div className="text-foreground mt-1 text-xl font-bold break-words tabular-nums sm:text-2xl">
                                    {new Intl.NumberFormat('fr-FR').format(
                                        finances.total_facture,
                                    )}{' '}
                                    FCFA
                                </div>
                                <div className="text-muted-foreground mt-1 text-xs">
                                    {finances.total_comptes} comptes scolarité
                                </div>
                            </Card>

                            <Card className="p-4">
                                <div className="text-muted-foreground text-xs font-medium">
                                    Total Encaissé / Recouvré
                                </div>
                                <div className="mt-1 text-xl font-bold break-words text-emerald-600 tabular-nums sm:text-2xl">
                                    {new Intl.NumberFormat('fr-FR').format(
                                        finances.total_recouvre,
                                    )}{' '}
                                    FCFA
                                </div>
                                <div className="text-muted-foreground mt-1 text-xs">
                                    {finances.nombre_soldes} comptes soldés
                                </div>
                            </Card>

                            <Card className="p-4">
                                <div className="text-muted-foreground text-xs font-medium">
                                    Reste à Recouvrer (Créances)
                                </div>
                                <div className="text-destructive mt-1 text-xl font-bold break-words tabular-nums sm:text-2xl">
                                    {new Intl.NumberFormat('fr-FR').format(
                                        finances.total_creances,
                                    )}{' '}
                                    FCFA
                                </div>
                                <div className="text-muted-foreground mt-1 text-xs">
                                    {finances.nombre_debiteurs} comptes
                                    débiteurs
                                </div>
                            </Card>

                            <Card className="p-4">
                                <div className="text-muted-foreground text-xs font-medium">
                                    Taux de Recouvrement Global
                                </div>
                                <div className="mt-1 text-xl font-bold text-teal-600 tabular-nums sm:text-2xl">
                                    {finances.taux_recouvrement}%
                                </div>
                                <div className="mt-2">
                                    <Progress
                                        value={finances.taux_recouvrement}
                                        className="h-1.5"
                                    />
                                </div>
                            </Card>
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
        </>
    );
}

/**
 * Configuration du layout persistant et des fils d'Ariane pour la page Statistiques.
 */
StatistiquesIndex.layout = {
    breadcrumbs,
};
